import { useState } from 'react'
import { Check, Gauge } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const PRESET_OPTIONS = [
  { value: 100, label: '100 /s (Dev)' },
  { value: 1000, label: '1k /s (Startup)' },
  { value: 5000, label: '5k /s (Growth)' },
  { value: 25000, label: '25k /s (Scale)' },
  { value: 100000, label: '100k /s (Peak)' },
] as const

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
  const isPreset = PRESET_OPTIONS.some((opt) => opt.value === trafficRps)
  const [customExpanded, setCustomExpanded] = useState(!isPreset)
  const [draft, setDraft] = useState(() => String(trafficRps))

  const showCustomInput = customExpanded || !isPreset
  const selectVal = showCustomInput ? 'custom' : String(trafficRps)

  const commitDraft = () => {
    const parsed = parseRpsInput(draft)
    if (parsed !== null) {
      onTrafficChange(parsed)
      setDraft(String(parsed))
      if (PRESET_OPTIONS.some((opt) => opt.value === parsed)) {
        setCustomExpanded(false)
      }
    }
  }

  return (
    <Card className="inline-flex flex-row items-center gap-1.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md">
      <span className="inline-flex items-center gap-1 pl-1.5 font-mono text-[10.5px] font-medium text-muted-foreground">
        <span className="inline-flex size-5 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Gauge className="size-3.5" />
        </span>
        <span className="hidden xl:inline">Load</span>
      </span>

      <Select
        value={selectVal}
        onValueChange={(next) => {
          if (!next) return
          if (next === 'custom') {
            setDraft(String(trafficRps))
            setCustomExpanded(true)
            return
          }
          const num = Number(next)
          if (Number.isFinite(num)) {
            setCustomExpanded(false)
            onTrafficChange(num)
          }
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Traffic load preset"
          className="h-7 min-w-[118px] rounded-lg border-border/70 bg-background/80 px-2 font-mono text-[11px]"
        >
          <SelectValue>
            {(val: string) => {
              if (val === 'custom') {
                return `Custom (${formatRps(trafficRps)}/s)`
              }
              const matched = PRESET_OPTIONS.find((opt) => String(opt.value) === val)
              return matched ? matched.label : `${formatRps(trafficRps)} /s`
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PRESET_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={String(opt.value)} className="font-mono text-xs">
              {opt.label}
            </SelectItem>
          ))}
          <SelectItem value="custom" className="font-mono text-xs font-medium text-primary">
            Custom load...
          </SelectItem>
        </SelectContent>
      </Select>

      {showCustomInput && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            commitDraft()
          }}
          className="inline-flex items-center gap-1"
        >
          <Input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. 15k"
            title="Enter custom requests/sec (supports k or M suffix, e.g. 750, 15k, 1.5M)"
            aria-label="Custom traffic load in requests per second"
            className="h-7 w-20 rounded-lg px-2 font-mono text-[11px]"
          />
          <Button
            type="submit"
            size="icon-xs"
            variant="default"
            title="Apply custom load"
            aria-label="Apply custom load"
            className="size-7 rounded-lg"
          >
            <Check className="size-3.5" />
          </Button>
        </form>
      )}
    </Card>
  )
}
