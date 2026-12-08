import { TrafficLoadControl } from '@/components/TrafficLoadControl'
import type { SimulationReport } from '@/lib/simulator'

const LEGEND_ITEMS = [
  { label: 'request', dotClass: 'rounded-full bg-orange-500', ringClass: 'border-slate-800' },
  { label: 'response', dotClass: 'rounded-full bg-green-400', ringClass: 'border-slate-800' },
  { label: 'pull query', dotClass: 'rounded-full bg-amber-400', ringClass: 'border-slate-800' },
  { label: 'post / write', dotClass: 'rounded-[2px] bg-violet-700', ringClass: 'border-slate-800' },
  { label: 'async job', dotClass: 'rounded-[2px] bg-yellow-500', ringClass: 'border-slate-800' },
  { label: 'failed', dotClass: 'rounded-full bg-red-500', ringClass: 'border-white' },
]

interface StatusStatusBarProps {
  simulation: SimulationReport
  isSimActive: boolean
  activeStepIndex: number
  trafficRps: number
  onTrafficChange: (rps: number) => void
}

/**
 * Fixed bottom bar: packet legend (left), active simulation step / insight
 * (center) and the traffic load control (right).
 */
export function StatusStatusBar({
  simulation,
  isSimActive,
  activeStepIndex,
  trafficRps,
  onTrafficChange,
}: StatusStatusBarProps) {
  const currentStep =
    isSimActive && simulation.steps.length > 0
      ? simulation.steps[Math.min(activeStepIndex, simulation.steps.length - 1)]
      : null

  return (
    <footer aria-label="Simulation status" className="z-30 shrink-0 border-t border-border bg-card/95 px-3">
      <div className="flex flex-col gap-1.5 py-1.5 sm:grid sm:h-10 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3 sm:py-0 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        {/* Packet legend */}
        <div className="hidden min-w-0 items-center gap-3 overflow-hidden font-mono text-[10.5px] whitespace-nowrap text-muted-foreground lg:flex">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.label} className="inline-flex shrink-0 items-center gap-1.5">
              <span className={`size-2.5 border ${item.ringClass} ${item.dotClass}`} />
              {item.label}
            </span>
          ))}
        </div>

        {/* Active step narration, or the current insight when idle */}
        <p
          className="min-w-0 truncate text-center font-mono text-[11px] text-muted-foreground"
          title={currentStep ? currentStep.description : simulation.insight}
        >
          {currentStep ? (
            <>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {currentStep.index + 1}/{simulation.steps.length}:{' '}
              </span>
              <span className="text-foreground">{currentStep.description}</span>
            </>
          ) : (
            simulation.insight
          )}
        </p>

        {/* Traffic load */}
        <div className="self-end sm:justify-self-end sm:self-center">
          <TrafficLoadControl trafficRps={trafficRps} onTrafficChange={onTrafficChange} />
        </div>
      </div>
    </footer>
  )
}
