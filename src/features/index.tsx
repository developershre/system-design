import { useEffect, useMemo, useRef, useState } from "react";
import { ArchitectSheet } from "@/features/architect/components/ArchitectSheet";
import { ArchitectureCanvas } from "@/features/canvas/components/ArchitectureCanvas";
import { Canvas3D } from "@/features/canvas/components/Canvas3D";
import {
  CanvasContextMenu,
  type ContextMenuState,
} from "@/features/canvas/components/CanvasContextMenu";
import { CanvasIsometric } from "@/features/canvas/components/CanvasIsometric";
import { ComponentPalette } from "@/features/catalog/components/ComponentPalette";
import {
  ComponentGuideDialog,
  type GuideTarget,
} from "@/features/catalog/components/ComponentGuideDialog";
import { DesignHeader } from "@/features/layout/components/DesignHeader";
import { ExportSettingsSheet } from "@/features/settings/components/ExportSettingsSheet";
import { InspectorPanel } from "@/features/inspector/components/InspectorPanel";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  createNodeId,
  exportToMermaid,
  generateDesign,
  sanitizeWorkspaceJson,
  type SanitizedWorkspace,
} from "@/features/architect/lib/generator";
import { autoLayoutNodes } from "@/features/canvas/lib/layout";
import type { SceneStyleId } from "@/features/canvas/lib/models3d";
import { MODULE_MAP } from "@/features/catalog/lib/modules";
import { analyzeAndSimulate } from "@/features/simulation/lib/simulator";
import type {
  DesignDetailLevel,
  DesignEdge,
  DesignGroup,
  DesignNode,
  GroupColorId,
  ModuleType,
  Selection,
  ViewMode,
} from "@/types/design";

const THEME_STORAGE = "design-studio-theme";
const DESIGN_STORAGE = "design-studio-workspace-v3";
const VIEW_MODE_STORAGE = "design-studio-view-mode-v2";
const SCENE_STYLE_STORAGE = "design-studio-scene-style";
const GROUP_COLOR_CYCLE: GroupColorId[] = [
  "indigo",
  "emerald",
  "sky",
  "amber",
  "rose",
  "slate",
];

function loadInitialWorkspace(): SanitizedWorkspace {
  try {
    const raw = localStorage.getItem(DESIGN_STORAGE);
    if (raw) {
      const sanitized = sanitizeWorkspaceJson(raw);
      if (sanitized) return sanitized;
    }
  } catch {
    // Fallback to clean empty board
  }
  return {
    prompt: "",
    detailLevel: "mid",
    nodes: [],
    edges: [],
    groups: [],
    summary: "",
    flow: [],
  };
}

