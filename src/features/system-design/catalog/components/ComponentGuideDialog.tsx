import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Lightbulb,
  Link2,
  LocateFixed,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ComponentPreview3D } from "@/features/system-design/catalog/components/ComponentPreview3D";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MODULE_DEFINITIONS,
  MODULE_MAP,
} from "@/features/system-design/catalog/lib/modules";
import type { SimulationReport } from "@/features/system-design/simulation/lib/simulator";
import { cn } from "cn";
import type { DesignNode, ModuleType } from "@/features/system-design/types";

export interface GuideTarget {
  type: ModuleType;
  nodeId?: string;
}

interface ComponentGuideDialogProps {
  target: GuideTarget | null;
  onClose: () => void;
  onSelectType: (type: ModuleType) => void;
  nodeById: Map<string, DesignNode>;
  simulation: SimulationReport;
  onAddNode: (type: ModuleType) => void;
  onFocusNode: (nodeId: string) => void;
}

const CATEGORY_DISPLAY = {
  core: "Core Building Block",
  aws: "AWS Cloud",
  devops: "DevOps & Infrastructure",
  automation: "Automation & AI",
} as const;

export function ComponentGuideDialog({
  target,
  onClose,
  onSelectType,
  nodeById,
  simulation,
  onAddNode,
  onFocusNode,
}: ComponentGuideDialogProps) {
  if (!target) return null;

  const def = MODULE_MAP[target.type];
  const boardNode = target.nodeId ? nodeById.get(target.nodeId) : undefined;
  const telemetry = boardNode
    ? simulation.nodeTelemetry[boardNode.id]
    : undefined;

  const currentIdx = MODULE_DEFINITIONS.findIndex((m) => m.type === def.type);
  const prevDef =
    MODULE_DEFINITIONS[
      (currentIdx - 1 + MODULE_DEFINITIONS.length) % MODULE_DEFINITIONS.length
    ];
  const nextDef =
    MODULE_DEFINITIONS[(currentIdx + 1) % MODULE_DEFINITIONS.length];

  const exampleTools = def.examples
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto p-5 sm:max-w-xl">
        <DialogHeader className="gap-3 pr-8">
          <div className="flex items-start gap-3">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-muted/60 p-1.5 shadow-xs">
              <ComponentPreview3D type={def.type} className="size-11" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-bold text-foreground">
                  {def.label}
                </DialogTitle>
                <Badge
                  variant="secondary"
                  className={cn("text-[10px]", def.badgeClass)}
                >
                  {CATEGORY_DISPLAY[def.category]}
                </Badge>
              </div>
              <DialogDescription className="mt-1 text-xs font-medium text-muted-foreground">
                {def.role}
              </DialogDescription>
              {boardNode && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10.5px] text-indigo-700 dark:text-indigo-300">
                  <span>On your board:</span>
                  <strong className="font-semibold">{boardNode.name}</strong>
                </div>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          {/* Live Health Status if inspecting a placed board node */}
          {telemetry && telemetry.health !== "healthy" && (
            <Alert
              variant={
                telemetry.health === "bottleneck" ? "destructive" : "default"
              }
              className={cn(
                "rounded-xl",
                telemetry.health !== "bottleneck" &&
                  "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
              )}
            >
              <AlertTriangle className="size-4" />
              <AlertTitle className="text-xs font-semibold">
                {telemetry.health === "bottleneck"
                  ? "Bottleneck detected"
                  : "Scaling warning"}
              </AlertTitle>
              <AlertDescription className="text-[11px] text-current opacity-90">
                {telemetry.reason}
              </AlertDescription>
            </Alert>
          )}

          {/* Custom Board Node Description if provided */}
          {boardNode && boardNode.desc && boardNode.desc !== def.role && (
            <div className="rounded-xl border border-border  px-3 py-2">
              <div className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Role in this architecture
              </div>
              <p className="mt-1 text-xs leading-relaxed text-foreground">
                {boardNode.desc}
              </p>
            </div>
          )}

          {/* Everyday Analogy Callout */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
              <Lightbulb className="size-4 shrink-0" />
              <span>In Simple Words (Everyday Analogy)</span>
            </div>
            <p className="mt-1.5 leading-relaxed text-foreground/90">
              {def.simpleAnalogy}
            </p>
          </div>

          {/* What it does + How it works */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="gap-2.5 rounded-xl border border-border bg-muted/25 p-4 shadow-none">
              <CardHeader className="flex flex-row items-center gap-2 p-0">
                <BookOpen className="size-3.5 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  What It Does
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 text-xs leading-relaxed text-muted-foreground">
                {def.purpose}
              </CardContent>
            </Card>

            <Card className="gap-2.5 rounded-xl border border-border bg-muted/25 p-4 shadow-none">
              <CardHeader className="flex flex-row items-center gap-2 p-0">
                <Cpu className="size-3.5 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  How It Works
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 text-xs leading-relaxed text-muted-foreground">
                {def.howItWorks}
              </CardContent>
            </Card>
          </div>

          {/* When to use */}
          <Card className="gap-2.5 rounded-xl border border-border bg-card p-4 shadow-none">
            <CardHeader className="flex flex-row items-center gap-2 p-0">
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <CardTitle className="text-sm font-semibold">
                When To Use It
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="space-y-2 text-xs text-muted-foreground">
                {def.whenToUse.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Connects With + Scaling Tip */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="gap-2.5 rounded-xl border border-border bg-card p-4 shadow-none">
              <CardHeader className="flex flex-row items-center gap-2 p-0">
                <Link2 className="size-3.5 text-indigo-500" />
                <CardTitle className="text-sm font-semibold">
                  Commonly Connects With
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 p-0">
                {def.connectsWith.map((partnerLabel) => {
                  const matched = MODULE_DEFINITIONS.find(
                    (m) =>
                      m.label.toLowerCase() === partnerLabel.toLowerCase() ||
                      m.label
                        .toLowerCase()
                        .includes(partnerLabel.toLowerCase()),
                  );
                  return matched ? (
                    <Button
                      key={partnerLabel}
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onSelectType(matched.type)}
                      className="h-6 px-2 text-[10.5px]"
                    >
                      {matched.label}
                    </Button>
                  ) : (
                    <Badge
                      key={partnerLabel}
                      variant="secondary"
                      className="text-[10.5px]"
                    >
                      {partnerLabel}
                    </Badge>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/8 p-4 shadow-none">
              <CardHeader className="flex flex-row items-center gap-2 p-0">
                <TrendingUp className="size-3.5 shrink-0" />
                <CardTitle className="text-sm font-semibold text-sky-800 dark:text-sky-300">
                  Beginner Scaling Tip
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 text-xs leading-relaxed text-foreground/85">
                {def.scalingTip}
              </CardContent>
            </Card>
          </div>

          {/* Real-world Examples */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/35 px-3 py-2">
            <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              <Sparkles className="size-3 text-primary" />
              Popular tools:
            </span>
            {exampleTools.map((tool) => (
              <span
                key={tool}
                className="rounded-md border border-border/80 bg-background px-2 py-0.5 font-mono text-[10px] text-foreground"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>

        <DialogFooter className="mt-2 items-center justify-between gap-2 sm:justify-between">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="gap-1"
              onClick={() => onSelectType(prevDef.type)}
              title={`Previous: ${prevDef.label}`}
            >
              <ArrowLeft className="size-3" />
              <span className="max-w-24 truncate">{prevDef.label}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="gap-1"
              onClick={() => onSelectType(nextDef.type)}
              title={`Next: ${nextDef.label}`}
            >
              <span className="max-w-24 truncate">{nextDef.label}</span>
              <ArrowRight className="size-3" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            {boardNode && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => {
                  onFocusNode(boardNode.id);
                  onClose();
                }}
              >
                <LocateFixed className="size-3.5" />
                Focus on board
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => {
                onAddNode(def.type);
                onClose();
              }}
            >
              <Plus className="size-3.5" />
              Add {def.label}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
