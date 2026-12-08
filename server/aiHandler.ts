import type { IncomingMessage, ServerResponse } from 'node:http'
<<<<<<< HEAD
import { DETAIL_LEVEL_META, MODULE_DEFINITIONS } from '../src/features/system-design/catalog/lib/modules.ts'
=======
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
import type { DesignDetailLevel, GenerationResponse } from '../src/types/design.ts'
import { callGemini, resolveGeminiConfig } from './gemini.ts'
import { callOpenRouter, resolveOpenRouterConfig } from './openrouter.ts'
import { buildPrompt, extractJsonObject, sanitizeUpstreamError } from './prompt.ts'

<<<<<<< HEAD
const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions'
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models'
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free'
const OPENROUTER_FREE_FALLBACK_MODELS = [
  'openrouter/free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-3-27b-it:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'qwen/qwen3-coder:free',
  'deepseek/deepseek-r1-0528:free',
]

function isFreeOpenRouterModel(modelId: string): boolean {
  const normalized = modelId.trim().toLowerCase()
  return normalized === 'openrouter/free' || normalized.endsWith(':free')
}

interface ResolvedOpenRouterConfig {
  apiKey: string
  model: string
  siteUrl: string
}

const SYSTEM_PROMPT = `You are a principal distributed systems architect.
Design accurate, clean, production-realistic software, cloud, and automation architectures tailored specifically to the user's prompt and requested detail level.
Crucial rule: Never design a one-way dead-end pipeline that only pushes data into backend containers. Every architecture MUST close the loop by returning concrete output back to the client device (sync API response, streamed tokens, WebSocket push, or push notification) and clearly describe what output the client device actually sees.
Always reply with strictly valid JSON matching the requested schema—no markdown fences, no commentary before or after.`

function resolveOpenRouterConfig(
  env: Record<string, string | undefined>,
): ResolvedOpenRouterConfig | null {
  // Never read VITE_* client-exposed keys on the server
  const apiKey = (env.OPENROUTER_API_KEY || '').trim()
  if (!apiKey) return null

  const requestedModel = (env.OPENROUTER_MODEL || env.AI_MODEL || '').trim()
  const model =
    requestedModel && isFreeOpenRouterModel(requestedModel)
      ? requestedModel
      : DEFAULT_OPENROUTER_MODEL
  const siteUrl = (env.OPENROUTER_SITE_URL || env.URL || 'https://design-system.app').trim()
  return { apiKey, model, siteUrl }
}

function sanitizeUpstreamError(rawText: string, apiKey: string): string {
  const scrubbed = apiKey ? rawText.split(apiKey).join('[REDACTED]') : rawText
  return scrubbed
    .replace(/\b(sk-or-[0-9A-Za-z_-]{12,}|AIza[0-9A-Za-z_-]{16,}|sk-[0-9A-Za-z_-]{16,})\b/g, '[REDACTED]')
    .slice(0, 180)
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
Topology & closed-loop response rules:
- ${levelGuide}
- MANDATORY RETURN PATH TO CLIENT: Do NOT just send requests one-way into servers, queues, and databases! You MUST include explicit return/response links back to the "client" device node so users see what comes back (for example: gateway -> client with "200 JSON Response" or "SSE Stream", websocket -> client with "WSS Live Push", cdn -> client with "Cached UI / Media", notifications -> client with "Push / Email Alert").
- Keep links clean and directional: Request (client -> edge/gateway -> compute -> cache/queue/db) AND Response/Push (backend/gateway/websocket/notifications -> client).
- Avoid duplicate connections in the exact same direction between the same pair of nodes (having both "client -> api_gw" AND "api_gw -> client" is great and expected!).
- Every component id must be short lowercase alphanumeric/underscore (e.g. "client", "api_gw", "orders_api", "orders_db") and unique.

Available module types (pick the most accurate "type" from this list):
${moduleCatalog}

Return ONLY valid JSON matching this exact shape:
{
  "summary": "2-3 concise sentences explaining how this custom ${detailLevel}-level architecture satisfies the prompt and returns results to the user.",
  "clientOutput": "Concrete description of the exact output the Client device displays/receives (e.g. 'HTTP 200 JSON { feedItems, cursor }' in <40ms, streamed LLM markdown tokens via SSE, plus live WebSocket order-status/push alerts).",
  "flow": [
    "Step 1: Client sends request...",
    "Step 2: Gateway / Compute processes...",
    "Step 3: Data / Async queue persists or processes...",
    "Step 4: Return response / live stream / push delivered back to Client device..."
  ],
  "components": [
    { "id": "client", "name": "User Device (App)", "type": "client", "desc": "Displays live UI, streams & responses" }
  ],
  "links": [
    { "from": "client", "to": "gateway", "label": "HTTPS Request" },
    { "from": "gateway", "to": "client", "label": "200 JSON Response" }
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

function readAssistantMessageText(content: unknown): string {
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part
        if (part && typeof part === 'object' && 'text' in part) {
          const textVal = (part as { text?: unknown }).text
          return typeof textVal === 'string' ? textVal : ''
        }
        return ''
      })
      .join('')
      .trim()
  }
  return ''
}

async function discoverFreeOpenRouterModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(OPENROUTER_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    if (!res.ok) return []
    const payload = (await res.json()) as {
      data?: Array<{
        id?: string
        pricing?: { prompt?: string | number; completion?: string | number; request?: string | number }
      }>
    }
    return (payload.data ?? [])
      .filter((m) => {
        const id = (m.id ?? '').trim()
        if (!id || !isFreeOpenRouterModel(id)) return false
        const promptCost = Number(m.pricing?.prompt ?? 1)
        const completionCost = Number(m.pricing?.completion ?? 1)
        const requestCost = Number(m.pricing?.request ?? 0)
        return promptCost === 0 && completionCost === 0 && requestCost === 0
      })
      .map((m) => m.id!.trim())
      .slice(0, 8)
=======
type ProviderId = 'openrouter' | 'gemini'

interface ResolvedProvider {
  provider: ProviderId
  secrets: string[]
  call: (userPrompt: string) => Promise<{ text: string; modelUsed: string }>
}

function resolveProvider(
  env: Record<string, string | undefined>,
): ResolvedProvider | { error: string } {
  const openRouterConfig = resolveOpenRouterConfig(env)
  const geminiConfig = resolveGeminiConfig(env)

  const requested = (env.AI_PROVIDER || '').trim().toLowerCase()
  let provider: ProviderId | null = null

  if (requested === 'openrouter' || requested === 'open-router' || requested === 'or') {
    provider = openRouterConfig ? 'openrouter' : null
  } else if (requested === 'gemini' || requested === 'google') {
    provider = geminiConfig ? 'gemini' : null
  } else if (openRouterConfig) {
    provider = 'openrouter'
  } else if (geminiConfig) {
    provider = 'gemini'
  }

  if (provider === 'openrouter' && openRouterConfig) {
    return {
      provider,
      secrets: [openRouterConfig.apiKey],
      call: (userPrompt) => callOpenRouter(openRouterConfig, userPrompt, isValidArchitectureOutput),
    }
  }

  if (provider === 'gemini' && geminiConfig) {
    return {
      provider,
      secrets: [geminiConfig.apiKey],
      call: (userPrompt) => callGemini(geminiConfig, userPrompt),
    }
  }

  return {
    error: requested
      ? `AI_PROVIDER="${requested}" is not configured. Add the matching API key in .env and restart the server.`
      : 'No AI provider configured. Set OPENROUTER_API_KEY=your_key in .env to use OpenRouter free models (or GEMINI_API_KEY for Gemini), then restart the server.',
  }
}

function isValidArchitectureOutput(text: string): boolean {
  const jsonText = extractJsonObject(text)
  if (!jsonText) return false
  try {
    JSON.parse(jsonText)
    return true
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
  } catch {
    return false
  }
}

<<<<<<< HEAD
async function postOpenRouterCompletion(
  config: ResolvedOpenRouterConfig,
  model: string,
  userPrompt: string,
  enforceJsonFormat: boolean,
): Promise<{
  ok: boolean
  status: number
  text: string
  modelUsed: string
  errorText: string
}> {
  // Strict hard guard: never invoke any paid model on OpenRouter
  if (!isFreeOpenRouterModel(model)) {
    throw new Error(`Blocked paid OpenRouter model "${model}". Only free (:free) models are permitted.`)
  }

  const res = await fetch(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': config.siteUrl,
      'X-Title': 'Design System 3D Architect',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.35,
      max_tokens: 3200,
      ...(enforceJsonFormat ? { response_format: { type: 'json_object' } } : {}),
    }),
  })

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    return { ok: false, status: res.status, text: '', modelUsed: model, errorText }
  }

  const payload = (await res.json()) as {
    model?: string
    choices?: Array<{ message?: { content?: unknown } }>
  }
  const text = readAssistantMessageText(payload.choices?.[0]?.message?.content)
  return {
    ok: true,
    status: res.status,
    text,
    modelUsed: typeof payload.model === 'string' && payload.model ? payload.model : model,
    errorText: '',
  }
}

