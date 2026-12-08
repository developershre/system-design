import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  buildSampleArchitecturePreview,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META } from '@/features/system-design/catalog/lib/modules'
import type { DesignDetailLevel } from '@/types/design'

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
      <DialogContent className="max-w-xl">
        {sample && preview && (
          <>
            <DialogHeader>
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
              <DialogTitle className="pt-1 font-heading text-lg">{sample.title}</DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {sample.tagline}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <span className="text-[11px] font-semibold tracking-wide text-foreground uppercase">
                  Request &amp; Response Flow
                </span>
                <ol className="relative space-y-2 border-l border-border/80 pl-4">
                  {preview.flow.map((step, idx) => (
                    <li key={step} className="relative text-muted-foreground">
                      <span className="absolute -left-[1.35rem] top-0.5 flex size-4 items-center justify-center rounded-full border border-primary/30 bg-card font-mono text-[9.5px] font-semibold text-primary">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {preview.clientOutput && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    What Client Device Sees
                  </span>
                  <p className="mt-1 leading-relaxed text-muted-foreground">
                    {preview.clientOutput}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-[11px] font-semibold tracking-wide text-foreground uppercase">
                  Included Modules ({preview.nodes.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {preview.nodes.map((node) => (
                    <Badge
                      key={node.id}
                      variant="outline"
                      className="gap-1.5 bg-muted/35 py-1 text-[10.5px]"
                    >
                      <ModuleSvgIcon type={node.type} className="size-3.5" />
                      {node.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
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
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
