import type { IncomingMessage, ServerResponse } from 'node:http'
import { getComponentArchetype } from '../src/features/system-design/catalog/lib/componentConfig.ts'
import type { DesignDetailLevel, GenerationResponse, ModuleType } from '../src/features/system-design/types.ts'
import { MODULE_DEFINITIONS } from '../src/features/system-design/catalog/lib/modules.ts'
import { callGemini, resolveGeminiConfig } from './gemini.ts'
import { buildPrompt, extractJsonObject, sanitizeUpstreamError } from './prompt.ts'

interface ResolvedProvider {
  provider: 'gemini'
  secrets: string[]
  call: (userPrompt: string) => Promise<{ text: string; modelUsed: string }>
}

function resolveProvider(env: Record<string, string | undefined>): ResolvedProvider | { error: string } {
  const geminiConfig = resolveGeminiConfig(env)
  if (geminiConfig) {
    return {
      provider: 'gemini',
      secrets: [geminiConfig.apiKey],
      call: (userPrompt) => callGemini(geminiConfig, userPrompt),
    }
  }

  return {
    error: 'Gemini is not configured. Add GEMINI_API_KEY to the server environment and restart the server.',
  }
}

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_REQUESTS = 5
const MAX_TRACKED_CLIENTS = 5000
const MAX_CONCURRENT_GENERATIONS = 2
const MAX_QUEUED_GENERATIONS = 8
const MAX_QUEUED_PER_CLIENT = 2

interface ClientRateWindow {
  startedAt: number
  requestCount: number
}

interface GenerationJob {
  clientKey: string
  run: () => Promise<{ text: string; modelUsed: string }>
  resolve: (value: { text: string; modelUsed: string }) => void
  reject: (reason: unknown) => void
}

class GenerationAdmissionError extends Error {
  readonly status: 429 | 503
  readonly retryAfterSeconds: number

