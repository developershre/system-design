import { SYSTEM_PROMPT, sanitizeUpstreamError } from './prompt.ts'

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1'
const MODELS_CACHE_TTL_MS = 30 * 60 * 1000
const MAX_MODEL_ATTEMPTS = 5
const MAX_QUEUE_SIZE = 25
const REQUEST_TIMEOUT_MS = 35_000

/**
 * OpenRouter's built-in router: it picks an available free model for you.
 * Used as a safety net when individual model IDs are rate limited or retired.
 */
const ROUTER_MODEL_ID = 'openrouter/free'

/**
 * Used only when the /models discovery call fails. These are common OpenRouter
 * free-tier IDs — they rotate over time, so discovery stays the primary path.
 */
const SEED_FREE_MODELS = [
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'recursive/flint-v1.1:free',
  'liquid/lfm-3-1.7b:free',
]

export interface ResolvedOpenRouterConfig {
  apiKey: string
  freeOnly: boolean
  preferredModels: string[]
}

interface DiscoveredModel {
  id: string
  supportedParams: Set<string>
}

interface OpenRouterModelPayload {
  id?: string
  name?: string
  description?: string
  context_length?: number
  pricing?: { prompt?: string; completion?: string; request?: string; image?: string }
  architecture?: { input_modalities?: string[]; output_modalities?: string[] }
  supported_parameters?: string[]
}

interface ModelsCache {
  fetchedAt: number
  models: DiscoveredModel[]
}

let modelsCache: ModelsCache | null = null

export function resolveOpenRouterConfig(
  env: Record<string, string | undefined>,
): ResolvedOpenRouterConfig | null {
  const apiKey = (env.OPENROUTER_API_KEY || env.OPENROUTER_KEY || '').trim()
  if (!apiKey) return null

  const freeOnly = (env.OPENROUTER_FREE_ONLY ?? 'true').trim().toLowerCase()
  const preferredModels = (env.OPENROUTER_MODEL || env.OPENROUTER_MODELS || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)

  return {
    apiKey,
    freeOnly: freeOnly !== 'false' && freeOnly !== '0' && freeOnly !== 'no',
    preferredModels,
  }
}

function isFreePricing(pricing: OpenRouterModelPayload['pricing']): boolean {
  if (!pricing) return false
  const isZero = (value: string | undefined) => value === undefined || value === '' || Number(value) === 0
  return isZero(pricing.prompt) && isZero(pricing.completion) && isZero(pricing.request)
}

function isTextModel(model: OpenRouterModelPayload): boolean {
  if (typeof model.id !== 'string' || !model.id) return false

  const out = model.architecture?.output_modalities
  if (out && out.length > 0) {
    if (!out.includes('text')) return false
    // Music / video / image generators expose text input but no text output we can parse.
    if (out.some((modality) => modality === 'audio' || modality === 'video' || modality === 'image')) {
      return false
    }
  }

  const id = model.id.toLowerCase()
  if (
    /embedding|rerank|moderation|whisper|tts|stt|audio|music|lyria|image|video|diffusion|flux|dall-e|veo|kling|toolcall|search/.test(
      id,
    )
  ) {
    return false
  }

  // Tool-call-only models never emit plain text we can parse.
  const params = model.supported_parameters ?? []
  if (
    params.length > 0 &&
    !params.some((p) => p === 'max_tokens' || p === 'temperature' || p === 'stop' || p === 'response_format')
  ) {
    return false
  }

  return true
}

