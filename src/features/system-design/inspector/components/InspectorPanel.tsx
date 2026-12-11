import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CopyPlus,
  GitFork,
  Layers,
  LayoutGrid,
  LocateFixed,
  Plus,
  RotateCcw,
  Route,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";
import { ComponentPreview3D } from "@/features/system-design/catalog/components/ComponentPreview3D";
import { ModuleInfoCard } from "@/features/system-design/catalog/components/ModuleInfoCard";
import { ModuleSvgIcon } from "@/features/system-design/catalog/components/ModuleSvgIcon";
import { ComponentConfigForm } from "@/features/system-design/inspector/components/ComponentConfigForm";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { isNodeCenterInsideBounds } from "@/features/system-design/canvas/lib/layout";
import {
  GROUP_COLOR_META,
  MODULE_DEFINITIONS,
  MODULE_MAP,
} from "@/features/system-design/catalog/lib/modules";
import type { SimulationReport } from "@/features/system-design/simulation/lib/simulator";
import { cn } from "cn";
import type {
  DesignEdge,
  DesignGroup,
  DesignNode,
  GroupColorId,
  ModuleType,
  Selection,
} from "@/features/system-design/types";

interface InspectorPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedNode: DesignNode | null;
  selectedEdge: DesignEdge | null;
  selectedGroup: DesignGroup | null;
  nodes: DesignNode[];
  edges: DesignEdge[];
  groups: DesignGroup[];
  nodeById: Map<string, DesignNode>;
  simulation: SimulationReport;
  trafficRps: number;
  onSelect: (selection: Selection) => void;
  onUpdateNode: (id: string, patch: Partial<DesignNode>) => void;
  onDuplicateNode: (id: string) => void;
  onDeleteNode: (id: string) => void;
  onUpdateEdge: (id: string, patch: Partial<DesignEdge>) => void;
  onReverseEdge: (id: string) => void;
  onSplitEdge: (id: string, type: ModuleType) => void;
  onCreateEdge: (fromId: string, toId: string) => void;
  onDeleteEdge: (id: string) => void;
  onCreateGroup: () => void;
  onUpdateGroup: (id: string, patch: Partial<DesignGroup>) => void;
  onDeleteGroup: (id: string) => void;
  onAutoLayout: () => void;
  onCenterNode: (nodeId: string | null) => void;
  onQuickFixBottleneck: (nodeId: string, addType: ModuleType) => void;
  onOpenGuide: (type: ModuleType, nodeId?: string) => void;
  onSendRequest: () => void;
  onResetAllRoutes: () => void;
  onClearCanvas: () => void;
}

const PROTOCOL_SUGGESTIONS = [
  "REST",
  "gRPC",
  "GraphQL",
  "WebSocket",
  "Async events",
  "SQL",
  "Cache",
];