async function callOpenRouter(
  config: ResolvedOpenRouterConfig,
  userPrompt: string,
): Promise<{ text: string; modelUsed: string }> {
  const initialModels = Array.from(
    new Set([config.model, ...OPENROUTER_FREE_FALLBACK_MODELS]),
  ).filter(isFreeOpenRouterModel)
  let lastError = 'OpenRouter free-model request failed.'

  const tryModels = async (candidates: string[]) => {
    for (const model of candidates) {
      let attempt = await postOpenRouterCompletion(config, model, userPrompt, true)
      // Some free OpenRouter models reject strict response_format=json_object; retry plain JSON prompt
      if (!attempt.ok && (attempt.status === 400 || attempt.status === 422)) {
        attempt = await postOpenRouterCompletion(config, model, userPrompt, false)
      }

      if (attempt.ok && attempt.text) {
        return { text: attempt.text, modelUsed: attempt.modelUsed }
      }

      lastError = `OpenRouter API error (${attempt.status}): ${sanitizeUpstreamError(attempt.errorText || 'Empty response', config.apiKey)}`

      if (attempt.status === 401 || attempt.status === 403 || attempt.status === 402) {
        throw new Error(lastError)
      }
    }
    return null
  }

  const firstPass = await tryModels(initialModels)
  if (firstPass) return firstPass

  const discoveredFree = (await discoverFreeOpenRouterModels(config.apiKey)).filter(
    (m) => !initialModels.includes(m),
  )
  if (discoveredFree.length > 0) {
    const secondPass = await tryModels(discoveredFree)
    if (secondPass) return secondPass
  }

  throw new Error(lastError)
}

=======
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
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
<<<<<<< HEAD
  const config = resolveOpenRouterConfig(env)
  if (!config) {
    return {
      status: 503,
      body: {
        error:
          'OpenRouter API key is missing. Add OPENROUTER_API_KEY=your_key in .env and restart the server.',
      },
    }
=======
  const provider = resolveProvider(env)
  if ('error' in provider) {
    return { status: 503, body: { error: provider.error } }
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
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
<<<<<<< HEAD
    const { text: rawText, modelUsed } = await callOpenRouter(config, userPrompt)
=======
    const { text: rawText, modelUsed } = await provider.call(userPrompt)
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
    const jsonText = extractJsonObject(rawText)
    if (!jsonText) {
      return {
        status: 502,
        body: {
<<<<<<< HEAD
          error: 'OpenRouter did not return valid architecture JSON. Please try again.',
=======
          error: 'The AI model did not return valid architecture JSON. Please try again.',
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
        },
      }
    }
    const parsed = JSON.parse(jsonText) as GenerationResponse
    return {
      status: 200,
      body: {
        ...parsed,
<<<<<<< HEAD
        provider: 'openrouter',
=======
        provider: provider.provider,
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
        model: modelUsed,
      },
    }
  } catch (err) {
<<<<<<< HEAD
    const rawMsg =
      err instanceof Error ? err.message : 'Failed to generate architecture with OpenRouter.'
=======
    const rawMsg = err instanceof Error ? err.message : 'Failed to generate architecture.'
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics)
    return {
      status: 502,
      body: {
        error: sanitizeUpstreamError(rawMsg, provider.secrets),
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
