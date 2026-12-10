import { useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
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
  X,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { STARTER_PROMPTS } from '@/features/system-design/architect/lib/generator'
import { formatRelativeTime, slugifyFilename } from '@/features/system-design/files/lib/fileStore'
import { cn } from 'cn'
import type { ArchitectureFile, ArchitectureFolder } from '@/features/system-design/types'

interface FileExplorerSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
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

function FileRow({
  file,
  isActive,
  canDelete,
  folders,
  onSelect,
  onRename,
  onDuplicate,
  onMove,
  onDelete,
}: {
  file: ArchitectureFile
  isActive: boolean
  canDelete: boolean
  folders: ArchitectureFolder[]
  onSelect: () => void
  onRename: (nextName: string) => void
  onDuplicate: () => void
  onMove: (folderId: string | null) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState(file.name)

  const commitRename = () => {
    const trimmed = draftName.trim()
    if (trimmed && trimmed !== file.name) {
      onRename(trimmed.slice(0, 80))
    } else {
      setDraftName(file.name)
    }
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
    <Card
      size="sm"
      onClick={() => {
        if (!editing) onSelect()
      }}
      className={cn(
        'cursor-pointer gap-2 border p-3 shadow-none transition-colors',
        isActive
          ? 'border-primary/70 bg-primary/5 ring-1 ring-primary/25'
          : 'border-border/75 bg-background hover:border-border hover:bg-muted/35',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-md',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            <FileCode2 className="size-3.5" />
          </span>

          {editing ? (
            <div
              className="flex flex-1 items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename()
                  if (e.key === 'Escape') {
                    setDraftName(file.name)
                    setEditing(false)
                  }
                }}
                onBlur={commitRename}
                className="h-6 text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={commitRename}
                aria-label="Save file name"
              >
                <Check className="size-3" />
              </Button>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-semibold text-foreground">
                  {file.name}
                </span>
                {isActive && (
                  <Badge variant="secondary" className="h-4 px-1.5 text-[9px]">
                    Active
                  </Badge>
                )}
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                {file.nodes.length} modules · {file.edges.length} links · {formatRelativeTime(file.updatedAt)}
              </div>
            </div>
          )}
        </div>

        {!editing && (
          <div
            className="flex shrink-0 items-center gap-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Rename file"
              aria-label={`Rename ${file.name}`}
              onClick={() => {
                setDraftName(file.name)
                setEditing(true)
              }}
            >
              <Pencil className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Duplicate architecture"
              aria-label={`Duplicate ${file.name}`}
              onClick={onDuplicate}
            >
              <CopyPlus className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              title="Download JSON"
              aria-label={`Download ${file.name}`}
              onClick={handleDownload}
            >
              <Download className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!canDelete}
              title={canDelete ? 'Delete file' : 'At least one architecture file must remain'}
              aria-label={`Delete ${file.name}`}
              className="text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="size-3" />
            </Button>
          </div>
        )}
      </div>

      {folders.length > 0 && !editing && (
        <div
          className="flex items-center justify-between gap-2 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] text-muted-foreground">Folder</span>
          <Select
            value={file.folderId ?? '__root__'}
            onValueChange={(val) => {
              if (!val) return
              onMove(val === '__root__' ? null : val)
            }}
          >
            <SelectTrigger className="h-6 w-40 text-[10px]">
              <SelectValue>
                {(val: string) =>
                  val === '__root__'
                    ? 'Root Workspace'
                    : (folders.find((f) => f.id === val)?.name ?? 'Root Workspace')
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__root__">Root Workspace</SelectItem>
              {folders.map((folder) => (
                <SelectItem key={folder.id} value={folder.id}>
                  {folder.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </Card>
  )
}

/**
 * Multi-file and folder manager drawer allowing users to organize, create,
 * duplicate, rename, import, and switch across multiple system architectures.
 */
export function FileExplorerSheet({
  open,
  onOpenChange,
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
}: FileExplorerSheetProps) {
  const [query, setQuery] = useState('')
  const [creatingFolder, setCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null)
  const [draftFolderName, setDraftFolderName] = useState('')
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({})
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    for (const folder of folders) {
      map.set(folder.id, [])
    }
    for (const file of filteredFiles) {
      if (file.folderId && map.has(file.folderId)) {
        map.get(file.folderId)!.push(file)
      }
    }
    return map
  }, [filteredFiles, folders])

  const handleCreateFolderSubmit = () => {
    const trimmed = newFolderName.trim()
    if (trimmed) {
      onCreateFolder(trimmed)
    }
    setNewFolderName('')
    setCreatingFolder(false)
  }

  const handleUploadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 512 * 1024) {
      setImportError('File exceeds 512 KB JSON limit.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const baseName = file.name.replace(/\.json$/i, '')
        const err = onImportAsNewFile(reader.result, baseName)
        setImportError(err)
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-90 flex-col p-0 sm:max-w-md">
        <SheetHeader className="shrink-0 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 pr-6">
            <SheetTitle className="flex items-center gap-2 text-sm font-semibold">
              <FolderOpen className="size-4 text-primary" />
              Architecture Files
            </SheetTitle>
            <Badge variant="secondary" className="font-mono text-[10px]">
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </Badge>
          </div>
          <SheetDescription className="text-xs">
            Create folders and manage multiple system designs. All edits auto-save per file.
          </SheetDescription>
        </SheetHeader>

        <div className="shrink-0 space-y-2.5 border-b border-border/80 bg-muted/20 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search architectures..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              className="gap-1 text-xs"
              onClick={() => onCreateFile({ name: `Architecture ${files.length + 1}` })}
            >
              <FilePlus2 className="size-3.5" />
              New File
            </Button>

            <Button
              type="button"
              size="xs"
              variant="outline"
              className="gap-1 text-xs"
              onClick={() => setCreatingFolder((v) => !v)}
            >
              <FolderPlus className="size-3.5" />
              New Folder
            </Button>

            <Button
              type="button"
              size="xs"
              variant="outline"
              className="gap-1 text-xs"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="size-3.5" />
              Import JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleUploadJson}
            />
          </div>

          {creatingFolder && (
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-background p-1.5">
              <Input
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFolderSubmit()
                  if (e.key === 'Escape') {
                    setCreatingFolder(false)
                    setNewFolderName('')
                  }
                }}
                placeholder="Folder name (e.g. Production, Microservices)"
                className="h-7 text-xs"
              />
              <Button type="button" size="xs" onClick={handleCreateFolderSubmit}>
                Add
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setCreatingFolder(false)
                  setNewFolderName('')
                }}
                aria-label="Cancel folder creation"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}

          {importError && (
            <Alert variant="destructive" className="py-2">
              <AlertDescription className="text-xs">{importError}</AlertDescription>
            </Alert>
          )}
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 p-3">
            {/* Folders */}
            {folders.map((folder) => {
              const folderFiles = filesByFolder.get(folder.id) ?? []
              const isCollapsed = Boolean(collapsedFolders[folder.id])
              const isEditingThis = editingFolderId === folder.id

              return (
                <div key={folder.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5 rounded-md bg-muted/45 px-2 py-1">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={isCollapsed ? 'Expand folder' : 'Collapse folder'}
                        onClick={() =>
                          setCollapsedFolders((prev) => ({
                            ...prev,
                            [folder.id]: !prev[folder.id],
                          }))
                        }
                      >
                        {isCollapsed ? (
                          <ChevronRight className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </Button>
                      <Folder className="size-3.5 shrink-0 text-amber-500" />
                      {isEditingThis ? (
                        <Input
                          autoFocus
                          value={draftFolderName}
                          onChange={(e) => setDraftFolderName(e.target.value)}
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
                          className="h-6 text-xs"
                        />
                      ) : (
                        <span className="truncate text-xs font-semibold text-foreground">
                          {folder.name}
                        </span>
                      )}
                      <Badge variant="outline" className="h-4 px-1 font-mono text-[9px]">
                        {folderFiles.length}
                      </Badge>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title="Create architecture inside this folder"
                        onClick={() =>
                          onCreateFile({
                            name: `${folder.name} Design ${folderFiles.length + 1}`,
                            folderId: folder.id,
                          })
                        }
                      >
                        <FilePlus2 className="size-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title="Rename folder"
                        onClick={() => {
                          setDraftFolderName(folder.name)
                          setEditingFolderId(folder.id)
                        }}
                      >
                        <Pencil className="size-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title="Delete folder (files move to Root)"
                        className="text-destructive hover:text-destructive"
                        onClick={() => onDeleteFolder(folder.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="space-y-1.5 pl-3">
                      {folderFiles.length > 0 ? (
                        folderFiles.map((file) => (
                          <FileRow
                            key={file.id}
                            file={file}
                            isActive={file.id === activeFileId}
                            canDelete={files.length > 1}
                            folders={folders}
                            onSelect={() => {
                              onSelectFile(file.id)
                              onOpenChange(false)
                            }}
                            onRename={(name) => onRenameFile(file.id, name)}
                            onDuplicate={() => onDuplicateFile(file.id)}
                            onMove={(targetFolderId) => onMoveFile(file.id, targetFolderId)}
                            onDelete={() => onDeleteFile(file.id)}
                          />
                        ))
                      ) : (
                        <div className="rounded-md border border-dashed border-border/70 px-2.5 py-2 text-[11px] text-muted-foreground">
                          Empty folder — click + above to create a file here.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Root Files */}
            <div className="space-y-1.5">
              {folders.length > 0 && (
                <div className="px-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Workspace Root ({rootFiles.length})
                </div>
              )}
              {rootFiles.map((file) => (
                <FileRow
                  key={file.id}
                  file={file}
                  isActive={file.id === activeFileId}
                  canDelete={files.length > 1}
                  folders={folders}
                  onSelect={() => {
                    onSelectFile(file.id)
                    onOpenChange(false)
                  }}
                  onRename={(name) => onRenameFile(file.id, name)}
                  onDuplicate={() => onDuplicateFile(file.id)}
                  onMove={(targetFolderId) => onMoveFile(file.id, targetFolderId)}
                  onDelete={() => onDeleteFile(file.id)}
                />
              ))}

              {filteredFiles.length === 0 && (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No matching architecture files found.
                </div>
              )}
            </div>

            <Separator />

            {/* Starter Blueprint Templates */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="size-3.5 text-primary" />
                Create New From Blueprint
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((starter) => (
                  <Button
                    key={starter.id}
                    type="button"
                    size="xs"
                    variant="outline"
                    className="h-7 gap-1 px-2.5 text-[11px]"
                    onClick={() => {
                      onCreateFile({ name: starter.title, starterId: starter.id })
                      onOpenChange(false)
                    }}
                  >
                    <FilePlus2 className="size-3 text-primary" />
                    {starter.title}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
