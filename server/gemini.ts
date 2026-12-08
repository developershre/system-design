import { SYSTEM_PROMPT, sanitizeUpstreamError } from './prompt.ts'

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
): Promise<{ ok: boolean; status: number; text: string; errorText: string }> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 3200,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    return { ok: false, status: res.status, text: '', errorText }
  }

  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }
  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim() ?? ''
  return { ok: true, status: res.status, text, errorText: '' }
}

export async function callGemini(
  config: ResolvedGeminiConfig,
  userPrompt: string,
): Promise<{ text: string; modelUsed: string }> {
  const initialModels = Array.from(new Set([config.model, ...GEMINI_FALLBACK_MODELS]))
  let lastError = 'Gemini request failed.'
  let sawAuthError = false

  for (const model of initialModels) {
    const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`
    const attempt = await postGeminiGenerate(endpoint, config.apiKey, userPrompt)
    if (attempt.ok) {
      return { text: attempt.text, modelUsed: model }
    }
    lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, [config.apiKey])}`
    if (attempt.status === 401 || attempt.status === 403) {
      sawAuthError = true
      break
    }
    if (attempt.status !== 404) {
      throw new Error(lastError)
    }
  }

  // Dynamically discover active Gemini 3 / 4 models enabled on this API key
  if (!sawAuthError) {
    const discovered = await discoverGeminiModels(config.apiKey)
    for (const model of discovered) {
      if (initialModels.includes(model)) continue
      const endpoint = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`
      const attempt = await postGeminiGenerate(endpoint, config.apiKey, userPrompt)
      if (attempt.ok) {
        return { text: attempt.text, modelUsed: model }
      }
      lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, [config.apiKey])}`
      if (attempt.status !== 404) {
        throw new Error(lastError)
      }
    }
  }

  // Fallback to Vertex AI Express endpoint if using an AQ. Vertex Express API key
  if (config.apiKey.startsWith('AQ.')) {
    for (const model of initialModels) {
      const endpoint = `${VERTEX_EXPRESS_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`
      const attempt = await postGeminiGenerate(endpoint, config.apiKey, userPrompt)
      if (attempt.ok) {
        return { text: attempt.text, modelUsed: model }
      }
      lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, [config.apiKey])}`
      if (attempt.status !== 404 && attempt.status !== 401 && attempt.status !== 403) {
        throw new Error(lastError)
      }
    }
  }

  throw new Error(lastError)
}