export function InspectorPanel({
  open,
  onOpenChange,
  selectedNode,
  selectedEdge,
  selectedGroup,
  nodes,
  edges,
  groups,
  nodeById,
  simulation,
  trafficRps,
  onSelect,
  onUpdateNode,
  onDuplicateNode,
  onDeleteNode,
  onUpdateEdge,
  onReverseEdge,
  onSplitEdge,
  onCreateEdge,
  onDeleteEdge,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAutoLayout,
  onCenterNode,
  onQuickFixBottleneck,
  onOpenGuide,
  onSendRequest,
  onResetAllRoutes,
  onClearCanvas,
}: InspectorPanelProps) {
  const [dirQuery, setDirQuery] = useState("");

  const nodeTelemetry = selectedNode
    ? simulation.nodeTelemetry[selectedNode.id]
    : undefined;

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges.filter(
      (e) => e.from === selectedNode.id || e.to === selectedNode.id,
    );
  }, [selectedNode, edges]);

  const branchTargets = useMemo(() => {
    if (!selectedEdge) return [];
    return nodes.filter(
      (n) =>
        n.id !== selectedEdge.from &&
        n.id !== selectedEdge.to &&
        !edges.some((e) => e.from === selectedEdge.from && e.to === n.id),
    );
  }, [selectedEdge, edges, nodes]);

  const filteredDirectory = useMemo(() => {
    const q = dirQuery.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        MODULE_MAP[n.type].label.toLowerCase().includes(q),
    );
  }, [dirQuery, nodes]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        side="right"
        showOverlay={false}
        className="top-13 flex h-[calc(100dvh-3.25rem)] w-[min(32rem,calc(100vw-1rem))] flex-col border-l border-border bg-card/95 p-0 backdrop-blur-md sm:max-w-lg"
      >
        <SheetHeader className="sticky top-0 z-10 shrink-0 border-b border-border bg-card/95 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2 pr-6">
            <SheetTitle className="text-xs font-semibold tracking-wider uppercase">
              {selectedNode
                ? "Module Inspector"
                : selectedEdge
                  ? "Connection Inspector"
                  : selectedGroup
                    ? "Group Inspector"
                    : "Board Explorer"}
            </SheetTitle>
            {selectedNode && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <ComponentPreview3D
                  type={selectedNode.type}
                  className="size-3.5"
                />
                {MODULE_MAP[selectedNode.type].label}
              </Badge>
            )}
            {selectedNode && nodeTelemetry && (
              <Badge
                variant={nodeTelemetry.health === "bottleneck" ? "destructive" : nodeTelemetry.health === "warn" ? "secondary" : "outline"}
                className="capitalize text-[10px]"
              >
                {nodeTelemetry.health === "bottleneck" ? "Bottleneck" : nodeTelemetry.health === "warn" ? "At risk" : "Healthy"}
              </Badge>
            )}
            {selectedGroup && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Layers className="size-3" />
                {
                  selectedGroup.nodeIds.filter((id) => nodeById.has(id)).length
                }{" "}
                modules
              </Badge>
            )}
          </div>
          <SheetDescription className="text-[11px]">
            {selectedNode
              ? "Modify module properties, inspect links, or view usage guide."
              : selectedEdge
                ? "Edit protocol, arrange path, split, or reverse flow."
                : selectedGroup
                  ? "Rename this zone, pick a color, or add/remove components."
                  : "Create component groups, jump to modules, or tidy layout."}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 p-4">
            {selectedNode ? (
              <div className="space-y-3.5">
                {nodeTelemetry && nodeTelemetry.health !== "healthy" && (
                  <Alert
                    variant={
                      nodeTelemetry.health === "bottleneck"
                        ? "destructive"
                        : "default"
                    }
                    className={cn(
                      "space-y-2 p-2.5 text-xs",
                      nodeTelemetry.health !== "bottleneck" &&
                        "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
                    )}
                  >
                    <AlertTriangle className="size-3.5" />
                    <AlertDescription className="space-y-2 text-xs text-current">
                      <div className="font-medium">{nodeTelemetry.reason}</div>
                      {(selectedNode.type === "database" ||
                        selectedNode.type === "aws_rds" ||
                        selectedNode.type === "service" ||
                        selectedNode.type === "aws_ec2" ||
                        selectedNode.type === "docker") && (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          className="w-full gap-1 text-[11px]"
                          onClick={() =>
                            onQuickFixBottleneck(
                              selectedNode.id,
                              selectedNode.type === "database" ||
                                selectedNode.type === "aws_rds"
                                ? "cache"
                                : "load_balancer",
                            )
                          }
                        >
                          <Wrench className="size-3" />
                          {selectedNode.type === "database" ||
                          selectedNode.type === "aws_rds"
                            ? "Quick Fix: Add & wire Cache"
                            : "Quick Fix: Add Load Balancer"}
                        </Button>
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label
                    htmlFor="node-name"
                    className="text-xs font-medium text-foreground"
                  >
                    Name
                  </Label>
                  <Input
                    id="node-name"
                    value={selectedNode.name}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, { name: e.target.value })
                    }
                    placeholder="Module name"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    3D Shape / Type
                  </Label>
                  <Select
                    value={selectedNode.type}
                    onValueChange={(value) => {
                      if (value) {
                        onUpdateNode(selectedNode.id, {
                          type: value as ModuleType,
                        });
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(val: string) => {
                          const modType = val as ModuleType;
                          const def = MODULE_MAP[modType];
                          return def ? (
                            <span className="inline-flex items-center gap-1.5">
                              <ModuleSvgIcon
                                type={modType}
                                className="size-3.5 text-muted-foreground"
                              />
                              <span>{def.label}</span>
                            </span>
                          ) : (
                            val
                          );
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {MODULE_DEFINITIONS.map((def) => (
                        <SelectItem key={def.type} value={def.type}>
                          <ModuleSvgIcon
                            type={def.type}
                            className="size-3.5 text-muted-foreground"
                          />
                          <span>{def.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    {MODULE_MAP[selectedNode.type].role}
                  </p>
                </div>

                <ComponentConfigForm
                  node={selectedNode}
                  trafficRps={trafficRps}
                  telemetry={nodeTelemetry}
                  onChangeConfig={(config) =>
                    onUpdateNode(selectedNode.id, { config })
                  }
                  onSendRequest={onSendRequest}
                />

                {selectedNode.type === "client" && (
                  <div
                    className="space-y-1.5 rounded-lg border border-border/70 bg-muted/25 p-3"
                    aria-live="polite"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-foreground">
                        Current scenario result
                      </span>
                      <Badge
                        variant={
                          simulation.overallStatus === "healthy"
                            ? "outline"
                            : simulation.overallStatus === "degraded"
                              ? "secondary"
                              : "destructive"
                        }
                        className="capitalize text-[9px]"
                      >
                        {simulation.overallStatus}
                      </Badge>
                    </div>
                    <p className="text-[11px] leading-relaxed text-foreground/90">
                      {simulation.clientDeviceOutput}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Component guide &amp; use
                  </span>
                  <ModuleInfoCard
                    type={selectedNode.type}
                    onOpenGuide={() =>
                      onOpenGuide(selectedNode.type, selectedNode.id)
                    }
                    className="border-border/70 bg-muted/35 p-2.5 shadow-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="node-desc"
                    className="text-xs font-medium text-foreground"
                  >
                    Notes
                  </Label>
                  <Textarea
                    id="node-desc"
                    rows={3}
                    value={selectedNode.desc}
                    onChange={(e) =>
                      onUpdateNode(selectedNode.id, { desc: e.target.value })
                    }
                    placeholder="Responsibilities, tech choices, scaling notes..."
                  />
                </div>

                {/* Connected Links Explorer */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Connections ({connectedEdges.length})
                  </span>
                  {connectedEdges.length > 0 ? (
                    <div className="space-y-1">
                      {connectedEdges.map((edge) => {
                        const isOutgoing = edge.from === selectedNode.id;
                        const peerId = isOutgoing ? edge.to : edge.from;
                        const peerName = nodeById.get(peerId)?.name ?? peerId;
                        return (
                          <Button
                            key={edge.id}
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              onSelect({ kind: "edge", id: edge.id })
                            }
                            className="h-auto w-full justify-between gap-2 px-2.5 py-1.5 text-left text-[11px]"
                          >
                            <span className="truncate font-medium text-foreground">
                              {isOutgoing ? `→ ${peerName}` : `← ${peerName}`}
                            </span>
                            {edge.label && (
                              <Badge
                                variant="secondary"
                                className="shrink-0 px-1.5 py-0 font-mono text-[9.5px]"
                              >
                                {edge.label}
                              </Badge>
                            )}
                          </Button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      No connections yet. Drag the + port on this component onto
                      another.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => onCenterNode(selectedNode.id)}
                  >
                    <LocateFixed className="size-3.5" />
                    Center
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => onDuplicateNode(selectedNode.id)}
                  >
                    <CopyPlus className="size-3.5" />
                    Duplicate
                  </Button>
                </div>

                <Separator />

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => onDeleteNode(selectedNode.id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete module
                </Button>
              </div>
            ) : selectedEdge ? (
              <div className="space-y-3.5">
                <div className="rounded-lg border border-border bg-background p-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Direction</span>
                    <Badge variant="outline" className="font-mono text-[9.5px]">
                      {simulation.edgePacketKinds[selectedEdge.id] ?? "request"}
                    </Badge>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 font-medium text-foreground">
                    <Button
                      type="button"
                      variant="link"
                      size="xs"
                      onClick={() => {
                        onSelect({ kind: "node", id: selectedEdge.from });
                        onCenterNode(selectedEdge.from);
                      }}
                      className="h-auto truncate px-0 text-xs"
                    >
                      {nodeById.get(selectedEdge.from)?.name ??
                        selectedEdge.from}
                    </Button>
                    <span className="shrink-0 text-muted-foreground">
                      {selectedEdge.bidirectional ? "↔" : "→"}
                    </span>
                    <Button
                      type="button"
                      variant="link"
                      size="xs"
                      onClick={() => {
                        onSelect({ kind: "node", id: selectedEdge.to });
                        onCenterNode(selectedEdge.to);
                      }}
                      className="h-auto truncate px-0 text-xs"
                    >
                      {nodeById.get(selectedEdge.to)?.name ?? selectedEdge.to}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edge-label"
                    className="text-xs font-medium text-foreground"
                  >
                    Label (protocol / payload)
                  </Label>
                  <Input
                    id="edge-label"
                    value={selectedEdge.label}
                    onChange={(e) =>
                      onUpdateEdge(selectedEdge.id, { label: e.target.value })
                    }
                    placeholder="e.g. REST, gRPC, events"
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {PROTOCOL_SUGGESTIONS.map((proto) => (
                      <Button
                        key={proto}
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          onUpdateEdge(selectedEdge.id, { label: proto })
                        }
                        className="h-6 px-1.5 text-[10px] text-muted-foreground"
                      >
                        {proto}
                      </Button>
                    ))}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5"
                  aria-pressed={Boolean(selectedEdge.bidirectional)}
                  onClick={() =>
                    onUpdateEdge(selectedEdge.id, {
                      bidirectional: !selectedEdge.bidirectional,
                    })
                  }
                >
                  <ArrowLeftRight className="size-3.5" />
                  {selectedEdge.bidirectional
                    ? "Disable bidirectional flow"
                    : "Enable bidirectional flow"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => onReverseEdge(selectedEdge.id)}
                >
                  <ArrowLeftRight className="size-3.5" />
                  Reverse direction
                </Button>

                <div className="space-y-2 rounded-lg border border-border  p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <Route className="size-3.5 text-primary" />
                      Arrange connector path
                    </div>
                    {(selectedEdge.waypoint ||
                      selectedEdge.routeBend === "flip") && (
                      <Badge variant="secondary" className="text-[10px]">
                        Custom
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    Drag the connector line, label, or midpoint handle on the
                    board to route around components.
                  </p>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      variant={
                        selectedEdge.routeBend === "flip"
                          ? "default"
                          : "outline"
                      }
                      size="xs"
                      className="flex-1 gap-1 text-[11px]"
                      onClick={() =>
                        onUpdateEdge(selectedEdge.id, {
                          routeBend:
                            selectedEdge.routeBend === "flip" ? "auto" : "flip",
                        })
                      }
                    >
                      <Route className="size-3" />
                      {selectedEdge.routeBend === "flip"
                        ? "Bend: Flipped"
                        : "Flip bend"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="gap-1 text-[11px]"
                      disabled={
                        !selectedEdge.waypoint &&
                        selectedEdge.routeBend !== "flip"
                      }
                      onClick={() =>
                        onUpdateEdge(selectedEdge.id, {
                          waypoint: undefined,
                          routeBend: undefined,
                        })
                      }
                    >
                      <RotateCcw className="size-3" />
                      Reset path
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-border  p-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <GitFork className="size-3.5 text-primary" />
                    Split &amp; insert component
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Insert a module in the middle, or drag the{" "}
                    <strong>+</strong> handle on the line to branch.
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {(
                      [
                        "load_balancer",
                        "api_gateway",
                        "cache",
                        "queue",
                        "aws_lambda",
                        "docker",
                        "n8n",
                      ] as ModuleType[]
                    ).map((t) => (
                      <Button
                        key={t}
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => onSplitEdge(selectedEdge.id, t)}
                        className="h-6 px-2 text-[10.5px]"
                      >
                        + {MODULE_MAP[t].label}
                      </Button>
                    ))}
                  </div>
                </div>

                {branchTargets.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-foreground">
                      Branch from {nodeById.get(selectedEdge.from)?.name} to:
                    </span>
                    <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                      {branchTargets.map((target) => (
                        <Button
                          key={target.id}
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            onCreateEdge(selectedEdge.from, target.id)
                          }
                          className="h-6 px-2 text-[10.5px] text-muted-foreground"
                        >
                          + {target.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => onDeleteEdge(selectedEdge.id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete connection
                </Button>
              </div>
            ) : selectedGroup ? (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="group-name"
                    className="text-xs font-medium text-foreground"
                  >
                    Group name
                  </Label>
                  <Input
                    id="group-name"
                    value={selectedGroup.name}
                    onChange={(e) =>
                      onUpdateGroup(selectedGroup.id, { name: e.target.value })
                    }
                    placeholder="e.g. AWS VPC, Core Services, Data Tier"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Zone color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(GROUP_COLOR_META) as GroupColorId[]).map(
                      (colorId) => {
                        const meta = GROUP_COLOR_META[colorId];
                        const active = selectedGroup.color === colorId;
                        return (
                          <Button
                            key={colorId}
                            type="button"
                            size="xs"
                            variant={active ? "secondary" : "outline"}
                            onClick={() =>
                              onUpdateGroup(selectedGroup.id, {
                                color: colorId,
                              })
                            }
                            className={cn(
                              "h-7 gap-1.5 px-2 text-[11px]",
                              active &&
                                "border-primary/60 bg-primary/10 text-foreground",
                            )}
                          >
                            <span
                              className={cn(
                                "size-2.5 rounded-full",
                                meta.swatchClass,
                              )}
                            />
                            {meta.label}
                          </Button>
                        );
                      },
                    )}
                  </div>
                </div>

                {selectedGroup.bounds && (
                  <div className="space-y-2 rounded-lg border border-border/70 bg-muted/35 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        Area Bounds
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {Math.round(selectedGroup.bounds.width)} ×{" "}
                        {Math.round(selectedGroup.bounds.height)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      className="w-full text-[11px]"
                      onClick={() => {
                        const enclosed = nodes
                          .filter((n) =>
                            isNodeCenterInsideBounds(n, selectedGroup.bounds!),
                          )
                          .map((n) => n.id);
                        onUpdateGroup(selectedGroup.id, {
                          nodeIds: Array.from(
                            new Set([...selectedGroup.nodeIds, ...enclosed]),
                          ),
                        });
                      }}
                    >
                      Capture Modules Inside Area
                    </Button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Components in group (
                    {
                      selectedGroup.nodeIds.filter((id) => nodeById.has(id))
                        .length
                    }
                    )
                  </span>
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                    {nodes.map((node) => {
                      const included = selectedGroup.nodeIds.includes(node.id);
                      return (
                        <Button
                          key={node.id}
                          type="button"
                          variant={included ? "secondary" : "outline"}
                          size="sm"
                          onClick={() => {
                            const nextIds = included
                              ? selectedGroup.nodeIds.filter(
                                  (id) => id !== node.id,
                                )
                              : [...selectedGroup.nodeIds, node.id];
                            onUpdateGroup(selectedGroup.id, {
                              nodeIds: nextIds,
                            });
                          }}
                          className={cn(
                            "h-auto w-full justify-start gap-2 px-2 py-1.5 text-left",
                            included &&
                              "border-primary/50 bg-primary/5 text-foreground",
                          )}
                        >
                          <Checkbox
                            checked={included}
                            className="pointer-events-none"
                          />
                          <ComponentPreview3D
                            type={node.type}
                            className="size-5 shrink-0"
                          />
                          <span className="min-w-0 flex-1 truncate text-xs font-medium">
                            {node.name}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5"
                  disabled={selectedGroup.nodeIds.length === 0}
                  onClick={() => onCenterNode(selectedGroup.nodeIds[0] ?? null)}
                >
                  <LocateFixed className="size-3.5" />
                  Center on group
                </Button>

                <Separator />

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => onDeleteGroup(selectedGroup.id)}
                >
                  <Trash2 className="size-3.5" />
                  Ungroup components
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2 rounded-lg border border-border bg-background p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">
                      System Optimization
                    </span>
                    <Badge
                      variant={
                        simulation.optimizationScore >= 85
                          ? "outline"
                          : simulation.optimizationScore >= 60
                            ? "secondary"
                            : "destructive"
                      }
                      className="font-mono text-[10px]"
                    >
                      {simulation.optimizationScore}/100
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] text-muted-foreground">
                    <div>p50: {simulation.estimatedLatencyMs}ms</div>
                    <div>p95: {simulation.p95LatencyMs}ms</div>
                    <div>p99: {simulation.p99LatencyMs}ms</div>
                    <div>
                      Goodput:{" "}
                      {simulation.effectiveThroughputRps.toLocaleString()} rps
                    </div>
                  </div>
                  <div className="space-y-1 border-t border-border/60 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Client Device Sees
                      </span>
                      <Badge
                        variant={
                          simulation.hasClientReturnPath
                            ? "outline"
                            : "destructive"
                        }
                        className="text-[9px]"
                      >
                        {simulation.hasClientReturnPath
                          ? "Response Wired"
                          : "No Return Link"}
                      </Badge>
                    </div>
                    <p className="text-[11px] leading-snug text-foreground/90">
                      {simulation.clientDeviceOutput}
                    </p>
                  </div>
                  {simulation.optimizationTips.length > 0 && (
                    <div className="space-y-1 border-t border-border/60 pt-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Tuning Recommendations
                      </span>
                      <ul className="space-y-1 text-[11px] leading-snug text-foreground/90">
                        {simulation.optimizationTips.map((tip) => (
                          <li key={tip} className="flex items-start gap-1.5">
                            <span className="mt-1 size-1 shrink-0 rounded-full bg-primary" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-lg border border-border bg-background p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Components</span>
                    <span className="font-medium tabular-nums">
                      {nodes.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Connections</span>
                    <span className="font-medium tabular-nums">
                      {edges.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Groups</span>
                    <span className="font-medium tabular-nums">
                      {groups.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Component groups ({groups.length})
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="h-6 gap-1 px-2 text-[11px]"
                      disabled={nodes.length === 0}
                      onClick={onCreateGroup}
                    >
                      <Plus className="size-3" />
                      New group
                    </Button>
                  </div>
                  {groups.length > 0 ? (
                    <div className="space-y-1">
                      {groups.map((g) => {
                        const theme = GROUP_COLOR_META[g.color];
                        const count = g.nodeIds.filter((id) =>
                          nodeById.has(id),
                        ).length;
                        return (
                          <Button
                            key={g.id}
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              onSelect({ kind: "group", id: g.id })
                            }
                            className="h-auto w-full justify-between gap-2 px-2.5 py-1.5 text-left text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  "size-2.5 shrink-0 rounded-full",
                                  theme.swatchClass,
                                )}
                              />
                              <span className="truncate font-medium text-foreground">
                                {g.name}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {count} items
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Shift+click multiple components on the canvas or click New
                      group to bundle them into a container zone.
                    </p>
                  )}
                </div>

                <Separator />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    className="flex-1 gap-1.5"
                    onClick={onAutoLayout}
                    disabled={nodes.length === 0}
                  >
                    <LayoutGrid className="size-3.5" />
                    Auto-layout
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => onCenterNode(null)}
                    disabled={nodes.length === 0}
                  >
                    <LocateFixed className="size-3.5" />
                    Center
                  </Button>
                </div>

                {edges.some((e) => e.waypoint || e.routeBend === "flip") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 text-xs"
                    onClick={onResetAllRoutes}
                  >
                    <RotateCcw className="size-3.5" />
                    Reset all custom connector paths
                  </Button>
                )}

                <Separator />

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground">
                    Modules on board ({nodes.length})
                  </span>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={dirQuery}
                      onChange={(e) => setDirQuery(e.target.value)}
                      placeholder="Jump to module..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                    {filteredDirectory.map((node) => {
                      const telemetry = simulation.nodeTelemetry[node.id];
                      return (
                        <Button
                          key={node.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            onSelect({ kind: "node", id: node.id });
                            onCenterNode(node.id);
                          }}
                          className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-left"
                        >
                          <ComponentPreview3D
                            type={node.type}
                            className="size-6 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-medium text-foreground">
                              {node.name}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground">
                              {MODULE_MAP[node.type].label}
                            </div>
                          </div>
                          {telemetry && telemetry.health !== "healthy" && (
                            <span
                              title={telemetry.reason}
                              className={cn(
                                "size-2 shrink-0 rounded-full",
                                telemetry.health === "bottleneck"
                                  ? "bg-destructive"
                                  : "bg-amber-500",
                              )}
                            />
                          )}
                        </Button>
                      );
                    })}
                    {filteredDirectory.length === 0 && (
                      <p className="py-3 text-center text-[11px] text-muted-foreground">
                        No matching modules
                      </p>
                    )}
                  </div>
                </div>

                <Separator />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full text-xs text-muted-foreground"
                  onClick={onClearCanvas}
                  disabled={nodes.length === 0}
                >
                  Clear board
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
