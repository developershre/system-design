import { AlertTriangle, BookOpen, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react'
import { ComponentPreview3D } from '@/components/ComponentPreview3D'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MODULE_MAP } from '@/lib/modules'
import type { NodeTelemetry } from '@/lib/simulator'
import { cn } from 'cn'
import type { DesignNode, ModuleType } from '@/types/design'

interface ModuleInfoCardProps {
  type: ModuleType
  node?: DesignNode
  healthNote?: NodeTelemetry
  hint?: string
  compact?: boolean
  onOpenGuide?: () => void
  className?: string
}

const CATEGORY_LABELS = {
  core: 'Core',
  aws: 'AWS Cloud',
  devops: 'DevOps',
  automation: 'Auto & AI',
} as const

export function ModuleInfoCard({
  type,
  node,
  healthNote,
  hint,
  compact = false,
  onOpenGuide,
  className,
}: ModuleInfoCardProps) {
  const def = MODULE_MAP[type]

  return (
    <div
      className={cn(
        'rounded-xl border border-border/90 bg-card/95 p-3 shadow-lg backdrop-blur-md',
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/80 p-1">
          <ComponentPreview3D type={type} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-xs font-semibold text-foreground">
              {node ? node.name : def.label}
            </span>
            <Badge
              variant="secondary"
              className={cn('shrink-0 px-1.5 py-0 text-[9.5px]', def.badgeClass)}
            >
              {node ? def.label : CATEGORY_LABELS[def.category]}
            </Badge>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            {node && node.desc ? node.desc : def.role}
          </p>
        </div>
      </div>

      {/* Telemetry / Health status if hovering a board node */}
      {healthNote && healthNote.health !== 'healthy' && (
        <div
          className={cn(
            'mt-2 flex items-start gap-1.5 rounded-lg border px-2 py-1 text-[10.5px]',
            healthNote.health === 'bottleneck'
              ? 'border-destructive/40 bg-destructive/10 text-destructive'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
          )}
        >
          <AlertTriangle className="mt-0.5 size-3 shrink-0" />
          <span>{healthNote.reason}</span>
        </div>
      )}

      {/* Purpose / What it does */}
      <p className="mt-2 text-[11px] leading-relaxed text-foreground/90">{def.purpose}</p>

      {/* Beginner Analogy */}
      <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/8 px-2 py-1.5 text-[10.5px] leading-snug text-foreground/85">
        <Lightbulb className="mt-0.5 size-3 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>{def.simpleAnalogy}</span>
      </div>

      {/* Common Use Cases */}
      {!compact && def.whenToUse.length > 0 && (
        <div className="mt-2 space-y-1">
          <span className="flex items-center gap-1 font-mono text-[9.5px] font-semibold tracking-wider text-muted-foreground uppercase">
            <CheckCircle2 className="size-3 text-primary" />
            When to use
          </span>
          <ul className="space-y-0.5 text-[10.5px] leading-snug text-muted-foreground">
            {def.whenToUse.map((useCase, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1 size-1 shrink-0 rounded-full bg-primary/70" />
                <span>{useCase}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Real-world Tech Examples */}
      <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-muted/60 px-2 py-1 text-[10px]">
        <Sparkles className="size-3 shrink-0 text-primary" />
        <span className="truncate font-mono text-muted-foreground">{def.examples}</span>
      </div>

      {(hint || onOpenGuide) && (
        <div className="mt-2 flex items-center justify-between gap-2">
          {hint ? (
            <div className="font-mono text-[9.5px] text-muted-foreground/80">{hint}</div>
          ) : (
            <span />
          )}
          {onOpenGuide && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={onOpenGuide}
              className="h-6 shrink-0 gap-1 px-2 text-[10.5px]"
            >
              <BookOpen className="size-3" />
              Full Guide
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
