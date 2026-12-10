import { useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  CopyPlus,
  Download,
  FileCode2,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { SidebarInput } from '@/components/ui/sidebar'
import { STARTER_PROMPTS } from '@/features/system-design/architect/lib/generator'
import { slugifyFilename } from '@/features/system-design/files/lib/fileStore'
import { cn } from 'cn'
import type { ArchitectureFile, ArchitectureFolder } from '@/features/system-design/types'

interface FileTreePanelProps {
  files: ArchitectureFile[]
  folders: ArchitectureFolder[]
  activeFileId: string
  onSelectFile: (fileId: string) => void
  onCreateFile: (opts?: { name?: string; folderId?: string | null; starterId?: string }) => void
  onRenameFile: (fileId: string, name: string) => void
  onDuplicateFile: (fileId: string) => void
  onMoveFile: (fileId: string, folderId: string | null) => void
  onDeleteFile: (fileId: string) => void
  onCreateFolder: (name: string) => void
  onRenameFolder: (folderId: string, name: string) => void
  onDeleteFolder: (folderId: string) => void
  onImportAsNewFile: (rawJson: string, fileNameHint?: string) => string | null
}

function TreeFileItem({
  file,
  isActive,
  canDelete,
  onSelect,
  onRename,
  onDuplicate,
  onDelete,
}: {
  file: ArchitectureFile
  isActive: boolean
  canDelete: boolean
  onSelect: () => void
  onRename: (nextName: string) => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(file.name)

  const commit = () => {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== file.name) onRename(trimmed.slice(0, 80))
    setEditing(false)
  }

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    const payload = JSON.stringify(
      {
        name: file.name,
        summary: file.summary,
        flow: file.flow,
        detailLevel: file.detailLevel,
        nodes: file.nodes,
        edges: file.edges,
        groups: file.groups,
      },
      null,
      2,
    )
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slugifyFilename(file.name)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      draggable={!editing}
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-arch-file-id', file.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onClick={() => {
        if (!editing) onSelect()
      }}
      onDoubleClick={() => {
        setDraft(file.name)
        setEditing(true)
      }}
      title={`${file.name} · Drag into a folder or double-click to rename`}
      className={cn(
        'group/file flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-l-2 px-1.5 text-xs transition-colors',
        isActive
          ? 'border-l-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground'
          : 'border-l-transparent text-sidebar-foreground/85 hover:bg-sidebar-accent/55',
      )}
    >
      <FileCode2
        className={cn(
          'size-3.5 shrink-0',
          isActive ? 'text-primary' : 'text-muted-foreground',
        )}
      />

      {editing ? (
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setEditing(false)
          }}
          onBlur={commit}
          className="h-5 flex-1 px-1 text-xs"
        />
      ) : (
        <span className="min-w-0 flex-1 truncate">{file.name}</span>
      )}

      {!editing && (
        <>
          <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground group-hover/file:hidden">
            {file.nodes.length}
          </span>
          <div
            className="hidden shrink-0 items-center gap-0.5 group-hover/file:flex"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              title="Rename"
              onClick={() => {
                setDraft(file.name)
                setEditing(true)
              }}
              className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <Pencil className="size-3" />
            </button>
            <button
              type="button"
              title="Duplicate"
              onClick={onDuplicate}
              className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <CopyPlus className="size-3" />
            </button>
            <button
              type="button"
              title="Download JSON"
              onClick={handleDownload}
              className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <Download className="size-3" />
            </button>
            {canDelete && (
              <button
                type="button"
                title="Delete file"
                onClick={onDelete}
                className="rounded p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              >
                <Trash2 className="size-3" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/**
 * VS Code-style tree explorer for browsing, creating, dragging into folders,
 * renaming inline, duplicating, and managing multiple system architectures.
 */
export function FileTreePanel({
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
}: FileTreePanelProps) {
  const [query, setQuery] = useState('')
  const [inlineMode, setInlineMode] = useState<'file' | 'folder' | null>(null)
  const [inlineDraft, setInlineDraft] = useState('')
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({})
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null)
  const [draftFolderName, setDraftFolderName] = useState('')
  const [dragOverFolderId, setDragOverFolderId] = useState<string | '__root__' | null>(null)
  const [showBlueprints, setShowBlueprints] = useState(true)
  const [importError, setImportError] = useState<string | null>(null)
  const uploadRef = useRef<HTMLInputElement>(null)

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return files
    return files.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.prompt.toLowerCase().includes(q),
    )
  }, [files, query])

  const rootFiles = useMemo(
    () => filteredFiles.filter((f) => !f.folderId),
    [filteredFiles],
  )

  const filesByFolder = useMemo(() => {
    const map = new Map<string, ArchitectureFile[]>()
    for (const folder of folders) map.set(folder.id, [])
    for (const file of filteredFiles) {
      if (file.folderId && map.has(file.folderId)) {
        map.get(file.folderId)!.push(file)
      }
    }
    return map
  }, [filteredFiles, folders])

  const commitInlineCreate = () => {
    const trimmed = inlineDraft.trim()
    if (trimmed) {
      if (inlineMode === 'file') {
        onCreateFile({ name: trimmed })
      } else if (inlineMode === 'folder') {
        onCreateFolder(trimmed)
      }
    }
    setInlineMode(null)
    setInlineDraft('')
  }

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 512 * 1024) {
      setImportError('Max 512 KB JSON supported.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const err = onImportAsNewFile(reader.result, file.name.replace(/\.json$/i, ''))
        setImportError(err)
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <SidebarInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search files..."
          className="h-7 pl-8 text-xs"
        />
      </div>

      {/* VS Code Explorer Section Bar */}
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-arch-file-id')) {
            e.preventDefault()
            setDragOverFolderId('__root__')
          }
        }}
        onDragLeave={() =>
          setDragOverFolderId((prev) => (prev === '__root__' ? null : prev))
        }
        onDrop={(e) => {
          const fid = e.dataTransfer.getData('application/x-arch-file-id')
          setDragOverFolderId(null)
          if (fid) onMoveFile(fid, null)
        }}
        className={cn(
          'flex items-center justify-between rounded px-1 py-0.5 transition-colors',
          dragOverFolderId === '__root__' && 'bg-primary/15 ring-1 ring-primary/40',
        )}
      >
        <span className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          Workspace ({files.length})
        </span>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title="New Architecture File"
            aria-label="New architecture file"
            onClick={() => {
              setInlineMode('file')
              setInlineDraft('')
            }}
          >
            <FilePlus2 className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title="New Folder"
            aria-label="New folder"
            onClick={() => {
              setInlineMode('folder')
              setInlineDraft('')
            }}
          >
            <FolderPlus className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title="Import JSON as new file"
            aria-label="Import JSON file"
            onClick={() => uploadRef.current?.click()}
          >
            <Upload className="size-3.5" />
          </Button>
          {folders.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Collapse all folders"
              aria-label="Collapse all folders"
              onClick={() => {
                const next: Record<string, boolean> = {}
                for (const f of folders) next[f.id] = true
                setCollapsedFolders(next)
              }}
            >
              <ChevronsDownUp className="size-3.5" />
            </Button>
          )}
          <input
            ref={uploadRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      {importError && (
        <p className="rounded bg-destructive/10 px-2 py-1 text-[11px] text-destructive">
          {importError}
        </p>
      )}

      {inlineMode && (
        <div className="flex items-center gap-1.5 rounded-md border border-primary/50 bg-background px-1.5 py-1">
          {inlineMode === 'folder' ? (
            <Folder className="size-3.5 shrink-0 text-amber-500" />
          ) : (
            <FileCode2 className="size-3.5 shrink-0 text-primary" />
          )}
          <Input
            autoFocus
            value={inlineDraft}
            onChange={(e) => setInlineDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitInlineCreate()
              if (e.key === 'Escape') {
                setInlineMode(null)
                setInlineDraft('')
              }
            }}
            onBlur={commitInlineCreate}
            placeholder={
              inlineMode === 'folder' ? 'Folder name + Enter' : 'File name + Enter'
            }
            className="h-6 border-0 px-1 text-xs shadow-none focus-visible:ring-0"
          />
        </div>
      )}

      {/* Folder Tree */}
      <div className="space-y-0.5">
        {folders.map((folder) => {
          const children = filesByFolder.get(folder.id) ?? []
          const isCollapsed = Boolean(collapsedFolders[folder.id])
          const isEditing = editingFolderId === folder.id
          const isDropTarget = dragOverFolderId === folder.id

          return (
            <div key={folder.id} className="space-y-0.5">
              <div
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('application/x-arch-file-id')) {
                    e.preventDefault()
                    setDragOverFolderId(folder.id)
                  }
                }}
                onDragLeave={() =>
                  setDragOverFolderId((prev) => (prev === folder.id ? null : prev))
                }
                onDrop={(e) => {
                  const fid = e.dataTransfer.getData('application/x-arch-file-id')
                  setDragOverFolderId(null)
                  if (fid) {
                    onMoveFile(fid, folder.id)
                    setCollapsedFolders((prev) => ({ ...prev, [folder.id]: false }))
                  }
                }}
                onClick={() => {
                  if (!isEditing) {
                    setCollapsedFolders((prev) => ({
                      ...prev,
                      [folder.id]: !prev[folder.id],
                    }))
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  setDraftFolderName(folder.name)
                  setEditingFolderId(folder.id)
                }}
                className={cn(
                  'group/folder flex h-7 cursor-pointer items-center gap-1 rounded-md px-1 text-xs text-sidebar-foreground hover:bg-sidebar-accent/55',
                  isDropTarget && 'bg-primary/15 ring-1 ring-primary/40',
                )}
              >
                {isCollapsed ? (
                  <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                )}
                {isCollapsed ? (
                  <Folder className="size-3.5 shrink-0 text-amber-500" />
                ) : (
                  <FolderOpen className="size-3.5 shrink-0 text-amber-500" />
                )}

                {isEditing ? (
                  <Input
                    autoFocus
                    value={draftFolderName}
                    onChange={(e) => setDraftFolderName(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (draftFolderName.trim()) {
                          onRenameFolder(folder.id, draftFolderName.trim())
                        }
                        setEditingFolderId(null)
                      }
                      if (e.key === 'Escape') setEditingFolderId(null)
                    }}
                    onBlur={() => {
                      if (draftFolderName.trim()) {
                        onRenameFolder(folder.id, draftFolderName.trim())
                      }
                      setEditingFolderId(null)
                    }}
                    className="h-5 flex-1 px-1 text-xs"
                  />
                ) : (
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {folder.name}
                  </span>
                )}

                {!isEditing && (
                  <>
                    <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground group-hover/folder:hidden">
                      {children.length}
                    </span>
                    <div
                      className="hidden shrink-0 items-center gap-0.5 group-hover/folder:flex"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="New file in folder"
                        onClick={() => {
                          setCollapsedFolders((prev) => ({ ...prev, [folder.id]: false }))
                          onCreateFile({
                            name: `${folder.name} Design ${children.length + 1}`,
                            folderId: folder.id,
                          })
                        }}
                        className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                      >
                        <FilePlus2 className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="Rename folder"
                        onClick={() => {
                          setDraftFolderName(folder.name)
                          setEditingFolderId(folder.id)
                        }}
                        className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete folder (keeps files at root)"
                        onClick={() => onDeleteFolder(folder.id)}
                        className="rounded p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {!isCollapsed && (
                <div className="ml-3 space-y-0.5 border-l border-border/60 pl-1.5">
                  {children.map((file) => (
                    <TreeFileItem
                      key={file.id}
                      file={file}
                      isActive={file.id === activeFileId}
                      canDelete={files.length > 1}
                      onSelect={() => onSelectFile(file.id)}
                      onRename={(name) => onRenameFile(file.id, name)}
                      onDuplicate={() => onDuplicateFile(file.id)}
                      onDelete={() => onDeleteFile(file.id)}
                    />
                  ))}
                  {children.length === 0 && (
                    <div className="px-2 py-1 text-[10.5px] text-muted-foreground/75 italic">
                      Drop files here or click +
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {/* Root Files */}
        {rootFiles.map((file) => (
          <TreeFileItem
            key={file.id}
            file={file}
            isActive={file.id === activeFileId}
            canDelete={files.length > 1}
            onSelect={() => onSelectFile(file.id)}
            onRename={(name) => onRenameFile(file.id, name)}
            onDuplicate={() => onDuplicateFile(file.id)}
            onDelete={() => onDeleteFile(file.id)}
          />
        ))}
      </div>

      <Separator className="my-1" />

      {/* Starter Blueprints Subtree */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => setShowBlueprints((v) => !v)}
          className="flex w-full items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase hover:text-foreground"
        >
          {showBlueprints ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
          <Sparkles className="size-3 text-primary" />
          <span>Blueprints</span>
        </button>

        {showBlueprints && (
          <div className="ml-2 space-y-0.5 border-l border-border/60 pl-1.5">
            {STARTER_PROMPTS.map((starter) => (
              <button
                key={starter.id}
                type="button"
                onClick={() =>
                  onCreateFile({ name: starter.title, starterId: starter.id })
                }
                className="flex h-6.5 w-full items-center gap-1.5 rounded-md px-1.5 text-left text-[11px] text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground"
              >
                <FilePlus2 className="size-3 shrink-0 text-primary" />
                <span className="truncate">{starter.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
