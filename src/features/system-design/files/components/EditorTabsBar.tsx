import { useState } from "react";
import { FileCode2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "cn";
import type { ArchitectureFile } from "@/features/system-design/types";

interface EditorTabsBarProps {
  openFiles: ArchitectureFile[];
  activeFileId: string;
  onSelectFile: (fileId: string) => void;
  onCloseTab: (fileId: string) => void;
  onNewFile: () => void;
  onRenameFile: (fileId: string, name: string) => void;
}

/**
 * Top IDE-style open architecture tabs bar allowing rapid switching,
 * inline renaming, tab closing, and creating new architecture files.
 */
export function EditorTabsBar({
  openFiles,
  activeFileId,
  onSelectFile,
  onCloseTab,
  onNewFile,
  onRenameFile,
}: EditorTabsBarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const startEditing = (file: ArchitectureFile) => {
    setEditingId(file.id);
    setDraftName(file.name);
  };

  const commitEdit = (file: ArchitectureFile) => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== file.name) {
      onRenameFile(file.id, trimmed.slice(0, 80));
    }
    setEditingId(null);
  };

  return (
    <div
      role="tablist"
      aria-label="Open architecture files"
      className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-border select-none"
    >
      {openFiles.map((file) => {
        const isActive = file.id === activeFileId;
        const isEditing = editingId === file.id;
        return (
          <div
            key={file.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              if (!isEditing) onSelectFile(file.id);
            }}
            onDoubleClick={() => startEditing(file)}
            onMouseDown={(e) => {
              if (e.button === 1 && openFiles.length > 1) {
                e.preventDefault();
                onCloseTab(file.id);
              }
            }}
            title={`${file.name} (${file.nodes.length} modules) · Double-click to rename`}
            className={cn(
              "group relative flex min-w-32 max-w-52 shrink-0 cursor-pointer items-center gap-1.5 border-r border-border/80 px-2.5 text-xs transition-colors",
              isActive
                ? "border-t-2 border-t-primary bg-background font-medium text-foreground"
                : "border-t-2 border-t-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <FileCode2
              className={cn(
                "size-3.5 shrink-0",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            />

            {isEditing ? (
              <Input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit(file);
                  if (e.key === "Escape") setEditingId(null);
                }}
                onBlur={() => commitEdit(file)}
                className="h-5 min-w-20 px-1 text-xs"
              />
            ) : (
              <span className="truncate">{file.name}</span>
            )}

            <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground/80">
              {file.nodes.length}
            </span>

            {openFiles.length > 1 && !isEditing && (
              <button
                type="button"
                aria-label={`Close ${file.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(file.id);
                }}
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-opacity hover:bg-muted-foreground/20 hover:text-foreground",
                  isActive
                    ? "opacity-80 hover:opacity-100"
                    : "opacity-0 group-hover:opacity-100",
                )}
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        );
      })}

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onNewFile}
        title="New Architecture Tab"
        aria-label="New architecture tab"
        className="my-auto ml-1 h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}
