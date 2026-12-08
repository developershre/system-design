import { DETAIL_LEVEL_META, MODULE_DEFINITIONS } from '../src/lib/modules.ts'
import type { DesignDetailLevel } from '../src/types/design.ts'

export const SYSTEM_PROMPT = `You are a principal distributed systems architect.
Design accurate, clean, production-realistic software, cloud, and automation architectures tailored specifically to the user's prompt and requested detail level.
Always reply with strictly valid JSON matching the requested schema—no markdown fences, no commentary before or after.`

export function buildPrompt(description: string, detailLevel: DesignDetailLevel): string {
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

Return ONLY valid JSON matching this exact shape (raw JSON only — no markdown fences, no prose):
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

export function extractJsonObject(text: string): string | null {
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  return cleaned.slice(start, end + 1)
}

/** Scrubs provider API keys (and known token shapes) from upstream error text. */
export function sanitizeUpstreamError(rawText: string, secrets: string[] = []): string {
  let scrubbed = rawText
  for (const secret of secrets) {
    if (secret) scrubbed = scrubbed.split(secret).join('[REDACTED]')
  }
  return scrubbed
    .replace(
      /\b(AIza[0-9A-Za-z_-]{16,}|AQ\.[0-9A-Za-z_-]{12,}|sk-or-[0-9a-fA-F-]{10,}|sk-[A-Za-z0-9_-]{16,})\b/g,
      '[REDACTED]',
    )
    .slice(0, 240)
}