/** Ranks free models by how likely they are to follow a strict JSON schema. */
function scoreModel(model: OpenRouterModelPayload & { id: string }): number {
  const id = model.id.toLowerCase()
  let score = 0

  if (id.includes('qwen') || id.includes('qwq')) score += 60
  if (id.includes('deepseek')) score += 55
  if (id.includes('gemini')) score += 55
  if (id.includes('gpt') || id.includes('openai') || id.includes('claude')) score += 50
  if (id.includes('llama')) score += 40
  if (id.includes('mistral') || id.includes('ministral') || id.includes('magistral')) score += 40
  if (/(gemma|phi-|glm|kimi|command|nova|grok|yi-|internlm)/.test(id)) score += 30
  if (id.includes(':free')) score += 10

  // Reasoning-tuned variants usually hold a JSON schema better.
  if (/(reasoning|thinking|-r1)/.test(id)) score += 15

  // Tiny models frequently drop or truncate the JSON schema.
  if (/(^|[/-])(nano|tiny|mini|[0-6](\.|b)|[0-6]b)([/-]|$)|-[0-6]b/.test(id)) score -= 45

  // OpenRouter's own free-model router handles rotation for us.
  if (id === 'openrouter/free') score += 12

  // Skip joke / roleplay / non-text community finetunes.
  if (/(roleplay|role-play|uncensored|nsfw|hentai|story|fiction|anime|waifu)/.test(id)) score -= 200
  if (id.includes('-base') || id.includes('-toy')) score -= 40

  const ctx = model.context_length ?? 0
  if (ctx >= 200_000) score += 25
  else if (ctx >= 64_000) score += 15
  else if (ctx >= 16_000) score += 5
  else score -= 30

  const params = model.supported_parameters ?? []
  if (params.includes('response_format')) score += 20
  if (params.includes('tools')) score += 5

  return score
}

async function discoverModels(config: ResolvedOpenRouterConfig): Promise<DiscoveredModel[]> {
  if (modelsCache && Date.now() - modelsCache.fetchedAt < MODELS_CACHE_TTL_MS) {
    return modelsCache.models
  }

  let models: DiscoveredModel[] = []
  try {
    const res = await fetch(`${OPENROUTER_BASE_URL}/models`, {
      headers: { Authorization: `Bearer ${config.apiKey}` },
      signal: AbortSignal.timeout(15_000),
    })
    if (res.ok) {
      const payload = (await res.json()) as { data?: OpenRouterModelPayload[] }
      const list = (payload.data ?? []).filter(
        (m): m is OpenRouterModelPayload & { id: string } => {
          if (typeof m.id !== 'string' || !m.id) return false
          if (!isTextModel(m)) return false
          return config.freeOnly ? m.id.endsWith(':free') || isFreePricing(m.pricing) : true
        },
      )

      models = list
        .sort((a, b) => scoreModel(b) - scoreModel(a))
        .slice(0, MAX_QUEUE_SIZE)
        .map((m) => ({
          id: m.id,
          supportedParams: new Set(m.supported_parameters ?? []),
        }))
    }
  } catch {
    models = []
  }

  if (models.length === 0 && config.freeOnly) {
    models = SEED_FREE_MODELS.map((id) => ({ id, supportedParams: new Set<string>() }))
  }

  modelsCache = { fetchedAt: Date.now(), models }
  return models
}

interface ChatAttempt {
  ok: boolean
  status: number
  text: string
  errorText: string
}

function extractContent(payload: unknown): string {
  const choices = (payload as { choices?: Array<{ message?: { content?: unknown } }> })?.choices
  const content = choices?.[0]?.message?.content
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string'
          ? (part as { text: string }).text
          : '',
      )
      .join('')
      .trim()
  }
  return ''
}