  constructor(
    message: string,
    status: 429 | 503,
    retryAfterSeconds: number,
  ) {
    super(message)
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

const clientRateWindows = new Map<string, ClientRateWindow>()
const generationQueue: GenerationJob[] = []
let activeGenerations = 0

function admitClientRequest(clientKey: string): void {
  const now = Date.now()
  for (const [key, window] of clientRateWindows) {
    if (now - window.startedAt >= RATE_LIMIT_WINDOW_MS) {
      clientRateWindows.delete(key)
    }
  }

  const current = clientRateWindows.get(clientKey)
  if (current && now - current.startedAt < RATE_LIMIT_WINDOW_MS) {
    if (current.requestCount >= RATE_LIMIT_REQUESTS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((RATE_LIMIT_WINDOW_MS - (now - current.startedAt)) / 1000),
      )
      throw new GenerationAdmissionError(
        `Generation limit reached. Try again in ${retryAfterSeconds} seconds.`,
        429,
        retryAfterSeconds,
      )
    }
    current.requestCount += 1
    return
  }

  if (clientRateWindows.size >= MAX_TRACKED_CLIENTS) {
    throw new GenerationAdmissionError(
      'Generation service is busy. Please retry shortly.',
      503,
      30,
    )
  }
  clientRateWindows.set(clientKey, { startedAt: now, requestCount: 1 })
}

function drainGenerationQueue(): void {
  while (activeGenerations < MAX_CONCURRENT_GENERATIONS && generationQueue.length > 0) {
    const job = generationQueue.shift()
    if (!job) return
    activeGenerations += 1
    void job
      .run()
      .then(job.resolve, job.reject)
      .finally(() => {
        activeGenerations -= 1
        drainGenerationQueue()
      })
  }
}

function queueGeneration(
  clientKey: string,
  run: GenerationJob['run'],
): Promise<{ text: string; modelUsed: string }> {
  const queuedForClient = generationQueue.filter((job) => job.clientKey === clientKey).length
  if (queuedForClient >= MAX_QUEUED_PER_CLIENT) {
    throw new GenerationAdmissionError(
      'You already have generation requests queued. Wait for one to finish before submitting another.',
      429,
      15,
    )
  }
  if (generationQueue.length >= MAX_QUEUED_GENERATIONS) {
    throw new GenerationAdmissionError(
      'The generation queue is full. Please retry shortly.',
      503,
      15,
    )
  }

  return new Promise((resolve, reject) => {
    generationQueue.push({ clientKey, run, resolve, reject })
    drainGenerationQueue()
  })
}

function clientKeyFromHeaders(
  headers: Record<string, string | string[] | undefined>,
  fallback: string | undefined,
): string {
  const platformIp =
    headers['x-nf-client-connection-ip'] ??
    headers['x-vercel-forwarded-for'] ??
    headers['cf-connecting-ip']
  const rawIp = Array.isArray(platformIp) ? platformIp[0] : platformIp
  return (rawIp || fallback || 'anonymous').split(',')[0].trim().slice(0, 128) || 'anonymous'
}

function getArchitectureOutputError(text: string): string | null {
  const jsonText = extractJsonObject(text)
  if (!jsonText) return 'No complete JSON object was found; the response may be truncated.'
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message.slice(0, 160)}` : ''
    return `The response contains invalid JSON syntax.${detail}`
  }

  try {
    const value = parsed as Record<string, unknown>
    if (
      !value ||
      typeof value !== 'object' ||
      typeof value.summary !== 'string' ||
      !value.summary.trim() ||
      !value.clientRequest ||
      typeof value.clientRequest !== 'object' ||
      !value.clientResponse ||
      typeof value.clientResponse !== 'object' ||
      !Array.isArray(value.components) ||
      !Array.isArray(value.links)
    ) {
      return 'The response is missing a summary, concrete client request/response, component list, or link list.'
    }

    const clientRequest = value.clientRequest as Record<string, unknown>
    const clientResponse = value.clientResponse as Record<string, unknown>
    if (
      !['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(String(clientRequest.method)) ||
      typeof clientRequest.path !== 'string' ||
      !clientRequest.path.startsWith('/') ||
      clientRequest.path.startsWith('//') ||
      clientRequest.path.length > 512 ||
      (clientRequest.body !== undefined &&
        (typeof clientRequest.body !== 'string' ||
          clientRequest.body.length > 2000 ||
          (clientRequest.method === 'GET' && clientRequest.body.length > 0)))
    ) {
      return 'clientRequest must specify a supported HTTP method, a single-origin absolute path, and an optional short body (GET body must be empty).'
    }
    if (
      typeof clientResponse.status !== 'number' ||
      !Number.isInteger(clientResponse.status) ||
      clientResponse.status < 100 ||
      clientResponse.status > 599 ||
      typeof clientResponse.body !== 'string' ||
      clientResponse.body.length > 1600
    ) {
      return 'clientResponse must specify an HTTP status and a short JSON response body.'
    }
    try {
      JSON.parse(clientResponse.body)
    } catch {
      return 'clientResponse.body must be valid JSON text.'
    }

    const validTypes = new Set(MODULE_DEFINITIONS.map((module) => module.type))
    const components = value.components as Array<Record<string, unknown>>
    if (
      components.length < 2 ||
      components.some(
        (component) =>
          typeof component.id !== 'string' ||
          !/^[a-z0-9_]+$/.test(component.id) ||
          typeof component.name !== 'string' ||
          !component.name.trim() ||
          typeof component.type !== 'string' ||
          !validTypes.has(component.type as (typeof MODULE_DEFINITIONS)[number]['type']),
      )
    ) {
      return 'Every component needs a unique lowercase id, name, and exact catalog type.'
    }

    const ids = new Set(components.map((component) => component.id as string))
    if (ids.size !== components.length) return 'Component ids must be unique.'
    const clientComponents = components.filter((component) => component.type === 'client')
    const clientComponent = clientComponents[0]
    if (clientComponents.length !== 1 || !clientComponent || clientComponent.id !== 'client') {
      return 'Include exactly one client component with id "client" and type "client".'
    }

    const links = value.links as Array<Record<string, unknown>>
    const componentById = new Map(components.map((component) => [component.id as string, component]))
    const synchronousOutgoing = new Map<string, string[]>()
    if (
      links.length === 0 ||
      !links.every(
        (link) =>
          typeof link.from === 'string' &&
          typeof link.to === 'string' &&
          link.from !== link.to &&
          ids.has(link.from) &&
          ids.has(link.to) &&
          (link.label === undefined || link.label === null || typeof link.label === 'string'),
      )
    ) {
      return 'Every link must connect two different component ids in the diagram.'
    }

    const pairs = new Set<string>()
    const outgoing = new Map<string, string[]>()
    for (const link of links) {
      const from = link.from as string
      const to = link.to as string
      const pair = `${from}->${to}`
      if (pairs.has(pair)) return 'Do not include duplicate links between the same components.'
      pairs.add(pair)
      if (to === 'client' && !/websocket|wss|push|notification|live update|sse/i.test(String(link.label ?? ''))) {
        return 'Do not draw an ordinary HTTP response edge to the client; only unsolicited push or WebSocket/SSE links may point to the client.'
      }
      if (to !== 'client') {
        outgoing.set(from, [...(outgoing.get(from) ?? []), to])
        const source = componentById.get(from)
        const target = componentById.get(to)
        if (
          source &&
          target &&
          getComponentArchetype(source.type as ModuleType) !== 'queue' &&
          getComponentArchetype(target.type as ModuleType) !== 'queue'
        ) {
          synchronousOutgoing.set(from, [...(synchronousOutgoing.get(from) ?? []), to])
        }
      }
    }

    const loadBalancerTypes = new Set([
      'load_balancer',
      'aws_alb',
      'kubernetes',
      'aws_eks',
      'service_mesh',
    ])
    for (const component of components) {
      const id = component.id as string
      if (
        !loadBalancerTypes.has(String(component.type)) &&
        (synchronousOutgoing.get(id)?.length ?? 0) > 1
      ) {
        return 'Each synchronous component may have only one next hop. Use a load balancer for backend alternatives and a queue for background work.'
      }
    }

    if (!(outgoing.get('client')?.length)) {
      return 'The client must have an outgoing link to the request flow.'
    }
    if (
      (outgoing.get('client') ?? []).some((id) => {
        const target = componentById.get(id)
        return target && getComponentArchetype(target.type as ModuleType) === 'queue'
      })
    ) {
      return 'The client must reach an application workload before enqueueing asynchronous work.'
    }

    const reachable = new Set<string>()
    const pending = ['client']
    while (pending.length > 0) {
      const current = pending.shift()
      if (!current || reachable.has(current)) continue
      reachable.add(current)
      for (const next of outgoing.get(current) ?? []) {
        if (!reachable.has(next)) pending.push(next)
      }
    }
    if (components.some((component) => !reachable.has(component.id as string))) {
      return 'Every component must be reachable from the client through directed links.'
    }

    const synchronousReachable = new Set<string>()
    const synchronousPending = ['client']
    while (synchronousPending.length > 0) {
      const current = synchronousPending.shift()
      if (!current || synchronousReachable.has(current)) continue
      synchronousReachable.add(current)
      for (const next of synchronousOutgoing.get(current) ?? []) {
        if (!synchronousReachable.has(next)) synchronousPending.push(next)
      }
    }
    const synchronousWorkloadTypes = new Set([
      'service',
      'graphql_api',
      'websocket',
      'aws_lambda',
      'aws_ec2',
      'aws_ecs',
      'aws_eks',
      'kubernetes',
    ])
    if (
      !components.some(
        (component) =>
          synchronousReachable.has(component.id as string) &&
          synchronousWorkloadTypes.has(String(component.type)),
      )
    ) {
      return 'The synchronous client request must reach an application workload before it returns.'
    }

    const workloadTypes = new Set([
      'service',
      'graphql_api',
      'websocket',
      'aws_lambda',
      'aws_ec2',
      'aws_ecs',
      'aws_eks',
      'kubernetes',
      'worker',
      'ai_agent',
      'n8n',
      'zapier_make',
      'temporal_workflow',
      'aws_step_functions',
      'airflow_etl',
      'etl_pipeline',
      'rpa_bot',
      'webhook',
    ])
    const hasReachableWorkload = components.some((component) => {
      return reachable.has(component.id as string) && workloadTypes.has(String(component.type))
    })
    if (!hasReachableWorkload) {
      return 'The connected graph must include at least one application or processing workload.'
    }

    const visiting = new Set<string>()
    const visited = new Set<string>()
    const hasCycle = (id: string): boolean => {
      if (visiting.has(id)) return true
      if (visited.has(id)) return false
      visiting.add(id)
      for (const next of outgoing.get(id) ?? []) {
        if (hasCycle(next)) return true
      }
      visiting.delete(id)
      visited.add(id)
      return false
    }
    if (components.some((component) => hasCycle(component.id as string))) {
      return 'The directed request graph must not contain cycles.'
    }
    return null
  } catch {
    return 'The response contains malformed component or link data.'
  }
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  retryAfterSeconds?: number,
): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (retryAfterSeconds !== undefined) {
    res.setHeader('Retry-After', String(retryAfterSeconds))
  }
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
  body: { description?: unknown; detailLevel?: unknown; trafficRps?: unknown },
  env: Record<string, string | undefined>,
  clientKey = 'anonymous',
): Promise<{ status: number; body: unknown; retryAfterSeconds?: number }> {
  const provider = resolveProvider(env)
  if ('error' in provider) {
    return { status: 503, body: { error: provider.error } }
  }

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const detailLevel: DesignDetailLevel =
    body.detailLevel === 'low' || body.detailLevel === 'mid' || body.detailLevel === 'high'
      ? body.detailLevel
      : 'mid'
  const trafficRps =
    typeof body.trafficRps === 'number' && Number.isFinite(body.trafficRps)
      ? Math.min(1_000_000, Math.max(1, Math.round(body.trafficRps)))
      : 5000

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
    admitClientRequest(clientKey)
    const userPrompt = buildPrompt(description, detailLevel, trafficRps)
    let generated = await queueGeneration(
      clientKey,
      () => provider.call(userPrompt),
    )
    let validationError = getArchitectureOutputError(generated.text)
    if (validationError) {
      const maxCorrectionSourceLength = 16_000
      const previousResponse = generated.text.slice(0, maxCorrectionSourceLength)
      const truncationNote =
        generated.text.length > maxCorrectionSourceLength
          ? '\n[Previous response truncated for correction.]'
          : ''
      const correctionPrompt = `${userPrompt}

The previous model response failed this editor validation:
${validationError}

Repair the previous response. Preserve its valid architecture decisions, correct the JSON syntax and every stated validation issue, and follow the required output schema and graph rules. Ordinary HTTP responses are implicit on the request path and must not be links to the client. Return only one complete JSON object with no markdown or explanation.

<previous_response>
${previousResponse || '[The previous response was empty.]'}${truncationNote}
</previous_response>`
      generated = await queueGeneration(clientKey, () => provider.call(correctionPrompt))
      validationError = getArchitectureOutputError(generated.text)
    }

    const jsonText = extractJsonObject(generated.text)
    if (!jsonText || validationError) {
      return {
        status: 502,
        body: {
          error: validationError
            ? `The AI model could not produce a valid architecture after a correction attempt: ${validationError}`
            : 'The AI model returned an invalid architecture. Please try again.',
        },
      }
    }
    const parsed = JSON.parse(jsonText) as GenerationResponse
    const clientRequest = parsed.clientRequest
    const clientResponse = parsed.clientResponse
    if (!clientRequest || !clientResponse) {
      return {
        status: 502,
        body: { error: 'The generated architecture is missing its executable client request/response.' },
      }
    }
    return {
      status: 200,
      body: {
        summary: parsed.summary.trim(),
        clientRequest: {
          method: clientRequest.method,
          path: clientRequest.path,
          body: clientRequest.body ?? '',
        },
        clientResponse: {
          status: clientResponse.status,
          body: clientResponse.body,
        },
        ...(typeof parsed.clientOutput === 'string' && parsed.clientOutput.trim()
          ? { clientOutput: parsed.clientOutput.trim() }
          : {}),
        flow: Array.isArray(parsed.flow)
          ? parsed.flow.filter((step): step is string => typeof step === 'string' && Boolean(step.trim()))
          : [],
        components: parsed.components.map((component) => ({
          id: component.id,
          name: component.name,
          type: component.type,
          ...(typeof component.desc === 'string' ? { desc: component.desc } : {}),
          ...(component.config &&
          typeof component.config === 'object' &&
          !Array.isArray(component.config)
            ? { config: component.config }
            : {}),
        })),
        links: parsed.links.map((link) => ({
          from: link.from,
          to: link.to,
          ...(typeof link.label === 'string' ? { label: link.label } : {}),
        })),
        provider: provider.provider,
        model: generated.modelUsed,
      },
    }
  } catch (err) {
    if (err instanceof GenerationAdmissionError) {
      return {
        status: err.status,
        body: { error: err.message },
        retryAfterSeconds: err.retryAfterSeconds,
      }
    }
    const rawMsg = err instanceof Error ? err.message : 'Failed to generate architecture.'
    const timedOut =
      err instanceof Error && /Gemini generation exceeded/.test(err.message)
    const rateLimited = err instanceof Error && /Gemini API error \(429\)/.test(err.message)
    if (rateLimited) {
      return {
        status: 429,
        body: {
          error:
            'The Gemini API is rate-limiting requests right now. Please wait about a minute and try again.',
        },
        retryAfterSeconds: 60,
      }
    }
    return {
      status: timedOut ? 504 : 502,
      body: {
        error: timedOut
          ? `${rawMsg} Try again with a shorter description if it persists.`
          : sanitizeUpstreamError(rawMsg, provider.secrets),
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

  let body: { description?: unknown; detailLevel?: unknown; trafficRps?: unknown }
  try {
    body = (await readJsonBody(req)) as {
      description?: unknown
      detailLevel?: unknown
      trafficRps?: unknown
    }
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload.',
    })
    return
  }

  const clientKey = clientKeyFromHeaders(req.headers, req.socket.remoteAddress)
  const result = await generateArchitecturePayload(body, env, clientKey)
  sendJson(res, result.status, result.body, result.retryAfterSeconds)
}
