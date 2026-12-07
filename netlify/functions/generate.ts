import { generateArchitecturePayload } from '../../server/aiHandler.ts'

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 })
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed. Use POST.' }, { status: 405 })
  }

  let body: { description?: unknown; detailLevel?: unknown }
  try {
    body = (await req.json()) as { description?: unknown; detailLevel?: unknown }
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const result = await generateArchitecturePayload(body, process.env)
  return Response.json(result.body, { status: result.status })
}

export const config = {
  path: '/api/generate',
}
