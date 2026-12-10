import { Loader2, Play, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { STARTER_PROMPTS } from "@/lib/generator";
import { DETAIL_LEVEL_META } from "@/lib/modules";
import { cn } from "cn";
import type { DesignDetailLevel } from "@/features/system-design/types";

interface ArchitectSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prompt: string;
  onPromptChange: (value: string) => void;
  detailLevel: DesignDetailLevel;
  onDetailLevelChange: (level: DesignDetailLevel) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  error: string | null;
  summary: string;
  flow: string[];
  modelUsed?: string;
  provider?: string;
  hasNodes: boolean;
  onReplaySim: () => void;
}

export function ArchitectSheet({
  open,
  onOpenChange,
  prompt,
  onPromptChange,
  detailLevel,
  onDetailLevelChange,
  onGenerate,
  isGenerating,
  error,
  summary,
  flow,
  modelUsed,
  provider,
  hasNodes,
  onReplaySim,
}: ArchitectSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-full overflow-y-auto p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <SheetTitle className="text-sm font-semibold">
              AI Architect — Generate Design
            </SheetTitle>
          </div>
          <SheetDescription className="text-xs">
            Describe your system and pick Low, Mid, or High level to generate
            the architecture.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 p-4">
          {/* Prompt Box */}
          <div className="space-y-2">
            <label
              htmlFor="architect-prompt"
              className="text-xs font-medium text-foreground"
            >
              1. Describe your app or system
            </label>
            <Textarea
              id="architect-prompt"
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  onGenerate();
                }
              }}
              placeholder="Describe users, features, integrations, AWS/Kubernetes services, n8n automations, traffic scale..."
              rows={4}
              className="resize-none text-xs leading-relaxed"
            />
          </div>

          {/* Starter prompt ideas (only fill text — do not generate) */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Prompt ideas (click to fill prompt text):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((idea) => (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() => onPromptChange(idea.prompt)}
                  className="rounded-lg border border-border  px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  {idea.title}
                </button>
              ))}
            </div>
          </div>

          {/* Explicit detail level selection */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground">
              2. How do you want the design generated?
            </span>
            <div className="space-y-1.5">
              {(["low", "mid", "high"] as DesignDetailLevel[]).map((lvl) => {
                const active = detailLevel === lvl;
                const meta = DETAIL_LEVEL_META[lvl];
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onDetailLevelChange(lvl)}
                    className={cn(
                      "w-full rounded-xl border p-2.5 text-left transition-all",
                      active
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border bg-background hover:border-primary/40",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        {meta.label}
                      </span>
                      <Badge
                        variant={active ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {meta.badge}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          <Button
            type="button"
            onClick={() => onGenerate()}
            disabled={isGenerating}
            className="w-full gap-1.5"
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating architecture...
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Generate {DETAIL_LEVEL_META[detailLevel].label}
              </>
            )}
          </Button>

          {/* Summary & Main Flow for last generated design */}
          {summary && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Architecture Summary
                  </span>
                  <Badge
                    variant="outline"
                    className="max-w-[55%] truncate text-[10px]"
                  >
                    {modelUsed
                      ? `via ${provider ?? "AI"} · ${modelUsed}`
                      : "AI Generated"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {summary}
                </p>

                {flow.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Main Request Flow
                      </span>
                      {hasNodes && (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          className="gap-1"
                          onClick={() => {
                            onReplaySim();
                            onOpenChange(false);
                          }}
                        >
                          <Play className="size-3" />
                          Simulate on board
                        </Button>
                      )}
                    </div>
                    <ol className="space-y-1.5">
                      {flow.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 rounded-lg border border-border/60 bg-background p-2 text-xs leading-snug text-muted-foreground"
                        >
                          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
