import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleGenerateRequest } from '../server/aiHandler.ts'

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return handleGenerateRequest(req, res, process.env)
}
