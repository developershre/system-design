import { SYSTEM_PROMPT, sanitizeUpstreamError } from './prompt.ts'
import { AI_CONFIG_FIELD_SPECS } from '../src/features/system-design/catalog/lib/componentFields.ts'

export const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview'
const GEMINI_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3-pro-preview',
  'gemini-3.1-pro-preview',
  'gemini-2.5-flash',
]
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
const VERTEX_EXPRESS_BASE_URL = 'https://aiplatform.googleapis.com/v1/publishers/google'
const MODEL_DISCOVERY_TIMEOUT_MS = 15_000
// Per-model attempt cap; every model attempt in one request shares a total
// wall-clock budget so a hung model cannot stack timeouts across fallbacks.
const GENERATION_TIMEOUT_MS = 90_000
const TOTAL_WALK_BUDGET_MS = 150_000
const MIN_ATTEMPT_REMAINING_MS = 15_000
const MAX_OUTPUT_TOKENS = 32768
// Reasoning tokens count against both maxOutputTokens and wall-clock latency, so cap them.
const THINKING_BUDGET_TOKENS = 2048

// Per-component tuning the model may return. Only fields the component's type
// actually exposes are listed; hydrateGenerationResponse sanitizes again.
const configProperties: Record<string, { type: string; enum?: readonly string[] }> = {}
for (const spec of AI_CONFIG_FIELD_SPECS) {
  if (spec.kind === 'number') {
    configProperties[spec.key] = { type: 'INTEGER' }
  } else if (spec.kind === 'boolean') {
    configProperties[spec.key] = { type: 'BOOLEAN' }
  } else if (spec.kind === 'enum') {
    configProperties[spec.key] = { type: 'STRING', enum: spec.enumValues ?? [] }
  } else {
    configProperties[spec.key] = { type: 'STRING' }
  }
}

export const ARCHITECTURE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    clientRequest: {
      type: 'OBJECT',
      properties: {
        method: { type: 'STRING', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
        path: { type: 'STRING' },
        body: { type: 'STRING' },
      },
      required: ['method', 'path', 'body'],
    },
    clientResponse: {
      type: 'OBJECT',
      properties: {
        status: { type: 'INTEGER' },
        body: { type: 'STRING' },
      },
      required: ['status', 'body'],
    },
    clientOutput: { type: 'STRING' },
    flow: { type: 'ARRAY', items: { type: 'STRING' } },
    components: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          name: { type: 'STRING' },
          type: { type: 'STRING' },
          desc: { type: 'STRING' },
          config: { type: 'OBJECT', properties: configProperties },
        },
        required: ['id', 'name', 'type', 'desc'],
      },
    },
    links: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          from: { type: 'STRING' },
          to: { type: 'STRING' },
          label: { type: 'STRING' },
        },
        required: ['from', 'to', 'label'],
      },
    },
  },
  required: [
    'summary',
    'clientRequest',
    'clientResponse',
    'clientOutput',
    'flow',
    'components',
    'links',
  ],
} as const

export interface ResolvedGeminiConfig {
  apiKey: string
  model: string
}

export function resolveGeminiConfig(
  env: Record<string, string | undefined>,
): ResolvedGeminiConfig | null {
  // Never read VITE_* client-exposed keys on the server
  const apiKey = (env.GEMINI_API_KEY || env.GOOGLE_API_KEY || '').trim()

  if (!apiKey) return null

  const model = (env.GEMINI_MODEL || env.AI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL
  return { apiKey, model }
}

export function geminiError(rawText: string, apiKey: string): string {
  return `Gemini API error: ${sanitizeUpstreamError(rawText, [apiKey])}`
}

function scoreGeminiModel(modelId: string): number {
  const m = modelId.toLowerCase()
  let score = 0
  if (m.includes('gemini-4')) score += 400
  else if (m.includes('gemini-3.8')) score += 380
  else if (m.includes('gemini-3.7')) score += 370
  else if (m.includes('gemini-3.6')) score += 360
  else if (m.includes('gemini-3.1')) score += 310
  else if (m.includes('gemini-3')) score += 300
  else if (m.includes('gemini-2.5')) score += 250
  else if (m.includes('gemini-2')) score += 200

  if (m.includes('flash') && !m.includes('lite')) score += 30
  else if (m.includes('pro')) score += 20
  else if (m.includes('lite')) score += 10

  if (!m.includes('preview') && !m.includes('exp')) score += 5
  return score
}

async function discoverGeminiModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(`${GEMINI_BASE_URL}/models`, {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(MODEL_DISCOVERY_TIMEOUT_MS),
    })
    if (!res.ok) return []
    const payload = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>
    }
    const candidates = (payload.models ?? [])
      .filter((m) => {
        const name = (m.name ?? '').toLowerCase()
        const methods = m.supportedGenerationMethods ?? []
        return (
          methods.includes('generateContent') &&
          name.includes('gemini') &&
          !/embedding|aqa|tts|image|veo|robotics|lyria/.test(name)
        )
      })
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter(Boolean)

    return Array.from(new Set(candidates)).sort((a, b) => scoreGeminiModel(b) - scoreGeminiModel(a))
  } catch {
    return []
  }
}

