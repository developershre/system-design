import { AlertTriangle, BookOpen, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react'
import { ComponentPreview3D } from '@/features/system-design/catalog/components/ComponentPreview3D'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import type { NodeTelemetry } from '@/features/system-design/simulation/lib/simulator'
import { cn } from 'cn'
import type { DesignNode, ModuleType } from '@/features/system-design/types'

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
    <Card
      size="sm"
      className={cn(
        'gap-4 rounded-xl border border-border/90 bg-card/95 p-4 shadow-lg backdrop-blur-md',
        className,
      )}
    >
      <CardHeader className="flex flex-row items-start gap-3 p-0">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted/80 p-1">
          <ComponentPreview3D type={type} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <CardTitle className="min-w-0 break-words text-sm font-semibold">
              {node ? node.name : def.label}
            </CardTitle>
            <Badge
              variant="secondary"
              className={cn('shrink-0 px-2 py-0.5 text-[10px]', def.badgeClass)}
            >
              {node ? def.label : CATEGORY_LABELS[def.category]}
            </Badge>
          </div>
          <CardDescription className="mt-1.5 text-xs">
            {node && node.desc ? node.desc : def.role}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-0">
        {healthNote && healthNote.health !== 'healthy' && (
          <Alert
            variant={healthNote.health === 'bottleneck' ? 'destructive' : 'default'}
            className={cn(
              'px-3 py-2 text-xs',
              healthNote.health !== 'bottleneck' &&
                'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
            )}
          >
            <AlertTriangle className="size-4" />
            <AlertDescription className="text-xs leading-relaxed text-current">
              {healthNote.reason}
            </AlertDescription>
          </Alert>
        )}

        <p className="text-xs leading-relaxed text-foreground/90">{def.purpose}</p>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2.5 text-xs leading-relaxed text-foreground/85">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{def.simpleAnalogy}</span>
        </div>

        {!compact && def.whenToUse.length > 0 && (
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              <CheckCircle2 className="size-3.5 text-primary" />
            When to use
            </span>
            <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              {def.whenToUse.map((useCase, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70" />
                  <span>{useCase}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
          <span className="font-mono text-muted-foreground">{def.examples}</span>
        </div>
      </CardContent>

      {(hint || onOpenGuide) && (
        <CardFooter className="justify-between gap-2 border-t border-border/70 bg-transparent p-0 pt-3">
          {hint ? (
            <div className="font-mono text-[10px] text-muted-foreground/80">{hint}</div>
          ) : (
            <span />
          )}
          {onOpenGuide && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={onOpenGuide}
              className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
            >
              <BookOpen className="size-3.5" />
              Full Guide
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  )
}
