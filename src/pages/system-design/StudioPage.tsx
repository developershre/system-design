import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArchitectSheet } from "@/features/system-design/architect/components/ArchitectSheet";
import { ArchitectureCanvas } from "@/features/system-design/canvas/components/ArchitectureCanvas";
import {
  CanvasContextMenu,
  type ContextMenuState,
} from "@/features/system-design/canvas/components/CanvasContextMenu";
import { CanvasIsometric } from "@/features/system-design/canvas/components/CanvasIsometric";
import {
  ComponentGuideDialog,
  type GuideTarget,
} from "@/features/system-design/catalog/components/ComponentGuideDialog";
import { EditorTabsBar } from "@/features/system-design/files/components/EditorTabsBar";
import { StudioSideDock } from "@/features/system-design/layout/components/StudioSideDock";
import { SimulationTracePanel } from "@/features/system-design/layout/components/SimulationTracePanel";
import {
  WorkspaceSidebar,
  type SidebarTabId,
} from "@/features/system-design/layout/components/WorkspaceSidebar";
import { ExportSettingsSheet } from "@/features/system-design/settings/components/ExportSettingsSheet";
import { InspectorPanel } from "@/features/system-design/inspector/components/InspectorPanel";
import { createNodeId } from "@/features/system-design/architect/lib/generator";
import { isNodeCenterInsideBounds } from "@/features/system-design/canvas/lib/layout";
import { MODULE_MAP } from "@/features/system-design/catalog/lib/modules";
import {
  useWorkspace,
  type Selection,
} from "@/features/system-design/workspace/WorkspaceContext";
import type {
  DesignEdge,
  DesignGroup,
  DesignNode,
  GroupBounds,
  ModuleType,
} from "@/features/system-design/types";

const Canvas3D = lazy(() =>
  import("@/features/system-design/canvas/components/Canvas3D").then(
    (module) => ({ default: module.Canvas3D }),
  ),
);

/**
 * Interactive 3D Isometric, 3D Orbit, and 2D Architecture Studio route component.
 */
export function StudioPage() {
  const { studioResetNonce } = useWorkspace();
  return <StudioWorkspace key={studioResetNonce} />;
}