async function postGeminiGenerate(
  endpoint: string,
  apiKey: string,
  userPrompt: string,
  timeoutMs: number,
): Promise<{ ok: boolean; status: number; text: string; errorText: string }> {
  const send = async (generationConfig: Record<string, unknown>): Promise<Response> => {
    try {
      return await fetch(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig,
        }),
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new Error(`Gemini generation exceeded ${Math.max(1, Math.round(timeoutMs / 1000))} seconds.`)
      }
      throw error
    }
  }

  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    thinkingConfig: { thinkingBudget: THINKING_BUDGET_TOKENS },
    responseMimeType: 'application/json',
    responseSchema: ARCHITECTURE_RESPONSE_SCHEMA,
  }

  let res: Response
  try {
    res = await send(generationConfig)
    if (res.status === 400) {
      // Some models reject thinkingConfig; retry once without it before failing.
      const withoutThinking = { ...generationConfig }
      delete withoutThinking.thinkingConfig
      const retry = await send(withoutThinking)
      if (retry.ok) {
        res = retry
      } else {
        const retryText = await retry.text().catch(() => '')
        const originalText = await res.text().catch(() => '')
        return { ok: false, status: 400, text: '', errorText: retryText || originalText }
      }
    }
  } catch (error) {
    // A hung model becomes a walk-able transient failure instead of aborting
    // the whole request, so the next fallback model still gets a chance.
    if (error instanceof Error && error.message.startsWith('Gemini generation exceeded')) {
      return { ok: false, status: 504, text: '', errorText: error.message }
    }
    throw error
  }

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    return { ok: false, status: res.status, text: '', errorText }
  }

  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>
  }
  const candidate = payload.candidates?.[0]
  const text =
    candidate?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim() ?? ''
  if (!text && candidate?.finishReason === 'MAX_TOKENS') {
    // Thinking tokens count against maxOutputTokens, so a long design can be cut off mid-JSON.
    return {
      ok: false,
      status: res.status,
      text: '',
      errorText: 'The model hit its output token limit before finishing the architecture JSON (MAX_TOKENS).',
    }
  }
  return { ok: true, status: res.status, text, errorText: '' }
}

export async function callGemini(
  config: ResolvedGeminiConfig,
  userPrompt: string,
): Promise<{ text: string; modelUsed: string }> {
  const initialModels = Array.from(new Set([config.model, ...GEMINI_FALLBACK_MODELS]))
  // Retryable failures (quota/overload/timeout) are budgeted so an outage cannot
  // fan out into dozens of slow calls; plain "model not enabled" 404s are free.
  const MAX_RETRYABLE_ATTEMPTS = 5
  const TRANSIENT_STATUSES = new Set([500, 502, 503, 504])
  const deadline = Date.now() + TOTAL_WALK_BUDGET_MS
  let retryableAttempts = 0
  let lastError = 'Gemini request failed.'
  let lastRateLimitError = ''
  let lastTransientError = ''
  let sawAuthError = false
  let sawRateLimit = false

  // Walks one model. Returns null when the model should be skipped (404, quota,
  // overload or timeout) so the next model can be tried, or when the retry or
  // wall-clock budget is spent.
  const tryModel = async (
    model: string,
    baseUrl: string,
  ): Promise<{ text: string; modelUsed: string } | null> => {
    if (sawAuthError || retryableAttempts >= MAX_RETRYABLE_ATTEMPTS) return null
    const remainingMs = deadline - Date.now()
    if (remainingMs < MIN_ATTEMPT_REMAINING_MS) return null
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`
    const attempt = await postGeminiGenerate(
      endpoint,
      config.apiKey,
      userPrompt,
      Math.min(GENERATION_TIMEOUT_MS, remainingMs),
    )
    if (attempt.ok) {
      return { text: attempt.text, modelUsed: model }
    }
    lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, [config.apiKey])}`
    if (attempt.status === 401 || attempt.status === 403) {
      sawAuthError = true
      return null
    }
    if (attempt.status !== 404) retryableAttempts += 1
    if (attempt.status === 429) {
      // Free-tier quotas are per model, so another enabled model may still work.
      sawRateLimit = true
      lastRateLimitError = lastError
      return null
    }
    if (TRANSIENT_STATUSES.has(attempt.status)) {
      lastTransientError = lastError
      return null
    }
    if (attempt.status !== 404) {
      throw new Error(lastError)
    }
    return null
  }

  for (const model of initialModels) {
    const result = await tryModel(model, GEMINI_BASE_URL)
    if (result) return result
    if (sawAuthError) break
  }

  // Dynamically discover active Gemini 3 / 4 models enabled on this API key.
  // Skip it when the key is already rate-limited or the wall-clock budget is spent.
  if (!sawAuthError && !sawRateLimit && Date.now() < deadline) {
    const discovered = await discoverGeminiModels(config.apiKey)
    for (const model of discovered) {
      if (initialModels.includes(model)) continue
      const result = await tryModel(model, GEMINI_BASE_URL)
      if (result) return result
      if (sawAuthError) break
    }
  }

  // Fallback to Vertex AI Express endpoint if using an AQ. Vertex Express API key
  if (!sawAuthError && config.apiKey.startsWith('AQ.') && Date.now() < deadline) {
    for (const model of initialModels) {
      const result = await tryModel(model, VERTEX_EXPRESS_BASE_URL)
      if (result) return result
      if (sawAuthError) break
    }
  }

  throw new Error(
    sawAuthError ? lastError : lastRateLimitError || lastTransientError || lastError,
  )
}
