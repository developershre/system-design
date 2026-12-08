import type { IncomingMessage, ServerResponse } from 'node:http'
import { DETAIL_LEVEL_META, MODULE_DEFINITIONS } from '../src/features/catalog/lib/modules.ts'
import type { DesignDetailLevel, GenerationResponse } from '../src/types/design.ts'

const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview'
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

interface ResolvedGeminiConfig {
  apiKey: string
  model: string
}

const SYSTEM_PROMPT = `You are a principal distributed systems architect.
Design accurate, clean, production-realistic software, cloud, and automation architectures tailored specifically to the user's prompt and requested detail level.
Always reply with strictly valid JSON matching the requested schema—no markdown fences, no commentary before or after.`

function resolveGeminiConfig(env: Record<string, string | undefined>): ResolvedGeminiConfig | null {
  // Never read VITE_* client-exposed keys on the server
  const apiKey = (env.GEMINI_API_KEY || env.GOOGLE_API_KEY || '').trim()

  if (!apiKey) return null

  const model = (env.GEMINI_MODEL || env.AI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL
  return { apiKey, model }
}

function sanitizeUpstreamError(rawText: string, apiKey: string): string {
  const scrubbed = apiKey ? rawText.split(apiKey).join('[REDACTED]') : rawText
  return scrubbed.replace(/\b(AIza[0-9A-Za-z_-]{16,}|AQ\.[0-9A-Za-z_-]{12,})\b/g, '[REDACTED]').slice(0, 180)
}

function buildPrompt(description: string, detailLevel: DesignDetailLevel): string {
  const moduleCatalog = MODULE_DEFINITIONS.map(
    (m) => `- "${m.type}": ${m.label} (${m.role})`,
  ).join('\n')

  const levelGuide =
    detailLevel === 'low'
      ? 'LOW LEVEL (MVP): 5 to 6 essential components only. Direct, minimal request flow without extra scaling layers.'
      : detailLevel === 'mid'
        ? 'MID LEVEL (Scalable): 8 to 10 components. Route client/webhook traffic cleanly through Gateway/Load Balancer into servers/automation, cache, queue, and storage with NO redundant bypass links skipping layers.'
        : 'HIGH LEVEL (Full Scale): 11 to 14 components. Include edge/CDN, gateway/LB, auth, domain servers or cloud/automation compute, caching, async messaging, search/AI, primary + replica or object storage, and observability with clean layered topology and zero messy cross-layer bypasses.'

  return `Design a custom system architecture for the product described below. Do NOT return a generic boilerplate—choose component names, descriptions, and link protocols tailored specifically to this system.

Requested detail level: ${DETAIL_LEVEL_META[detailLevel].label}
Topology & scope rules:
- ${levelGuide}
- Keep links clean and directional (source -> gateway/entry -> compute/workflow -> data/async/monitoring).
- Avoid duplicate connections between the same pair of nodes and avoid redundant shortcut links that bypass the gateway when a gateway is present.
- Every component id must be short lowercase alphanumeric/underscore (e.g. "web", "api_gw", "orders_api", "orders_db") and unique.

Available module types (pick the most accurate "type" from this list):
${moduleCatalog}

Return ONLY valid JSON matching this exact shape:
{
  "summary": "2-3 concise sentences explaining how this custom ${detailLevel}-level architecture satisfies the prompt.",
  "flow": [
    "Step 1 of primary request/event flow...",
    "Step 2...",
    "Step 3...",
    "Step 4..."
  ],
  "components": [
    { "id": "client", "name": "Specific Name", "type": "client", "desc": "Specific responsibility (3-7 words)" }
  ],
  "links": [
    { "from": "client", "to": "gateway", "label": "HTTPS / GraphQL" }
  ]
}

System prompt:
${description.trim()}`
}

function extractJsonObject(text: string): string | null {
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  return cleaned.slice(start, end + 1)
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

async function callGemini(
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
    lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, config.apiKey)}`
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
      lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, config.apiKey)}`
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
      lastError = `Gemini API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText, config.apiKey)}`
      if (attempt.status !== 404 && attempt.status !== 401 && attempt.status !== 403) {
        throw new Error(lastError)
      }
    }
  }

  throw new Error(lastError)
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(body))
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let totalBytes = 0

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length
      if (totalBytes > 64 * 1024) {
        reject(new Error('Request body too large.'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(new Error('Invalid JSON request body.'))
      }
    })

    req.on('error', reject)
  })
}

export async function generateArchitecturePayload(
  body: { description?: unknown; detailLevel?: unknown },
  env: Record<string, string | undefined>,
): Promise<{ status: number; body: unknown }> {
  const config = resolveGeminiConfig(env)
  if (!config) {
    return {
      status: 503,
      body: {
        error:
          'Gemini API key is missing. Add GEMINI_API_KEY=your_key in .env and restart the server.',
      },
    }
  }

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const detailLevel: DesignDetailLevel =
    body.detailLevel === 'low' || body.detailLevel === 'mid' || body.detailLevel === 'high'
      ? body.detailLevel
      : 'mid'

  if (description.length < 12) {
    return {
      status: 400,
      body: {
        error: 'Please enter a longer system description (at least 12 characters).',
      },
    }
  }

  if (description.length > 4000) {
    return {
      status: 400,
      body: {
        error: 'System description is too long (maximum 4000 characters).',
      },
    }
  }

  try {
    const userPrompt = buildPrompt(description, detailLevel)
    const { text: rawText, modelUsed } = await callGemini(config, userPrompt)
    const jsonText = extractJsonObject(rawText)
    if (!jsonText) {
      return {
        status: 502,
        body: {
          error: 'Gemini did not return valid architecture JSON. Please try again.',
        },
      }
    }
    const parsed = JSON.parse(jsonText) as GenerationResponse
    return {
      status: 200,
      body: {
        ...parsed,
        provider: 'gemini',
        model: modelUsed,
      },
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to generate architecture with Gemini.'
    return {
      status: 502,
      body: {
        error: sanitizeUpstreamError(rawMsg, config.apiKey),
      },
    }
  }
}

export async function handleGenerateRequest(
  req: IncomingMessage,
  res: ServerResponse,
  env: Record<string, string | undefined>,
): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' })
    return
  }

  let body: { description?: unknown; detailLevel?: unknown }
  try {
    body = (await readJsonBody(req)) as { description?: unknown; detailLevel?: unknown }
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload.',
    })
    return
  }

  const result = await generateArchitecturePayload(body, env)
  sendJson(res, result.status, result.body)
}
