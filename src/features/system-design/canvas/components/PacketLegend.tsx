import { Card } from '@/components/ui/card'

const LEGEND_ITEMS = [
  { label: 'request', dotClass: 'rounded-full border border-slate-800 bg-orange-500' },
  { label: 'response', dotClass: 'rounded-full border border-slate-800 bg-green-400' },
  { label: 'pull query', dotClass: 'rounded-full border border-slate-800 bg-amber-400' },
  { label: 'post / write', dotClass: 'rounded-[2px] border border-slate-800 bg-violet-700' },
  { label: 'async job', dotClass: 'rounded-[2px] border border-slate-800 bg-yellow-500' },
  { label: 'failed', dotClass: 'rounded-full border border-white bg-red-500' },
] as const

export function PacketLegend() {
  return (
    <Card
      aria-label="Packet flow legend"
      className="pointer-events-auto grid grid-cols-2 gap-x-3.5 gap-y-1.5 rounded-xl border border-border/80 bg-card/85 px-3 py-2 font-mono text-[10.5px] text-muted-foreground shadow-xs backdrop-blur-md sm:grid-cols-3 lg:grid-cols-6"
    >
      {LEGEND_ITEMS.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className={`size-2.5 shrink-0 ${item.dotClass}`} />
          <span>{item.label}</span>
        </span>
      ))}
    </Card>
  )
}