async function postChatCompletion(
  config: ResolvedOpenRouterConfig,
  model: string,
  supportedParams: Set<string>,
  userPrompt: string,
): Promise<ChatAttempt> {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ]

  const body: Record<string, unknown> = { model, messages }

  // OpenRouter forwards unknown params straight to the upstream provider, which
  // can hard-fail — so gate optional params on what the model advertises.
  // When params are unknown (seed/router fallback) assume the common ones are safe.
  const isSupported = (param: string, assumeWhenUnknown: boolean) =>
    supportedParams.size === 0 ? assumeWhenUnknown : supportedParams.has(param)

  if (isSupported('temperature', true)) body.temperature = 0.35
  if (isSupported('max_tokens', true)) body.max_tokens = 4096
  if (isSupported('response_format', false)) body.response_format = { type: 'json_object' }
  if (isSupported('reasoning', false)) body.reasoning = { max_tokens: 1024 }

  let res: Response
  try {
    res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://localhost',
        'X-Title': 'System Design Architect',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'network error'
    return { ok: false, status: 0, text: '', errorText: `OpenRouter request failed: ${msg}` }
  }

  if (!res.ok) {
    const errorText = await res.text().catch(() => '')
    return { ok: false, status: res.status, text: '', errorText }
  }

  const payload = (await res.json().catch(() => null)) as unknown
  const text = extractContent(payload)
  if (!text) {
    return { ok: false, status: res.status, text: '', errorText: 'model returned an empty response' }
  }
  return { ok: true, status: res.status, text, errorText: '' }
}

/**
 * Tries the user's preferred models first, then the discovered free-tier models,
 * and returns the first response that parses as architecture JSON.
 */
export async function callOpenRouter(
  config: ResolvedOpenRouterConfig,
  userPrompt: string,
  isValidOutput?: (text: string) => boolean,
): Promise<{ text: string; modelUsed: string }> {
  const discovered = await discoverModels(config)
  const pool = discovered.filter((m) => m.id !== ROUTER_MODEL_ID)
  const routerModel: DiscoveredModel = {
    id: ROUTER_MODEL_ID,
    supportedParams:
      discovered.find((m) => m.id === ROUTER_MODEL_ID)?.supportedParams ?? new Set<string>(),
  }

  const queue: DiscoveredModel[] = []
  const seen = new Set<string>()
  const push = (model: DiscoveredModel) => {
    if (seen.has(model.id)) return
    seen.add(model.id)
    queue.push(model)
  }

  // Order: pinned models -> top-ranked free models -> OpenRouter's free router
  // (rotates across every free model for us) -> whatever else is left.
  for (const id of config.preferredModels) push({ id, supportedParams: new Set<string>() })
  for (const model of pool.slice(0, 4)) push(model)
  push(routerModel)
  for (const model of pool.slice(4)) push(model)

  if (queue.length === 0) {
    throw new Error(
      'No OpenRouter models available. Check OPENROUTER_API_KEY or set OPENROUTER_FREE_ONLY=false.',
    )
  }

  let lastError = 'OpenRouter request failed.'
  let fatalStatus = 0
  let attempts = 0

  for (const model of queue) {
    if (attempts >= MAX_MODEL_ATTEMPTS) break
    attempts += 1

    const attempt = await postChatCompletion(config, model.id, model.supportedParams, userPrompt)

    if (attempt.ok && (!isValidOutput || isValidOutput(attempt.text))) {
      return { text: attempt.text, modelUsed: model.id }
    }

    if (attempt.ok) {
      lastError = `OpenRouter model "${model.id}" did not return valid architecture JSON.`
      continue
    }

    lastError = `OpenRouter error (${attempt.status || 'network'}) on "${model.id}": ${sanitizeUpstreamError(
      attempt.errorText,
      [config.apiKey],
    )}`

    if (attempt.status === 401 || attempt.status === 403 || attempt.status === 402) {
      fatalStatus = attempt.status
      break
    }
  }

  if (fatalStatus === 401 || fatalStatus === 403) {
    throw new Error(
      `OpenRouter rejected the API key (${fatalStatus}). Check OPENROUTER_API_KEY in .env and restart the server.`,
    )
  }
  if (fatalStatus === 402) {
    throw new Error(
      'OpenRouter account has insufficient credits (402). Set OPENROUTER_FREE_ONLY=true to use free models only.',
    )
  }

  throw new Error(lastError)
}
