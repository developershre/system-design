import { useMemo, useState } from "react";
import { Info, PanelLeftOpen, Plus, Search } from "lucide-react";
import { ComponentPreview3D } from "@/components/ComponentPreview3D";
import { ModuleInfoCard } from "@/components/ModuleInfoCard";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { MODULE_DEFINITIONS, type ModuleCategory } from "@/lib/modules";
import { cn } from "cn";
import type { DesignNode, ModuleType, ViewMode } from "@/types/design";

interface ComponentPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddModule: (type: ModuleType) => void;
  onOpenGuide: (type: ModuleType) => void;
  viewMode: ViewMode;
  visibleNodes: DesignNode[];
}

type CategoryId = "all" | ModuleCategory;

const CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: "all", label: "All" },
  { id: "core", label: "Core" },
  { id: "aws", label: "AWS" },
  { id: "devops", label: "DevOps" },
  { id: "automation", label: "Auto & AI" },
];

export function ComponentPalette({
  open,
  onOpenChange,
  onAddModule,
  onOpenGuide,
  viewMode,
  visibleNodes,
}: ComponentPaletteProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId>("all");
  const [hoveredDock, setHoveredDock] = useState<{
    type: ModuleType;
    top: number;
  } | null>(null);
  const [hoveredSheetType, setHoveredSheetType] = useState<ModuleType | null>(null);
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

  const activeSheetType = hoveredSheetType ?? filtered[0]?.type ?? null;

  return (
    <>
      {/* Compact Floating Quick-Drag Dock on left edge of canvas */}
      <div
        aria-label="Quick component dock"
        onMouseLeave={() => setHoveredDock(null)}
        className="pointer-events-auto absolute top-18 left-3 z-20 hidden max-h-[min(100rem,calc(100%-9.5rem))] flex-col items-center gap-1 rounded-2xl border border-border/80 bg-card/85 p-1.5 shadow-sm backdrop-blur-md sm:flex"
      >
        <button
          type="button"
          onClick={() => {
            setHoveredDock(null);
            onOpenChange(true);
          }}
          title="Expand Components Sheet"
          className="flex size-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <PanelLeftOpen className="size-4" />
        </button>
        <div className="my-0.5 h-px w-5 shrink-0 bg-border" />
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MODULE_DEFINITIONS.map((def) => (
            <button
              key={def.type}
              type="button"
              draggable
              onDragStart={(e) => {
                setHoveredDock(null);
                e.dataTransfer.setData("application/x-design-module", def.type);
                e.dataTransfer.effectAllowed = "copy";
              }}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredDock({ type: def.type, top: rect.top });
              }}
              onFocus={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredDock({ type: def.type, top: rect.top });
              }}
              onBlur={() => setHoveredDock(null)}
              onClick={() => {
                setHoveredDock(null);
                onAddModule(def.type);
              }}
              aria-label={`${def.label} — ${def.role}`}
              className="flex size-10 shrink-0 cursor-grab items-center justify-center rounded-xl border border-transparent bg-background/60 p-1 transition-all hover:scale-105 hover:border-primary/40 hover:bg-accent active:cursor-grabbing"
            >
              <ComponentPreview3D type={def.type} className="size-8" />
            </button>
          ))}
        </div>
      </div>

      {/* Rich Hover Card for Quick-Drag Dock items */}
      {hoveredDock && !open && (
        <div
          style={{
            top: Math.max(
              58,
              Math.min(
                hoveredDock.top - 12,
                typeof window !== "undefined" ? window.innerHeight - 280 : hoveredDock.top,
              ),
            ),
          }}
          className="pointer-events-none fixed left-17 z-40 hidden w-72 sm:block"
        >
          <ModuleInfoCard
            type={hoveredDock.type}
            hint="Click to add & inspect · Drag onto board"
          />
        </div>
      )}

      {/* Non-modal Interactive 3D Component Catalog Sheet */}
      <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
        <SheetContent
          side="left"
          showOverlay={false}
          className="top-13 h-[calc(100dvh-3.25rem)] w-80 border-r border-border bg-card/95 p-0 backdrop-blur-md sm:max-w-xs"
        >
          <SheetHeader className="border-b border-border px-3.5 py-3">
            <SheetTitle className="text-xs font-semibold tracking-wider uppercase">
              {is3D ? "3D Components" : "Components"}
            </SheetTitle>
            <SheetDescription className="text-[11px]">
              Hover any component to read its use case; drag onto the board or click to add.
            </SheetDescription>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search components..."
                className="h-8 pl-8 text-xs"
              />
            </div>

            {/* Category filter tabs */}
            <div className="mt-2 flex gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "flex-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium transition-colors",
                    category === cat.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </SheetHeader>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {filtered.map((def) => {
              const count = typeCounts[def.type] ?? 0;
              return (
                <div
                  key={def.type}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      "application/x-design-module",
                      def.type,
                    );
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onMouseEnter={() => setHoveredSheetType(def.type)}
                  onFocus={() => setHoveredSheetType(def.type)}
                  className="group flex w-full cursor-grab items-center gap-1.5 rounded-xl border border-border bg-background/80 p-1.5 transition-all hover:border-primary/40 hover:bg-accent/60 active:cursor-grabbing"
                >
                  <button
                    type="button"
                    onClick={() => onAddModule(def.type)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-1 py-0.5 text-left"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/70 p-1">
                      <ComponentPreview3D type={def.type} className="size-8" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-medium text-foreground">
                          {def.label}
                        </span>
                        <div className="flex items-center gap-1">
                          {count > 0 && (
                            <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-primary">
                              ×{count}
                            </span>
                          )}
                          <Plus className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                      </div>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {def.role}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    title={`Learn about ${def.label}`}
                    aria-label={`Open full guide for ${def.label}`}
                    onClick={() => onOpenGuide(def.type)}
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    <Info className="size-3.5" />
                  </button>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No components match &ldquo;{query}&rdquo;
              </p>
            )}
          </div>

          {activeSheetType && (
            <div className="border-t border-border bg-muted/30 p-2.5">
              <ModuleInfoCard
                type={activeSheetType}
                onOpenGuide={() => onOpenGuide(activeSheetType)}
                className="border-border/70 bg-background/90 p-2.5 shadow-none"
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
