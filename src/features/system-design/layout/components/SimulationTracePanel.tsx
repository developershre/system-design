import { useState } from 'react'
import { ChevronDown, ChevronUp, ListOrdered } from 'lucide-react'
import type { SimulationReport } from '@/features/system-design/simulation/lib/simulator'
import type { DesignNode } from '@/features/system-design/types'
import { cn } from 'cn'

interface SimulationTracePanelProps {
  simulation: SimulationReport
  nodes: DesignNode[]
  activeStepIndex: number
  isPlaying: boolean
  isSimActive: boolean
  onSelectStep: (index: number) => void
}

export function SimulationTracePanel({
  simulation,
  nodes,
  activeStepIndex,
  isPlaying,
  isSimActive,
  onSelectStep,
}: SimulationTracePanelProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const nodeNames = new Map(nodes.map((node) => [node.id, node.name]))
  const currentStep = simulation.steps[activeStepIndex]

  return (
    <section
      aria-label="Simulation trace"
      className={cn(
        'absolute right-0 bottom-0 left-0 z-30 flex flex-col overflow-hidden border-t border-border/80 bg-card/95 shadow-lg backdrop-blur-md',
        isExpanded ? 'h-64 max-h-[45vh]' : 'h-11',
      )}
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <ListOrdered className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <h2 className="truncate text-xs font-semibold">Simulation trace</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
            {simulation.steps.length} steps
          </span>
          {isSimActive && (
            <span className="hidden text-[10px] text-muted-foreground sm:inline">
              {isPlaying ? 'Playing' : 'Paused'} · {currentStep ? `Step ${activeStepIndex + 1}` : 'Ready'}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded((expanded) => !expanded)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse simulation trace' : 'Expand simulation trace'}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {isExpanded ? (
            <ChevronDown className="size-4" aria-hidden="true" />
          ) : (
            <ChevronUp className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {simulation.steps.length > 0 ? (
            <div className="space-y-2 px-3 pb-3">
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2">
                <p className="mb-1 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                  Client response
                </p>
                <p className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-foreground">
                  {simulation.clientDeviceOutput}
                </p>
              </div>

              <ol className="space-y-1.5" aria-label="Simulation steps">
                {simulation.steps.map((step, index) => {
                  const isCurrent = index === activeStepIndex
                  const isResponse = step.stage === 'response'
                  const components = step.nodeIds
                    .map((nodeId) => nodeNames.get(nodeId) ?? nodeId)
                    .filter((name, componentIndex, names) => names.indexOf(name) === componentIndex)

                  return (
                    <li key={`${step.index}-${step.description}`}>
                      <button
                        type="button"
                        onClick={() => onSelectStep(index)}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={cn(
                          'w-full rounded-lg border px-3 py-2 text-left transition-colors',
                          isCurrent
                            ? 'border-primary/40 bg-primary/5'
                            : 'border-border/70 bg-background/70 hover:bg-accent/60',
                        )}
                      >
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          {step.stage && (
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase',
                                isResponse
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : step.packetKind === 'failed'
                                    ? 'bg-destructive/10 text-destructive'
                                    : 'bg-muted text-muted-foreground',
                              )}
                            >
                              {step.stage.replaceAll('_', ' ')}
                            </span>
                          )}
                          {components.length > 0 && (
                            <span className="text-[10px] text-muted-foreground">
                              {components.join(' → ')}
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap break-words text-[11px] leading-relaxed text-foreground">
                          {step.description}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          ) : (
            <p className="px-3 pb-3 text-xs text-muted-foreground">
              {simulation.insight || 'Add and connect components to see the request and response trace.'}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
