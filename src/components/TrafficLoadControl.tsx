import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { cn } from 'cn'

const PRESET_TIERS = [100, 1000, 5000, 25000, 100000]

function formatRps(rps: number): string {
  if (rps >= 1_000_000) {
    const val = rps / 1_000_000
    return `${Number.isInteger(val) ? val : val.toFixed(1)}M`
  }
  if (rps >= 1000) {
    const val = rps / 1000
    return `${Number.isInteger(val) ? val : val.toFixed(1)}k`
  }
  return `${rps}`
}

function parseRpsInput(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/,/g, '')
  if (!cleaned) return null
  const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*(k|m)?$/)
  if (!match) return null
  const num = Number(match[1])
  if (!Number.isFinite(num) || num <= 0) return null
  const mult = match[2] === 'm' ? 1_000_000 : match[2] === 'k' ? 1000 : 1
  return Math.max(1, Math.min(10_000_000, Math.round(num * mult)))
}

interface TrafficLoadControlProps {
  trafficRps: number
  onTrafficChange: (rps: number) => void
}

export function TrafficLoadControl({
  trafficRps,
  onTrafficChange,
}: TrafficLoadControlProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(trafficRps))
  const isCustom = !PRESET_TIERS.includes(trafficRps)

  const commitDraft = () => {
    const parsed = parseRpsInput(draft)
    if (parsed !== null) {
      onTrafficChange(parsed)
    }
    setEditing(false)
  }

  return (
    <div className="flex items-center gap-1">
      <span className="font-mono text-[10px] text-muted-foreground">Load</span>
      <div className="inline-flex items-center gap-0.5 rounded-lg border border-border/80 bg-background/80 p-0.5">
        {PRESET_TIERS.map((rps) => (
          <button
            key={rps}
            type="button"
            onClick={() => {
              setEditing(false)
              onTrafficChange(rps)
            }}
            className={cn(
              'rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums transition-colors',
              trafficRps === rps
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {formatRps(rps)}/s
          </button>
        ))}

        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              commitDraft()
            }}
            className="inline-flex items-center gap-1 pl-0.5"
          >
            <input
              type="text"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setEditing(false)
                }
              }}
              placeholder="e.g. 15k"
              aria-label="Custom requests per second"
              className="h-5 w-16 rounded border border-primary/50 bg-card px-1.5 font-mono text-[10px] text-foreground outline-none"
            />
            <button
              type="submit"
              className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground"
            >
              Set
            </button>
          </form>
        ) : (
          <button
            type="button"
            title="Enter a custom request load (e.g. 750, 15k, 1.5M)"
            onClick={() => {
              setDraft(String(trafficRps))
              setEditing(true)
            }}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums transition-colors',
              isCustom
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <SlidersHorizontal className="size-2.5" />
            {isCustom ? `${formatRps(trafficRps)}/s` : 'Custom'}
          </button>
        )}
      </div>
    </div>
  )
}
