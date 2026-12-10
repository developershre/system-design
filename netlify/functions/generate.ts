import { generateArchitecturePayload } from '../../server/aiHandler.ts'

const MAX_REQUEST_BYTES = 64 * 1024

const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed. Use POST.' }), {
      status: 405,
      headers: SECURITY_HEADERS,
    })
  }

  let body: { description?: unknown; detailLevel?: unknown; trafficRps?: unknown }
  try {
    const rawText = await req.text()
    if (rawText.length > MAX_REQUEST_BYTES) {
      return new Response(JSON.stringify({ error: 'Request body too large.' }), {
        status: 413,
        headers: SECURITY_HEADERS,
      })
    }
    body = (rawText ? JSON.parse(rawText) : {}) as {
      description?: unknown
      detailLevel?: unknown
      trafficRps?: unknown
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: SECURITY_HEADERS,
    })
  }

  const clientKey =
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('cf-connecting-ip') ??
    'anonymous'
  const result = await generateArchitecturePayload(body, process.env, clientKey)
  const headers: Record<string, string> = { ...SECURITY_HEADERS }
  if (result.retryAfterSeconds !== undefined) {
    headers['Retry-After'] = String(result.retryAfterSeconds)
  }
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers,
  })
}

export const config = {
  path: '/api/generate',
}
