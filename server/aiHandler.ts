import type { IncomingMessage, ServerResponse } from 'node:http'
import { DETAIL_LEVEL_META, MODULE_DEFINITIONS } from '../src/lib/modules.ts'
import type { DesignDetailLevel, GenerationResponse } from '../src/types/design.ts'

export type ServerAIProvider =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'openrouter'
  | 'ollama'
  | 'custom'

interface ResolvedAIConfig {
  provider: ServerAIProvider
  apiKey: string
  model: string
  baseUrl: string
}

const PROVIDER_DEFAULTS: Record<
  ServerAIProvider,
  { model: string; baseUrl: string; requiresKey: boolean }
> = {
  gemini: {
    model: 'gemini-2.5-flash',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresKey: true,
  },
  openai: {
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    requiresKey: true,
  },
  anthropic: {
    model: 'claude-sonnet-4-20250514',
    baseUrl: 'https://api.anthropic.com/v1',
    requiresKey: true,
  },
  groq: {
    model: 'llama-3.3-70b-versatile',
    baseUrl: 'https://api.groq.com/openai/v1',
    requiresKey: true,
  },
  openrouter: {
    model: 'openai/gpt-4o-mini',
    baseUrl: 'https://openrouter.ai/api/v1',
    requiresKey: true,
  },
  ollama: {
    model: 'llama3.1',
    baseUrl: 'http://localhost:11434/v1',
    requiresKey: false,
  },
  custom: {
    model: 'gpt-4o-mini',
    baseUrl: 'http://localhost:1234/v1',
    requiresKey: false,
  },
}

const SYSTEM_PROMPT = `You are a principal distributed systems architect.
Design accurate, clean, production-realistic software, cloud, and automation architectures tailored specifically to the user's prompt and requested detail level.
Always reply with strictly valid JSON matching the requested schema—no markdown fences, no commentary before or after.`

function resolveServerAIConfig(env: Record<string, string | undefined>): ResolvedAIConfig | null {
  const explicit = env.AI_PROVIDER?.trim().toLowerCase() as ServerAIProvider | undefined

  const pick = (provider: ServerAIProvider, apiKey = '', baseUrlOverride?: string): ResolvedAIConfig => {
    const defaults = PROVIDER_DEFAULTS[provider]
    return {
      provider,
      apiKey: apiKey.trim(),
      model: env.AI_MODEL?.trim() || defaults.model,
      baseUrl: (env.AI_BASE_URL?.trim() || baseUrlOverride?.trim() || defaults.baseUrl).replace(
        /\/+$/,
        '',
      ),
    }
  }

  if (explicit && explicit in PROVIDER_DEFAULTS) {
    const keyByProvider: Record<ServerAIProvider, string> = {
      gemini: env.GEMINI_API_KEY || env.GOOGLE_API_KEY || '',
      openai: env.OPENAI_API_KEY || '',
      anthropic: env.ANTHROPIC_API_KEY || '',
      groq: env.GROQ_API_KEY || '',
      openrouter: env.OPENROUTER_API_KEY || '',
      ollama: '',
      custom: env.AI_API_KEY || '',
    }
    const cfg = pick(explicit, keyByProvider[explicit], explicit === 'ollama' ? env.OLLAMA_BASE_URL : undefined)
    if (PROVIDER_DEFAULTS[explicit].requiresKey && !cfg.apiKey) return null
    return cfg
  }

  if (env.GEMINI_API_KEY?.trim() || env.GOOGLE_API_KEY?.trim()) {
    return pick('gemini', env.GEMINI_API_KEY || env.GOOGLE_API_KEY || '')
  }
  if (env.OPENAI_API_KEY?.trim()) {
    return pick('openai', env.OPENAI_API_KEY)
  }
  if (env.ANTHROPIC_API_KEY?.trim()) {
    return pick('anthropic', env.ANTHROPIC_API_KEY)
  }
  if (env.GROQ_API_KEY?.trim()) {
    return pick('groq', env.GROQ_API_KEY)
  }
  if (env.OPENROUTER_API_KEY?.trim()) {
    return pick('openrouter', env.OPENROUTER_API_KEY)
  }
  if (env.OLLAMA_BASE_URL?.trim()) {
    return pick('ollama', '', env.OLLAMA_BASE_URL)
  }
  if (env.AI_BASE_URL?.trim()) {
    return pick('custom', env.AI_API_KEY || '', env.AI_BASE_URL)
  }

  return null
}