function AppWorkspace() {
  const { toggleSidebar } = useSidebar();
  const initial = useMemo(() => loadInitialWorkspace(), []);

  const [prompt, setPrompt] = useState(initial.prompt);
  const [detailLevel, setDetailLevel] = useState<DesignDetailLevel>(
    initial.detailLevel,
  );
  const [nodes, setNodes] = useState<DesignNode[]>(initial.nodes);
  const [edges, setEdges] = useState<DesignEdge[]>(initial.edges);
  const [groups, setGroups] = useState<DesignGroup[]>(initial.groups ?? []);
  const [summary, setSummary] = useState(initial.summary);
  const [flow, setFlow] = useState<string[]>(initial.flow);

  const [selection, setSelection] = useState<Selection>(null);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tapInsertCount, setTapInsertCount] = useState(0);

  const [isArchitectOpen, setIsArchitectOpen] = useState(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE);
      if (saved === "3d-iso" || saved === "3d-orbit" || saved === "2d")
        return saved;
    } catch {
      // Ignore storage errors
    }
    return "3d-iso";
  });

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE);
      if (saved === "dark") return true;
      if (saved === "light") return false;
    } catch {
      // Ignore storage access errors
    }
    return false;
  });

  const [sceneStyle, setSceneStyle] = useState<SceneStyleId>(() => {
    try {
      const saved = localStorage.getItem(SCENE_STYLE_STORAGE);
      if (saved === "studio" || saved === "cyber" || saved === "blueprint")
        return saved;
    } catch {
      // Ignore storage errors
    }
    return "studio";
  });

  const [trafficRps, setTrafficRps] = useState(5000);
  const [isSimActive, setIsSimActive] = useState(initial.nodes.length > 0);
  const [isPlaying, setIsPlaying] = useState(initial.nodes.length > 0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const viewportCenterRef = useRef<() => { x: number; y: number }>(() => ({
    x: 420,
    y: 260,
  }));
  const [centerRequest, setCenterRequest] = useState<{
    nodeId: string | null;
    nonce: number;
  } | null>(null);
  const [connectRequest, setConnectRequest] = useState<{
    nodeId: string;
    nonce: number;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [guideTarget, setGuideTarget] = useState<GuideTarget | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem(THEME_STORAGE, isDark ? "dark" : "light");
    } catch {
      // Ignore storage access errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE, viewMode);
    } catch {
      // Ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(SCENE_STYLE_STORAGE, sceneStyle);
    } catch {
      // Ignore storage errors
    }
  }, [sceneStyle]);

  useEffect(() => {
    try {
      const payload: SanitizedWorkspace = {
        prompt,
        detailLevel,
        nodes,
        edges,
        groups,
        summary,
        flow,
      };
      localStorage.setItem(DESIGN_STORAGE, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [prompt, detailLevel, nodes, edges, groups, summary, flow]);

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const simulation = useMemo(
    () => analyzeAndSimulate(nodes, edges, trafficRps),
    [nodes, edges, trafficRps],
  );

  useEffect(() => {
    if (!isPlaying || simulation.steps.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % simulation.steps.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [isPlaying, simulation.steps.length]);

  const selectedNode = useMemo(() => {
    if (selection?.kind !== "node") return null;
    return nodes.find((n) => n.id === selection.id) ?? null;
  }, [selection, nodes]);

  const selectedEdge = useMemo(() => {
    if (selection?.kind !== "edge") return null;
    return edges.find((e) => e.id === selection.id) ?? null;
  }, [selection, edges]);

  const selectedGroup = useMemo(() => {
    if (selection?.kind !== "group") return null;
    return groups.find((g) => g.id === selection.id) ?? null;
  }, [selection, groups]);

  const mermaidOutput = useMemo(
    () => exportToMermaid(nodes, edges),
    [nodes, edges],
  );

  const jsonOutput = useMemo(
    () =>
      JSON.stringify(
        {
          summary,
          flow,
          detailLevel,
          nodes,
          edges,
          groups,
        },
        null,
        2,
      ),
    [summary, flow, detailLevel, nodes, edges, groups],
  );

  const handleSelect = (next: Selection) => {
    setSelection(next);
    if (next !== null) {
      setMultiSelectedIds([]);
      setIsInspectorOpen(true);
    }
  };

  const handleToggleMultiSelect = (nodeId: string) => {
    setMultiSelectedIds((prev) =>
      prev.includes(nodeId)
        ? prev.filter((id) => id !== nodeId)
        : [...prev, nodeId],
    );
  };

  const handleCreateGroupFromSelection = () => {
    if (nodes.length === 0) return;
    let targetIds = multiSelectedIds.filter((id) => nodeById.has(id));
    if (
      targetIds.length === 0 &&
      selection?.kind === "node" &&
      nodeById.has(selection.id)
    ) {
      targetIds = [selection.id];
    }
    if (targetIds.length === 0) {
      targetIds = nodes.slice(0, Math.min(2, nodes.length)).map((n) => n.id);
    }

    const nextIndex = groups.length + 1;
    const color = GROUP_COLOR_CYCLE[groups.length % GROUP_COLOR_CYCLE.length];
    const newGroup: DesignGroup = {
      id: `grp_${Date.now().toString(36)}`,
      name: `Group ${nextIndex}`,
      color,
      nodeIds: targetIds,
    };
    setGroups((prev) => [...prev, newGroup]);
    setMultiSelectedIds([]);
    setSelection({ kind: "group", id: newGroup.id });
    setIsInspectorOpen(true);
  };

  const handleUpdateGroup = (id: string, patch: Partial<DesignGroup>) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    );
  };

  const handleMoveGroup = (groupId: string, dx: number, dy: number) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group || (dx === 0 && dy === 0)) return;
    const memberSet = new Set(group.nodeIds);
    setNodes((prev) =>
      prev.map((n) =>
        memberSet.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n,
      ),
    );
  };

  const handleDeleteGroup = (id: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
    setSelection(null);
  };

  const handleGenerate = async () => {
    setError(null);
    setIsGenerating(true);
    try {
      const result = await generateDesign(prompt, detailLevel);
      setNodes(result.nodes);
      setEdges(result.edges);
      setGroups([]);
      setMultiSelectedIds([]);
      setSummary(result.summary);
      setFlow(result.flow);
      setSelection(null);
      setActiveStepIndex(0);
      setIsSimActive(true);
      setIsPlaying(true);
      setIsArchitectOpen(false);
      setCenterRequest({ nodeId: null, nonce: Date.now() });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate design.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const addNodeAt = (type: ModuleType, x: number, y: number) => {
    const def = MODULE_MAP[type];
    const id = createNodeId(type);
    const newNode: DesignNode = {
      id,
      type,
      name: def.label,
      desc: def.role,
      x,
      y,
    };
    setNodes((prev) => [...prev, newNode]);
    handleSelect({ kind: "node", id });
  };

  const handleTapPalette = (type: ModuleType) => {
    const offset = (tapInsertCount % 6) * 32;
    setTapInsertCount((c) => c + 1);
    const center = viewportCenterRef.current();
    addNodeAt(
      type,
      center.x + (offset % 96) - 48,
      center.y + (offset % 96) - 48,
    );
  };

  const handleMoveNode = (id: string, x: number, y: number) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, y } : n)));
  };

  const handleUpdateNode = (id: string, patch: Partial<DesignNode>) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const handleDuplicateNode = (id: string) => {
    const source = nodeById.get(id);
    if (!source) return;
    const nextId = createNodeId(source.type);
    const copy: DesignNode = {
      ...source,
      id: nextId,
      name: `${source.name} Copy`,
      x: source.x + 80,
      y: source.y + 60,
    };
    setNodes((prev) => [...prev, copy]);
    handleSelect({ kind: "node", id: nextId });
  };

  const handleDeleteNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    setGroups((prev) =>
      prev
        .map((g) => ({ ...g, nodeIds: g.nodeIds.filter((nid) => nid !== id) }))
        .filter((g) => g.nodeIds.length > 0),
    );
    setMultiSelectedIds((prev) => prev.filter((nid) => nid !== id));
    setSelection(null);
  };

  const handleDeleteMultiSelected = () => {
    if (multiSelectedIds.length === 0) return;
    const deleteSet = new Set(multiSelectedIds);
    setNodes((prev) => prev.filter((n) => !deleteSet.has(n.id)));
    setEdges((prev) =>
      prev.filter((e) => !deleteSet.has(e.from) && !deleteSet.has(e.to)),
    );
    setGroups((prev) =>
      prev
        .map((g) => ({
          ...g,
          nodeIds: g.nodeIds.filter((nid) => !deleteSet.has(nid)),
        }))
        .filter((g) => g.nodeIds.length > 0),
    );
    setMultiSelectedIds([]);
    setSelection((prev) =>
      prev?.kind === "node" && deleteSet.has(prev.id) ? null : prev,
    );
  };

  const handleDuplicateMultiSelected = () => {
    if (multiSelectedIds.length === 0) return;
    const selectedSet = new Set(multiSelectedIds);
    const copies: DesignNode[] = [];
    const newIds: string[] = [];
    for (const node of nodes) {
      if (!selectedSet.has(node.id)) continue;
      const nextId = createNodeId(node.type);
      copies.push({
        ...node,
        id: nextId,
        name: `${node.name} Copy`,
        x: node.x + 80,
        y: node.y + 60,
      });
      newIds.push(nextId);
    }
    if (copies.length === 0) return;
    setNodes((prev) => [...prev, ...copies]);
    setMultiSelectedIds(newIds);
    setSelection(null);
  };

  const handleCreateEdge = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const exists = edges.some((e) => e.from === fromId && e.to === toId);
    if (exists) return;

    const newEdge: DesignEdge = {
      id: `edge_${fromId}_${toId}_${Date.now().toString(36)}`,
      from: fromId,
      to: toId,
      label: "REST",
    };
    setEdges((prev) => [...prev, newEdge]);
    handleSelect({ kind: "edge", id: newEdge.id });
  };

  const handleUpdateEdge = (id: string, patch: Partial<DesignEdge>) => {
    setEdges((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const handleReverseEdge = (id: string) => {
    setEdges((prev) =>
      prev.map((e) => (e.id === id ? { ...e, from: e.to, to: e.from } : e)),
    );
  };

  const handleSplitEdge = (edgeId: string, insertType: ModuleType) => {
    const targetEdge = edges.find((e) => e.id === edgeId);
    if (!targetEdge) return;
    const fromNode = nodeById.get(targetEdge.from);
    const toNode = nodeById.get(targetEdge.to);
    if (!fromNode || !toNode) return;

    const def = MODULE_MAP[insertType];
    const newId = createNodeId(insertType);
    const midX = Math.round((fromNode.x + toNode.x) / 2);
    const midY = Math.round((fromNode.y + toNode.y) / 2);

    const newNode: DesignNode = {
      id: newId,
      type: insertType,
      name: def.label,
      desc: def.role,
      x: midX,
      y: midY,
    };

    const edge1: DesignEdge = {
      id: `edge_${targetEdge.from}_${newId}_${Date.now().toString(36)}`,
      from: targetEdge.from,
      to: newId,
      label: targetEdge.label || "REST",
    };
    const edge2: DesignEdge = {
      id: `edge_${newId}_${targetEdge.to}_${(Date.now() + 1).toString(36)}`,
      from: newId,
      to: targetEdge.to,
      label: targetEdge.label || "REST",
    };

    setNodes((prev) => [...prev, newNode]);
    setEdges((prev) => [...prev.filter((e) => e.id !== edgeId), edge1, edge2]);
    setSelection({ kind: "node", id: newId });
  };

  const handleQuickFixBottleneck = (nodeId: string, addType: ModuleType) => {
    const target = nodeById.get(nodeId);
    if (!target) return;
    const def = MODULE_MAP[addType];
    const newId = createNodeId(addType);
    const newNode: DesignNode = {
      id: newId,
      type: addType,
      name: addType === "cache" ? "Read Cache" : "Load Balancer",
      desc: def.role,
      x: target.x - 160,
      y: target.y - 90,
    };

    const incoming = edges.find((e) => e.to === nodeId);
    const newEdges: DesignEdge[] = [];
    if (addType === "cache") {
      const callerId =
        incoming?.from ?? nodes.find((n) => n.type === "service")?.id;
      if (callerId) {
        newEdges.push({
          id: `edge_${callerId}_${newId}_${Date.now().toString(36)}`,
          from: callerId,
          to: newId,
          label: "Cache read",
        });
      }
      newEdges.push({
        id: `edge_${newId}_${nodeId}_${(Date.now() + 1).toString(36)}`,
        from: newId,
        to: nodeId,
        label: "Hydrate",
      });
    } else {
      const clientId =
        incoming?.from ?? nodes.find((n) => n.type === "client")?.id;
      if (clientId) {
        newEdges.push({
          id: `edge_${clientId}_${newId}_${Date.now().toString(36)}`,
          from: clientId,
          to: newId,
          label: "HTTPS",
        });
      }
      newEdges.push({
        id: `edge_${newId}_${nodeId}_${(Date.now() + 1).toString(36)}`,
        from: newId,
        to: nodeId,
        label: "Balance",
      });
    }

    setNodes((prev) => [...prev, newNode]);
    setEdges((prev) => [...prev, ...newEdges]);
    handleSelect({ kind: "node", id: newId });
  };

  const handleDeleteEdge = (id: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== id));
    setSelection(null);
  };

  const handleAutoLayout = () => {
    setNodes((prev) => autoLayoutNodes(prev, edges));
    setEdges((prev) =>
      prev.map(({ waypoint: _w, routeBend: _b, ...rest }) => rest),
    );
    setCenterRequest({ nodeId: null, nonce: Date.now() });
  };

  const handleResetAllRoutes = () => {
    setEdges((prev) =>
      prev.map(({ waypoint: _w, routeBend: _b, ...rest }) => rest),
    );
  };

  const handleClearCanvas = () => {
    setNodes([]);
    setEdges([]);
    setGroups([]);
    setMultiSelectedIds([]);
    setSummary("");
    setFlow([]);
    setSelection(null);
    setIsPlaying(false);
    setIsSimActive(false);
    setActiveStepIndex(0);
  };

  const handleImportJson = (jsonText: string): string | null => {
    try {
      const sanitized = sanitizeWorkspaceJson(jsonText);
      if (!sanitized) {
        return 'JSON must contain valid "nodes" and "edges" arrays (max 512 KB).';
      }
      setNodes(sanitized.nodes);
      setEdges(sanitized.edges);
      setGroups(sanitized.groups);
      if (sanitized.summary) setSummary(sanitized.summary);
      if (sanitized.flow.length > 0) setFlow(sanitized.flow);
      setDetailLevel(sanitized.detailLevel);
      setMultiSelectedIds([]);
      setSelection(null);
      setCenterRequest({ nodeId: null, nonce: Date.now() });
      return null;
    } catch {
      return "Invalid JSON format. Please check syntax and try again.";
    }
  };

  const handleTogglePlay = () => {
    if (simulation.steps.length === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      setIsSimActive(true);
      setIsPlaying(true);
    }
  };

  const handleReplaySim = () => {
    if (simulation.steps.length === 0) return;
    setActiveStepIndex(0);
    setIsSimActive(true);
    setIsPlaying(true);
  };

  const handleStepPrev = () => {
    if (simulation.steps.length === 0) return;
    setIsPlaying(false);
    setIsSimActive(true);
    setActiveStepIndex(
      (prev) => (prev - 1 + simulation.steps.length) % simulation.steps.length,
    );
  };

  const handleStepNext = () => {
    if (simulation.steps.length === 0) return;
    setIsPlaying(false);
    setIsSimActive(true);
    setActiveStepIndex((prev) => (prev + 1) % simulation.steps.length);
  };

  const shortcutHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});

  useEffect(() => {
    shortcutHandlerRef.current = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable),
      );

      if (e.key === "Escape") {
        if (contextMenu) {
          e.preventDefault();
          setContextMenu(null);
          return;
        }
        if (isTyping) return;
        if (guideTarget) {
          setGuideTarget(null);
          return;
        }
        if (multiSelectedIds.length > 0 || selection !== null) {
          setMultiSelectedIds([]);
          setSelection(null);
          return;
        }
        if (isArchitectOpen) setIsArchitectOpen(false);
        if (isInspectorOpen) setIsInspectorOpen(false);
        if (isExportOpen) setIsExportOpen(false);
        return;
      }

      if (isTyping) return;

      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (multiSelectedIds.length > 0) {
          e.preventDefault();
          handleDeleteMultiSelected();
        } else if (selection?.kind === "node") {
          e.preventDefault();
          handleDeleteNode(selection.id);
        } else if (selection?.kind === "edge") {
          e.preventDefault();
          handleDeleteEdge(selection.id);
        } else if (selection?.kind === "group") {
          e.preventDefault();
          handleDeleteGroup(selection.id);
        }
        return;
      }

      if (mod && key === "d") {
        if (selection?.kind === "node") {
          e.preventDefault();
          handleDuplicateNode(selection.id);
        } else if (multiSelectedIds.length > 0) {
          e.preventDefault();
          handleDuplicateMultiSelected();
        }
        return;
      }

      if (mod && key === "g") {
        if (multiSelectedIds.length > 0 || selection?.kind === "node") {
          e.preventDefault();
          handleCreateGroupFromSelection();
        }
        return;
      }

      if (mod || e.altKey) return;

      if (key === "r" && selection?.kind === "edge") {
        e.preventDefault();
        handleReverseEdge(selection.id);
        return;
      }

      if (key === "f" && selection?.kind === "edge") {
        e.preventDefault();
        const currentEdge = edges.find((edge) => edge.id === selection.id);
        if (currentEdge) {
          handleUpdateEdge(currentEdge.id, {
            routeBend: currentEdge.routeBend === "flip" ? "auto" : "flip",
            waypoint: undefined,
          });
        }
        return;
      }

      if (key === "c") {
        e.preventDefault();
        setCenterRequest({
          nodeId: selection?.kind === "node" ? selection.id : null,
          nonce: Date.now(),
        });
        return;
      }

      if (key === "l") {
        e.preventDefault();
        handleAutoLayout();
        return;
      }

      if (e.code === "Space" && target?.tagName !== "BUTTON") {
        e.preventDefault();
        handleTogglePlay();
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleStepPrev();
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleStepNext();
        return;
      }

      if (e.key === "1") {
        e.preventDefault();
        setViewMode("3d-iso");
        return;
      }

      if (e.key === "2") {
        e.preventDefault();
        setViewMode("3d-orbit");
        return;
      }

      if (e.key === "3") {
        e.preventDefault();
        setViewMode("2d");
        return;
      }

      if (key === "i") {
        e.preventDefault();
        setIsInspectorOpen((v) => !v);
        return;
      }

      if (key === "h" || e.key === "?") {
        e.preventDefault();
        if (selection?.kind === "node") {
          const selected = nodeById.get(selection.id);
          if (selected) {
            setGuideTarget({ type: selected.type, nodeId: selected.id });
            return;
          }
        }
        setGuideTarget({ type: "service" });
        return;
      }

      if (key === "k" || (e.key === "/" && !e.shiftKey)) {
        e.preventDefault();
        toggleSidebar();
      }
    };
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => shortcutHandlerRef.current(e);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <DesignHeader
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        isArchitectOpen={isArchitectOpen}
        onOpenArchitect={() => setIsArchitectOpen((v) => !v)}
        isInspectorOpen={isInspectorOpen}
        onToggleInspector={() => setIsInspectorOpen((v) => !v)}
        hasSelection={selection !== null}
        onOpenExport={() => setIsExportOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      {/* Full-viewport Main Workspace with Components Sidebar + Canvas */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <ComponentPalette
          onAddModule={handleTapPalette}
          onOpenGuide={(type) => setGuideTarget({ type })}
          viewMode={viewMode}
          visibleNodes={nodes}
        />

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {viewMode === "3d-iso" ? (
            <CanvasIsometric
              nodes={nodes}
              edges={edges}
              groups={groups}
              selection={selection}
              multiSelectedIds={multiSelectedIds}
              onSelect={handleSelect}
              onToggleMultiSelect={handleToggleMultiSelect}
              onClearMultiSelect={() => setMultiSelectedIds([])}
              onCreateGroupFromSelection={handleCreateGroupFromSelection}
              onMoveNode={handleMoveNode}
              onMoveGroup={handleMoveGroup}
              onDropNewNode={addNodeAt}
              onCreateEdge={handleCreateEdge}
              onUpdateEdge={handleUpdateEdge}
              viewportCenterRef={viewportCenterRef}
              centerRequest={centerRequest}
              connectRequest={connectRequest}
              simulation={simulation}
              isSimActive={isSimActive}
              isPlaying={isPlaying}
              activeStepIndex={activeStepIndex}
              trafficRps={trafficRps}
              onTogglePlay={handleTogglePlay}
              onStepPrev={handleStepPrev}
              onStepNext={handleStepNext}
              onReplaySim={handleReplaySim}
              onTrafficChange={setTrafficRps}
              onAutoLayout={handleAutoLayout}
              onOpenArchitect={() => setIsArchitectOpen(true)}
              onOpenContextMenu={setContextMenu}
              isDark={isDark}
            />
          ) : viewMode === "3d-orbit" ? (
            <Canvas3D
              nodes={nodes}
              edges={edges}
              groups={groups}
              selection={selection}
              multiSelectedIds={multiSelectedIds}
              onSelect={handleSelect}
              onToggleMultiSelect={handleToggleMultiSelect}
              onClearMultiSelect={() => setMultiSelectedIds([])}
              onCreateGroupFromSelection={handleCreateGroupFromSelection}
              onMoveNode={handleMoveNode}
              onMoveGroup={handleMoveGroup}
              onDropNewNode={addNodeAt}
              onCreateEdge={handleCreateEdge}
              onUpdateEdge={handleUpdateEdge}
              viewportCenterRef={viewportCenterRef}
              centerRequest={centerRequest}
              connectRequest={connectRequest}
              sceneStyle={sceneStyle}
              onChangeSceneStyle={setSceneStyle}
              simulation={simulation}
              isSimActive={isSimActive}
              isPlaying={isPlaying}
              activeStepIndex={activeStepIndex}
              trafficRps={trafficRps}
              onTogglePlay={handleTogglePlay}
              onStepPrev={handleStepPrev}
              onStepNext={handleStepNext}
              onReplaySim={handleReplaySim}
              onTrafficChange={setTrafficRps}
              onAutoLayout={handleAutoLayout}
              onOpenArchitect={() => setIsArchitectOpen(true)}
              onOpenContextMenu={setContextMenu}
            />
          ) : (
            <ArchitectureCanvas
              nodes={nodes}
              edges={edges}
              groups={groups}
              selection={selection}
              multiSelectedIds={multiSelectedIds}
              onSelect={handleSelect}
              onToggleMultiSelect={handleToggleMultiSelect}
              onClearMultiSelect={() => setMultiSelectedIds([])}
              onCreateGroupFromSelection={handleCreateGroupFromSelection}
              onMoveNode={handleMoveNode}
              onMoveGroup={handleMoveGroup}
              onDropNewNode={addNodeAt}
              onCreateEdge={handleCreateEdge}
              onUpdateEdge={handleUpdateEdge}
              viewportCenterRef={viewportCenterRef}
              centerRequest={centerRequest}
              connectRequest={connectRequest}
              simulation={simulation}
              isSimActive={isSimActive}
              isPlaying={isPlaying}
              activeStepIndex={activeStepIndex}
              trafficRps={trafficRps}
              onTogglePlay={handleTogglePlay}
              onStepPrev={handleStepPrev}
              onStepNext={handleStepNext}
              onReplaySim={handleReplaySim}
              onTrafficChange={setTrafficRps}
              onAutoLayout={handleAutoLayout}
              onOpenArchitect={() => setIsArchitectOpen(true)}
              onOpenContextMenu={setContextMenu}
              isDark={isDark}
            />
          )}
        </div>
      </div>

      <CanvasContextMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        nodeById={nodeById}
        edges={edges}
        groups={groups}
        hasNodes={nodes.length > 0}
        isPlaying={isPlaying}
        multiSelectedIds={multiSelectedIds}
        onSelect={handleSelect}
        onOpenInspector={() => setIsInspectorOpen(true)}
        onOpenArchitect={() => setIsArchitectOpen(true)}
        onOpenGuide={(type, nodeId) => setGuideTarget({ type, nodeId })}
        onStartConnectFromNode={(nodeId) =>
          setConnectRequest({ nodeId, nonce: Date.now() })
        }
        onToggleMultiSelect={handleToggleMultiSelect}
        onDuplicateNode={handleDuplicateNode}
        onDeleteNode={handleDeleteNode}
        onDeleteMultiSelected={handleDeleteMultiSelected}
        onCreateGroupFromSelection={handleCreateGroupFromSelection}
        onReverseEdge={handleReverseEdge}
        onUpdateEdge={handleUpdateEdge}
        onSplitEdge={handleSplitEdge}
        onDeleteEdge={handleDeleteEdge}
        onDeleteGroup={handleDeleteGroup}
        onAddNodeAt={addNodeAt}
        onCenter={(nodeId) => setCenterRequest({ nodeId, nonce: Date.now() })}
        onAutoLayout={handleAutoLayout}
        onTogglePlay={handleTogglePlay}
        onResetAllRoutes={handleResetAllRoutes}
        onClearCanvas={handleClearCanvas}
      />

      {/* Interactive Sheets */}
      <ArchitectSheet
        open={isArchitectOpen}
        onOpenChange={setIsArchitectOpen}
        prompt={prompt}
        onPromptChange={setPrompt}
        detailLevel={detailLevel}
        onDetailLevelChange={setDetailLevel}
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
        error={error}
        summary={summary}
        flow={flow}
        hasNodes={nodes.length > 0}
        onReplaySim={handleReplaySim}
      />

      <InspectorPanel
        open={isInspectorOpen}
        onOpenChange={setIsInspectorOpen}
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        selectedGroup={selectedGroup}
        nodes={nodes}
        edges={edges}
        groups={groups}
        nodeById={nodeById}
        simulation={simulation}
        trafficRps={trafficRps}
        onSelect={handleSelect}
        onUpdateNode={handleUpdateNode}
        onDuplicateNode={handleDuplicateNode}
        onDeleteNode={handleDeleteNode}
        onUpdateEdge={handleUpdateEdge}
        onReverseEdge={handleReverseEdge}
        onSplitEdge={handleSplitEdge}
        onCreateEdge={handleCreateEdge}
        onDeleteEdge={handleDeleteEdge}
        onCreateGroup={handleCreateGroupFromSelection}
        onUpdateGroup={handleUpdateGroup}
        onDeleteGroup={handleDeleteGroup}
        onAutoLayout={handleAutoLayout}
        onCenterNode={(nodeId) =>
          setCenterRequest({ nodeId, nonce: Date.now() })
        }
        onQuickFixBottleneck={handleQuickFixBottleneck}
        onOpenGuide={(type, nodeId) => setGuideTarget({ type, nodeId })}
        onResetAllRoutes={handleResetAllRoutes}
        onClearCanvas={handleClearCanvas}
      />

      <ComponentGuideDialog
        target={guideTarget}
        onClose={() => setGuideTarget(null)}
        onSelectType={(type) => setGuideTarget({ type })}
        nodeById={nodeById}
        simulation={simulation}
        onAddNode={handleTapPalette}
        onFocusNode={(nodeId) => {
          setSelection({ kind: "node", id: nodeId });
          setCenterRequest({ nodeId, nonce: Date.now() });
        }}
      />

      <ExportSettingsSheet
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        mermaidOutput={mermaidOutput}
        jsonOutput={jsonOutput}
        onImportJson={handleImportJson}
      />
    </>
  );
}

export function SystemDesign() {
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen
        style={
          {
            "--sidebar-width": "19rem",
            "--sidebar-width-icon": "3.5rem",
          } as React.CSSProperties
        }
        className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground"
      >
        <AppWorkspace />
      </SidebarProvider>
    </TooltipProvider>
  );
}

export default SystemDesign;
