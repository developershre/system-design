import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  buildSampleArchitecturePreview,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META } from '@/features/system-design/catalog/lib/modules'
import type { DesignDetailLevel } from '@/features/system-design/types'

interface SamplePreviewDialogProps {
  sample: StarterPromptIdea | null
  detailLevel: DesignDetailLevel
  onClose: () => void
  onOpenInStudio: (sample: StarterPromptIdea) => void
  ctaLabel?: string
}

/**
 * Shared modal showing request/response flow steps, client output, and included modules
 * for a sample system architecture blueprint.
 */
export function SamplePreviewDialog({
  sample,
  detailLevel,
  onClose,
  onOpenInStudio,
  ctaLabel = 'Open in 3D Studio',
}: SamplePreviewDialogProps) {
  const preview = sample ? buildSampleArchitecturePreview(sample.id, detailLevel) : null

  return (
    <Dialog
      open={sample !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl border-0 bg-transparent p-0 shadow-none ring-0 sm:max-w-2xl">
        {sample && preview && (
          <Card className="flex max-h-[calc(100dvh-2rem)] w-full flex-col gap-0 overflow-hidden rounded-xl border border-border bg-popover p-0 shadow-xl ring-0">
            <CardHeader className="shrink-0 gap-3 border-b border-border/70 px-5 pt-5 pb-4 pr-12 sm:px-6 sm:pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-[10px]">
                  {sample.category}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {DETAIL_LEVEL_META[detailLevel].label}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {sample.defaultRps.toLocaleString()} req/s
                </Badge>
              </div>
              <DialogTitle className="pt-1 font-heading text-xl leading-tight font-semibold sm:text-2xl">
                {sample.title}
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm leading-relaxed">
                {sample.tagline}
              </DialogDescription>
            </CardHeader>

            <CardContent className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              <section className="space-y-3">
                <h2 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  Request &amp; Response Flow
                </h2>
                <ol className="relative space-y-3 border-l border-border/80 pl-5">
                  {preview.flow.map((step, idx) => (
                    <li key={step} className="relative text-sm leading-relaxed text-muted-foreground">
                      <span className="absolute -left-[1.65rem] top-0 flex size-5 items-center justify-center rounded-full border border-primary/30 bg-card font-mono text-[10px] font-semibold text-primary">
                        {idx + 1}
                      </span>
                      <span className="block leading-6">{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {preview.clientOutput && (
                <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 sm:p-5">
                  <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    What Client Device Sees
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {preview.clientOutput}
                  </p>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-foreground">Included modules</h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {preview.nodes.length} components
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {preview.nodes.map((node) => (
                    <Badge
                      key={node.id}
                      variant="outline"
                      className="h-auto max-w-full gap-2 whitespace-normal bg-muted/35 px-2.5 py-1.5 text-xs leading-snug"
                    >
                      <ModuleSvgIcon type={node.type} className="size-4 shrink-0" />
                      {node.name}
                    </Badge>
                  ))}
                </div>
              </section>
            </CardContent>

            <CardFooter className="shrink-0 gap-2 border-border/70 px-5 py-4 sm:px-6">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const target = sample
                  onClose()
                  onOpenInStudio(target)
                }}
                className="gap-1.5"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </CardFooter>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  )
}
