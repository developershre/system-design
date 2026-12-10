import { useMemo, useState } from "react";
import {
  Blocks,
  Cloud,
  Container,
  FolderTree,
  Info,
  Layers,
  PanelLeftClose,
  Search,
  Server,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ModuleSvgIcon } from "@/features/system-design/catalog/components/ModuleSvgIcon";
import {
  MODULE_DEFINITIONS,
  type ModuleCategory,
} from "@/features/system-design/catalog/lib/modules";
import { FileTreePanel } from "@/features/system-design/files/components/FileTreePanel";
import type {
  ArchitectureFile,
  ArchitectureFolder,
  DesignNode,
  ModuleType,
  ViewMode,
} from "@/features/system-design/types";
import { cn } from "cn";

export type SidebarTabId = "files" | "components";

interface WorkspaceSidebarProps {
  open: boolean;
  onClose: () => void;
  activeTab: SidebarTabId;
  onChangeTab: (tab: SidebarTabId) => void;
  onAddModule: (type: ModuleType) => void;
  onOpenGuide: (type: ModuleType) => void;
  viewMode: ViewMode;
  visibleNodes: DesignNode[];
  files: ArchitectureFile[];
  folders: ArchitectureFolder[];
  activeFileId: string;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (opts?: {
    name?: string;
    folderId?: string | null;
    starterId?: string;
  }) => void;
  onRenameFile: (fileId: string, name: string) => void;
  onDuplicateFile: (fileId: string) => void;
  onMoveFile: (fileId: string, folderId: string | null) => void;
  onDeleteFile: (fileId: string) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onImportAsNewFile: (rawJson: string, fileNameHint?: string) => string | null;
}

type CategoryId = "all" | ModuleCategory;

const CATEGORIES: Array<{ id: CategoryId; label: string; icon: LucideIcon }> = [
  { id: "all", label: "All", icon: Layers },
  { id: "core", label: "Core", icon: Server },
  { id: "aws", label: "AWS", icon: Cloud },
  { id: "devops", label: "DevOps", icon: Container },
  { id: "automation", label: "Auto", icon: Workflow },
];

/**
 * Collapsible side drawer hosting the File Explorer and Components Catalog
 * right beside the slim StudioSideDock.
 */
