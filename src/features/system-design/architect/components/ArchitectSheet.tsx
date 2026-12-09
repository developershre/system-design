import { AlertCircle, Loader2, Play, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { STARTER_PROMPTS } from "@/features/system-design/architect/lib/generator";
import { DETAIL_LEVEL_META } from "@/features/system-design/catalog/lib/modules";
import { cn } from "cn";
import type { DesignDetailLevel } from "@/types/design";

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
  clientOutput: string;
  liveClientOutput: string;
  hasClientReturnPath: boolean;
  flow: string[];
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
  clientOutput,
  liveClientOutput,
  hasClientReturnPath,
  flow,
  hasNodes,
  onReplaySim,
}: ArchitectSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="flex w-full flex-col p-0 sm:max-w-md"
      >
        <SheetHeader className="shrink-0 border-b border-border px-4 py-3.5">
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

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 p-4">
            {/* Prompt Box */}
            <div className="space-y-2">
              <Label
                htmlFor="architect-prompt"
                className="text-xs font-medium text-foreground"
              >
                1. Describe your app or system
              </Label>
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
                  <Button
                    key={idea.id}
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => onPromptChange(idea.prompt)}
                    className="h-7 rounded-lg text-[11px]"
                  >
                    {idea.title}
                  </Button>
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
                    <Card
                      key={lvl}
                      role="button"
                      tabIndex={0}
                      onClick={() => onDetailLevelChange(lvl)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onDetailLevelChange(lvl);
                        }
                      }}
                      className={cn(
                        "cursor-pointer gap-3 rounded-xl border p-3 text-left transition-all",
                        active
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-border bg-background hover:border-primary/40",
                      )}
                    >
                      <CardHeader className="flex flex-row items-center justify-between gap-2 p-0">
                        <CardTitle className="text-sm font-semibold text-foreground">
                          {meta.label}
                        </CardTitle>
                        <Badge
                          variant={active ? "default" : "secondary"}
                          className="text-[10px]"
                        >
                          {meta.badge}
                        </Badge>
                      </CardHeader>
                      <CardContent className="p-0 text-xs leading-relaxed text-muted-foreground">
                        {meta.description}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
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
            {(clientOutput || (hasNodes && liveClientOutput)) && (
              <>
                <Separator />
                <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      What Client Device Sees
                    </span>
                    <Badge
                      variant={hasClientReturnPath ? "outline" : "destructive"}
                      className="text-[10px]"
                    >
                      {hasClientReturnPath
                        ? "Closed-Loop Response"
                        : "Missing Return Path"}
                    </Badge>
                  </div>
                  {clientOutput && (
                    <p className="text-xs leading-relaxed text-foreground/90">
                      {clientOutput}
                    </p>
                  )}
                  {hasNodes && liveClientOutput && (
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground/80">
                        Live board:{" "}
                      </span>
                      {liveClientOutput}
                    </p>
                  )}
                </div>
              </>
            )}

            {summary && (
              <>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Architecture Summary
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      AI Generated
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
                            className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-2 text-[11px] leading-relaxed"
                          >
                            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                              {idx + 1}
                            </span>
                            <span className="text-foreground">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