function StudioWorkspace() {
  const navigate = useNavigate();
  const {
    allFiles,
    folders,
    activeFileId,
    activeFile,
    openEditorFiles,
    prompt,
    setPrompt,
    detailLevel,
    setDetailLevel,
    nodes,
    setNodes,
    edges,
    setEdges,
    groups,
    setGroups,
    summary,
    clientOutput,
    flow,
    trafficRps,
    setTrafficRps,
    viewMode,
    setViewMode,
    sceneStyle,
    setSceneStyle,
    isDark,
    toggleTheme,
    nodeById,
    simulation,
    mermaidOutput,
    jsonOutput,
    isSimActive,
    setIsSimActive,
    isPlaying,
    setIsPlaying,
    activeStepIndex,
    setActiveStepIndex,
    handleTogglePlay,
    handleReplaySim,
    handleStepPrev,
    handleStepNext,
    isGenerating,
    generateError,
    isArchitectOpen,
    setIsArchitectOpen,
    centerRequest,
    setCenterRequest,
    handleGenerate,
    handleSelectFile,
    handleCloseTab,
    handleCreateFile,
    handleRenameFile,
    handleDuplicateFile,
    handleMoveFile,
    handleDeleteFile,
    handleCreateFolder,
    handleRenameFolder,
    handleDeleteFolder,
    handleImportAsNewFile,
    handleImportJson,
    handleClearCanvas,
    syncBoundedGroupsForNodes,
    handleAutoLayout,
    handleResetAllRoutes,
    createGroupBoundsForNodes,
  } = useWorkspace();

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTabId>("components");
  const [isAreaDrawMode, setIsAreaDrawMode] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [tapInsertCount, setTapInsertCount] = useState(0);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [guideTarget, setGuideTarget] = useState<GuideTarget | null>(null);

  const viewportCenterRef = useRef<() => { x: number; y: number }>(() => ({
    x: 420,
    y: 260,
  }));
  const [connectRequest, setConnectRequest] = useState<{
    nodeId: string;
    nonce: number;
  } | null>(null);

  const connectSourceId = connectRequest?.nodeId;
  const selectedNode =
    selection?.kind === "node"
      ? (nodes.find((n) => n.id === selection.id) ?? null)
      : null;
  const selectedEdge =
    selection?.kind === "edge"
      ? (edges.find((e) => e.id === selection.id) ?? null)
      : null;
  const selectedGroup =
    selection?.kind === "group"
      ? (groups.find((g) => g.id === selection.id) ?? null)
      : null;

  const handleSelect = (next: Selection) => {
    setSelection(next);
    if (next !== null) setMultiSelectedIds([]);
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

    const newGroup = createGroupBoundsForNodes(
      `Group ${groups.length + 1}`,
      targetIds,
    );
    setGroups((prev) => [...prev, newGroup]);
    setMultiSelectedIds([]);
    setSelection({ kind: "group", id: newGroup.id });
    setIsInspectorOpen(true);
  };

  const handleCreateGroupFromArea = (bounds: GroupBounds) => {
    const enclosedIds = nodes
      .filter((n) => isNodeCenterInsideBounds(n, bounds))
      .map((n) => n.id);
    const newGroup = createGroupBoundsForNodes(
      `Zone ${groups.length + 1}`,
      enclosedIds,
      bounds,
    );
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
    if (group.bounds) {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId && g.bounds
            ? {
                ...g,
                bounds: {
                  ...g.bounds,
                  x: g.bounds.x + dx,
                  y: g.bounds.y + dy,
                },
              }
            : g,
        ),
      );
    }
  };

  const handleDeleteGroup = (id: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
    setSelection(null);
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
    const nextNodes = [...nodes, newNode];
    setNodes(nextNodes);
    syncBoundedGroupsForNodes(nextNodes);
    if (!isSimActive) setIsSimActive(true);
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
    const nextNodes = nodes.map((n) => (n.id === id ? { ...n, x, y } : n));
    setNodes(nextNodes);
    syncBoundedGroupsForNodes(nextNodes);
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
        .filter((g) => g.nodeIds.length > 0 || Boolean(g.bounds)),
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
        .filter((g) => g.nodeIds.length > 0 || Boolean(g.bounds)),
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
    setIsSimActive(true);
    setIsPlaying(true);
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
      bidirectional: targetEdge.bidirectional,
    };
    const edge2: DesignEdge = {
      id: `edge_${newId}_${targetEdge.to}_${(Date.now() + 1).toString(36)}`,
      from: newId,
      to: targetEdge.to,
      label: targetEdge.label || "REST",
      bidirectional: targetEdge.bidirectional,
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
        if (isAreaDrawMode) setIsAreaDrawMode(false);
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

      if (e.key === " ") {
        if (simulation.steps.length > 0) {
          e.preventDefault();
          handleTogglePlay();
        }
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
        if (isPanelOpen && sidebarTab === "components") {
          setIsPanelOpen(false);
        } else {
          setSidebarTab("components");
          setIsPanelOpen(true);
        }
        return;
      }

      if (key === "f" && !mod) {
        e.preventDefault();
        if (isPanelOpen && sidebarTab === "files") {
          setIsPanelOpen(false);
        } else {
          setSidebarTab("files");
          setIsPanelOpen(true);
        }
        return;
      }

      if (key === "g" && !mod) {
        e.preventDefault();
        setIsAreaDrawMode((v) => !v);
      }
    };
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => shortcutHandlerRef.current(e);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleTogglePanelTab = (tab: SidebarTabId) => {
    if (isPanelOpen && sidebarTab === tab) {
      setIsPanelOpen(false);
    } else {
      setSidebarTab(tab);
      setIsPanelOpen(true);
    }
  };

  const handleOpenGuideFromMenu = () => {
    if (selection?.kind === "node") {
      const selected = nodeById.get(selection.id);
      if (selected) {
        setGuideTarget({ type: selected.type, nodeId: selected.id });
        return;
      }
    }
    setGuideTarget({ type: "service" });
  };

  void connectSourceId;

  return (
    <>
      {/* Full-viewport IDE Workspace without bulky top header */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <StudioSideDock
          activeFileName={activeFile?.name ?? "Architecture"}
          nodeCount={nodes.length}
          edgeCount={edges.length}
          fileCount={allFiles.length}
          isPanelOpen={isPanelOpen}
          sidebarTab={sidebarTab}
          onTogglePanelTab={handleTogglePanelTab}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          isArchitectOpen={isArchitectOpen}
          onToggleArchitect={() => setIsArchitectOpen((v) => !v)}
          isInspectorOpen={isInspectorOpen}
          onToggleInspector={() => setIsInspectorOpen((v) => !v)}
          hasSelection={selection !== null}
          isAreaDrawMode={isAreaDrawMode}
          onToggleAreaDrawMode={() => setIsAreaDrawMode((v) => !v)}
          isPlaying={isPlaying}
          hasSimulation={simulation.steps.length > 0}
          onTogglePlay={handleTogglePlay}
          onReplaySim={handleReplaySim}
          onAutoLayout={handleAutoLayout}
          onCenterView={() =>
            setCenterRequest({
              nodeId: selection?.kind === "node" ? selection.id : null,
              nonce: Date.now(),
            })
          }
          onResetAllRoutes={handleResetAllRoutes}
          onClearCanvas={handleClearCanvas}
          onNewFile={() => handleCreateFile()}
          onOpenGuide={handleOpenGuideFromMenu}
          onOpenExport={() => setIsExportOpen(true)}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onNavigate={(to) => void navigate({ to })}
        />

        <WorkspaceSidebar
          open={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
          activeTab={sidebarTab}
          onChangeTab={setSidebarTab}
          onAddModule={handleTapPalette}
          onOpenGuide={(type) => setGuideTarget({ type })}
          viewMode={viewMode}
          visibleNodes={nodes}
          files={allFiles}
          folders={folders}
          activeFileId={activeFileId}
          onSelectFile={handleSelectFile}
          onCreateFile={handleCreateFile}
          onRenameFile={handleRenameFile}
          onDuplicateFile={handleDuplicateFile}
          onMoveFile={handleMoveFile}
          onDeleteFile={handleDeleteFile}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
          onImportAsNewFile={handleImportAsNewFile}
        />

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <EditorTabsBar
            openFiles={openEditorFiles}
            activeFileId={activeFileId}
            onSelectFile={handleSelectFile}
            onCloseTab={handleCloseTab}
            onNewFile={() => handleCreateFile()}
            onRenameFile={handleRenameFile}
          />
          <div className="relative min-h-0 flex-1 overflow-hidden">
          {viewMode === "3d-iso" ? (
            <CanvasIsometric
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              nodes={nodes}
              edges={edges}
              groups={groups}
              selection={selection}
              multiSelectedIds={multiSelectedIds}
              onSelect={handleSelect}
              onOpenInspector={() => setIsInspectorOpen(true)}
              onToggleMultiSelect={handleToggleMultiSelect}
              onClearMultiSelect={() => setMultiSelectedIds([])}
              onCreateGroupFromSelection={handleCreateGroupFromSelection}
              isAreaDrawMode={isAreaDrawMode}
              onToggleAreaDrawMode={(next) =>
                setIsAreaDrawMode((prev) => (typeof next === "boolean" ? next : !prev))
              }
              onCreateGroupFromArea={handleCreateGroupFromArea}
              onUpdateGroup={handleUpdateGroup}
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
            <Suspense
              fallback={
                <div
                  role="status"
                  className="flex min-h-0 flex-1 items-center justify-center text-sm text-muted-foreground"
                >
                  Loading 3D canvas...
                </div>
              }
            >
              <Canvas3D
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                nodes={nodes}
                edges={edges}
                groups={groups}
                selection={selection}
                multiSelectedIds={multiSelectedIds}
                onSelect={handleSelect}
                onOpenInspector={() => setIsInspectorOpen(true)}
                onToggleMultiSelect={handleToggleMultiSelect}
                onClearMultiSelect={() => setMultiSelectedIds([])}
                onCreateGroupFromSelection={handleCreateGroupFromSelection}
                isAreaDrawMode={isAreaDrawMode}
                onToggleAreaDrawMode={(next) =>
                  setIsAreaDrawMode((prev) => (typeof next === "boolean" ? next : !prev))
                }
                onCreateGroupFromArea={handleCreateGroupFromArea}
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
            </Suspense>
          ) : (
            <ArchitectureCanvas
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              nodes={nodes}
              edges={edges}
              groups={groups}
              selection={selection}
              multiSelectedIds={multiSelectedIds}
              onSelect={handleSelect}
              onOpenInspector={() => setIsInspectorOpen(true)}
              onToggleMultiSelect={handleToggleMultiSelect}
              onClearMultiSelect={() => setMultiSelectedIds([])}
              onCreateGroupFromSelection={handleCreateGroupFromSelection}
              isAreaDrawMode={isAreaDrawMode}
              onToggleAreaDrawMode={(next) =>
                setIsAreaDrawMode((prev) => (typeof next === "boolean" ? next : !prev))
              }
              onCreateGroupFromArea={handleCreateGroupFromArea}
              onUpdateGroup={handleUpdateGroup}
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
            <SimulationTracePanel
              simulation={simulation}
              nodes={nodes}
              activeStepIndex={activeStepIndex}
              isPlaying={isPlaying}
              isSimActive={isSimActive}
              onSelectStep={(index) => {
                setIsPlaying(false);
                setIsSimActive(true);
                setActiveStepIndex(index);
              }}
            />
          </div>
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
        onStartAreaDraw={() => setIsAreaDrawMode(true)}
        onCreateAreaAt={(x, y) =>
          handleCreateGroupFromArea({ x, y, width: 320, height: 220 })
        }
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

      <ArchitectSheet
        open={isArchitectOpen}
        onOpenChange={setIsArchitectOpen}
        prompt={prompt}
        onPromptChange={setPrompt}
        detailLevel={detailLevel}
        onDetailLevelChange={setDetailLevel}
        onGenerate={() => void handleGenerate()}
        isGenerating={isGenerating}
        error={generateError}
        summary={summary}
        clientOutput={clientOutput}
        liveClientOutput={simulation.clientDeviceOutput}
        hasClientReturnPath={simulation.hasClientReturnPath}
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
        onSendRequest={handleReplaySim}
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
        activeFileName={activeFile?.name ?? "design-system-architecture"}
        mermaidOutput={mermaidOutput}
        jsonOutput={jsonOutput}
        onImportJson={handleImportJson}
        onImportAsNewFile={handleImportAsNewFile}
      />
    </>
  );
}

export default StudioPage;
