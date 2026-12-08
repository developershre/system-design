import type { IncomingMessage, ServerResponse } from 'node:http'
import type { DesignDetailLevel, GenerationResponse } from '../src/types/design.ts'
import { callGemini, resolveGeminiConfig } from './gemini.ts'
import { callOpenRouter, resolveOpenRouterConfig } from './openrouter.ts'
import { buildPrompt, extractJsonObject, sanitizeUpstreamError } from './prompt.ts'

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
  } catch {
    return false
  }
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
  const provider = resolveProvider(env)
  if ('error' in provider) {
    return { status: 503, body: { error: provider.error } }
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
    const { text: rawText, modelUsed } = await provider.call(userPrompt)
    const jsonText = extractJsonObject(rawText)
    if (!jsonText) {
      return {
        status: 502,
        body: {
          error: 'The AI model did not return valid architecture JSON. Please try again.',
        },
      }
    }
    const parsed = JSON.parse(jsonText) as GenerationResponse
    return {
      status: 200,
      body: {
        ...parsed,
        provider: provider.provider,
        model: modelUsed,
      },
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to generate architecture.'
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