export function WorkspaceSidebar({
  open,
  onClose,
  activeTab,
  onChangeTab,
  onAddModule,
  onOpenGuide,
  viewMode,
  visibleNodes,
  files,
  folders,
  activeFileId,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDuplicateFile,
  onMoveFile,
  onDeleteFile,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onImportAsNewFile,
}: WorkspaceSidebarProps) {
  const { isMobile } = useSidebar();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId>("all");
  const is3D = viewMode !== "2d";

  const typeCounts = useMemo(() => {
    const counts: Partial<Record<ModuleType, number>> = {};
    for (const node of visibleNodes) {
      counts[node.type] = (counts[node.type] ?? 0) + 1;
    }
    return counts;
  }, [visibleNodes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODULE_DEFINITIONS.filter((m) => {
      if (category !== "all" && m.category !== category) return false;
      if (!q) return true;
      return (
        m.label.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.simpleAnalogy.toLowerCase().includes(q) ||
        m.purpose.toLowerCase().includes(q) ||
        m.examples.toLowerCase().includes(q) ||
        m.type.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const panelBody = (
    <>
      <SidebarHeader className="gap-2 border-b border-sidebar-border p-2.5">
        <div className="flex items-center justify-between gap-2">
          <Tabs
            value={activeTab}
            onValueChange={(next) => onChangeTab(next as SidebarTabId)}
            className="flex-1"
          >
            <TabsList className="grid h-8 w-full grid-cols-2 p-0.5">
              <TabsTrigger value="files" className="gap-1.5 text-xs">
                <FolderTree className="size-3.5" aria-hidden="true" />
                <span>Explorer</span>
                <Badge
                  variant="secondary"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  {files.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="components" className="gap-1.5 text-xs">
                <Blocks className="size-3.5" aria-hidden="true" />
                <span>{is3D ? "3D Modules" : "Modules"}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={onClose}
            aria-label="Collapse side panel"
            title="Collapse panel"
            className="size-7 shrink-0 rounded-md"
          >
            <PanelLeftClose className="size-3.5" aria-hidden="true" />
          </Button>
        </div>

        {activeTab === "components" && (
          <>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <SidebarInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search components..."
                className="pl-8 text-xs"
              />
            </div>

            <Tabs
              value={category}
              onValueChange={(next) => setCategory(next as CategoryId)}
            >
              <TabsList className="grid h-8 w-full grid-cols-5 p-0.5">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <TabsTrigger
                      key={cat.id}
                      value={cat.id}
                      className="gap-1 px-1 py-0.5 text-[10px]"
                      title={cat.label}
                    >
                      <Icon className="size-3" aria-hidden="true" />
                      <span className="truncate">{cat.label}</span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </>
        )}
      </SidebarHeader>

      <SidebarContent>
        {activeTab === "files" ? (
          <FileTreePanel
            files={files}
            folders={folders}
            activeFileId={activeFileId}
            onSelectFile={onSelectFile}
            onCreateFile={onCreateFile}
            onRenameFile={onRenameFile}
            onDuplicateFile={onDuplicateFile}
            onMoveFile={onMoveFile}
            onDeleteFile={onDeleteFile}
            onCreateFolder={onCreateFolder}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
            onImportAsNewFile={onImportAsNewFile}
          />
        ) : (
          <SidebarGroup className="p-2">
            <SidebarGroupLabel className="justify-between px-1.5 text-[10px] uppercase">
              <span>Catalog</span>
              <span>{filtered.length}</span>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {filtered.map((def) => {
                  const count = typeCounts[def.type] ?? 0;
                  return (
                    <SidebarMenuItem key={def.type} className="group/menu-item">
                      <SidebarMenuButton
                        size="lg"
                        draggable
                        tooltip={`${def.label} — ${def.role}`}
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            "application/x-design-module",
                            def.type,
                          );
                          e.dataTransfer.effectAllowed = "copy";
                        }}
                        onClick={() => onAddModule(def.type)}
                        className="h-auto cursor-grab rounded-xl border border-transparent px-2 py-1.5 hover:border-border/80 hover:bg-sidebar-accent active:cursor-grabbing"
                      >
                        <span
                          className={cn(
                            "flex size-8.5 shrink-0 items-center justify-center rounded-md border border-border/40",
                            def.badgeClass,
                          )}
                        >
                          <ModuleSvgIcon type={def.type} className="size-4.5" />
                        </span>
                        <div className="grid min-w-0 flex-1 text-left leading-tight">
                          <div className="flex items-center justify-between gap-1 pr-4">
                            <span className="truncate text-xs font-medium text-sidebar-foreground">
                              {def.label}
                            </span>
                            {count > 0 && (
                              <Badge
                                variant="secondary"
                                className="h-4 px-1.5 py-0 font-mono text-[9.5px]"
                              >
                                ×{count}
                              </Badge>
                            )}
                          </div>
                          <span className="truncate text-[10px] text-muted-foreground">
                            {def.role}
                          </span>
                        </div>
                      </SidebarMenuButton>

                      <SidebarMenuAction
                        showOnHover
                        title={`Learn about ${def.label}`}
                        aria-label={`Open full guide for ${def.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenGuide(def.type);
                        }}
                        className="top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-primary"
                      >
                        <Info className="size-3.5" aria-hidden="true" />
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>

              {filtered.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No components match &ldquo;{query}&rdquo;
                </p>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </>
  );

  if (isMobile) {
    return (
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      >
        <SheetContent
          side="left"
          className="w-72 bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Studio Side Panel</SheetTitle>
            <SheetDescription>
              Browse architecture files and system components.
            </SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{panelBody}</div>
        </SheetContent>
      </Sheet>
    );
  }

  if (!open) return null;

  return (
    <aside
      aria-label="Studio workspace panel"
      className="flex h-full w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      {panelBody}
    </aside>
  );
}