function buildPrompt(description: string, detailLevel: DesignDetailLevel): string {
  const moduleCatalog = MODULE_DEFINITIONS.map(
    (m) => `- "${m.type}": ${m.label} (${m.role})`,
  ).join('\n')

  const levelGuide =
    detailLevel === 'low'
      ? 'LOW LEVEL (MVP): 5 to 6 essential components only. Direct, minimal request flow without extra scaling layers.'
      : detailLevel === 'mid'
        ? 'MID LEVEL (Scalable): 8 to 10 components. Route client/webhook traffic cleanly through Gateway/Load Balancer into services/automation, cache, queue, and storage with NO redundant bypass links skipping layers.'
        : 'HIGH LEVEL (Full Scale): 11 to 14 components. Include edge/CDN, gateway/LB, auth, domain services or cloud/automation compute, caching, async messaging, search/AI, primary + replica or object storage, and observability with clean layered topology and zero messy cross-layer bypasses.'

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

async function callUpstreamAI(
  config: ResolvedAIConfig,
  userPrompt: string,
): Promise<string> {
  if (config.provider === 'gemini') {
    const endpoint = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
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
      const msg = await res.text().catch(() => '')
      throw new Error(`Upstream AI error (${res.status}): ${msg.slice(0, 160)}`)
    }
    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    return (
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim() ?? ''
    )
  }

  if (config.provider === 'anthropic') {
    const res = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 3200,
        temperature: 0.35,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    })
    if (!res.ok) {
      const msg = await res.text().catch(() => '')
      throw new Error(`Upstream AI error (${res.status}): ${msg.slice(0, 160)}`)
    }
    const payload = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>
    }
    return payload.content?.find((c) => c.type === 'text')?.text?.trim() ?? ''
  }

  const endpoint = config.baseUrl.endsWith('/chat/completions')
    ? config.baseUrl
    : `${config.baseUrl}/chat/completions`

  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (config.apiKey) {
    headers.authorization = `Bearer ${config.apiKey}`
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: config.model,
      temperature: 0.35,
      max_tokens: 3200,
      ...(config.provider === 'openai' || config.provider === 'groq'
        ? { response_format: { type: 'json_object' } }
        : {}),
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  })
  if (!res.ok) {
    const msg = await res.text().catch(() => '')
    throw new Error(`Upstream AI error (${res.status}): ${msg.slice(0, 160)}`)
  }
  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  return payload.choices?.[0]?.message?.content?.trim() ?? ''
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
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

export async function handleGenerateRequest(
  req: IncomingMessage,
  res: ServerResponse,
  env: Record<string, string | undefined>,
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' })
    return
  }

  const config = resolveServerAIConfig(env)
  if (!config) {
    sendJson(res, 503, {
      error:
        'AI generator is not configured on the server yet. Add GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, or OLLAMA_BASE_URL in .env.',
    })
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

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const detailLevel: DesignDetailLevel =
    body.detailLevel === 'low' || body.detailLevel === 'mid' || body.detailLevel === 'high'
      ? body.detailLevel
      : 'mid'

  if (description.length < 12) {
    sendJson(res, 400, {
      error: 'Please enter a longer system description (at least 12 characters).',
    })
    return
  }

  try {
    const userPrompt = buildPrompt(description, detailLevel)
    const rawText = await callUpstreamAI(config, userPrompt)
    const jsonText = extractJsonObject(rawText)
    if (!jsonText) {
      sendJson(res, 502, {
        error: 'AI model did not return valid architecture JSON. Please try again.',
      })
      return
    }
    const parsed = JSON.parse(jsonText) as GenerationResponse
    sendJson(res, 200, {
      ...parsed,
      provider: config.provider,
      model: config.model,
    })
  } catch (err) {
    sendJson(res, 502, {
      error: err instanceof Error ? err.message : 'Failed to generate architecture.',
    })
  }
}
