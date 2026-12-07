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

  let body: { description?: unknown; detailLevel?: unknown }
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
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: SECURITY_HEADERS,
    })
  }

  const result = await generateArchitecturePayload(body, process.env)
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: SECURITY_HEADERS,
  })
}

export const config = {
  path: '/api/generate',
}
