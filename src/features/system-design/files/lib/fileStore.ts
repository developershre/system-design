import {
  STARTER_PROMPTS,
  hydrateGenerationResponse,
  sanitizeWorkspaceJson,
  sanitizeWorkspaceObject,
  synthesizeLocalArchitecture,
  type SanitizedWorkspace,
} from '@/features/system-design/architect/lib/generator'
import type {
  ArchitectureFile,
  ArchitectureFolder,
  DesignDetailLevel,
  ViewMode,
  WorkspaceFileIndex,
} from '@/features/system-design/types'

export const FILE_SYSTEM_STORAGE = 'design-studio-filesystem-v1'
export const LEGACY_WORKSPACE_STORAGE = 'design-studio-workspace-v3'

const MAX_FILES = 60
const MAX_FOLDERS = 30
const UNSAFE_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function parseJsonSafe(rawText: string): unknown {
  return JSON.parse(rawText, (key, value) => (UNSAFE_JSON_KEYS.has(key) ? undefined : value))
}

export function createFileId(): string {
  return `arch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function createFolderId(): string {
  return `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function slugifyFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'design-system-architecture'
}

export function createArchitectureFile(opts?: {
  name?: string
  folderId?: string | null
  starterId?: string
  detailLevel?: DesignDetailLevel
  viewMode?: ViewMode
  workspace?: Partial<SanitizedWorkspace>
  trafficRps?: number
}): ArchitectureFile {
  const now = Date.now()
  const detailLevel = opts?.detailLevel ?? 'mid'

  if (opts?.starterId) {
    const starter = STARTER_PROMPTS.find((s) => s.id === opts.starterId)
    if (starter) {
      const parsed = hydrateGenerationResponse(
        synthesizeLocalArchitecture(starter.prompt, detailLevel),
        detailLevel,
      )
      return {
        id: createFileId(),
        name: opts.name?.trim() || starter.title,
        folderId: opts.folderId ?? null,
        createdAt: now,
        updatedAt: now,
        prompt: starter.prompt,
        detailLevel,
        nodes: parsed.nodes,
        edges: parsed.edges,
        groups: [],
        summary: parsed.summary,
        flow: parsed.flow,
        ...(parsed.clientOutput ? { clientOutput: parsed.clientOutput } : {}),
        trafficRps: opts.trafficRps ?? 5000,
        viewMode: opts.viewMode,
      }
    }
  }

  return {
    id: createFileId(),
    name: opts?.name?.trim() || 'Untitled Architecture',
    folderId: opts?.folderId ?? null,
    createdAt: now,
    updatedAt: now,
    prompt: opts?.workspace?.prompt ?? '',
    detailLevel: opts?.workspace?.detailLevel ?? detailLevel,
    nodes: opts?.workspace?.nodes ?? [],
    edges: opts?.workspace?.edges ?? [],
    groups: opts?.workspace?.groups ?? [],
    summary: opts?.workspace?.summary ?? '',
    flow: opts?.workspace?.flow ?? [],
    ...(opts?.workspace?.clientOutput ? { clientOutput: opts.workspace.clientOutput } : {}),
    trafficRps: opts?.trafficRps ?? 5000,
    viewMode: opts?.viewMode,
  }
}

export function createArchitectureFolder(name: string): ArchitectureFolder {
  const now = Date.now()
  return {
    id: createFolderId(),
    name: name.trim().slice(0, 64) || 'New Folder',
    createdAt: now,
    updatedAt: now,
  }
}

export function duplicateArchitectureFile(
  source: ArchitectureFile,
  existingFiles: readonly ArchitectureFile[],
): ArchitectureFile {
  const now = Date.now()
  const baseName = source.name.replace(/\s+\(Copy(?:\s+\d+)?\)$/i, '').trim()
  const taken = new Set(existingFiles.map((f) => f.name.toLowerCase()))
  let candidate = `${baseName} (Copy)`
  let counter = 2
  while (taken.has(candidate.toLowerCase())) {
    candidate = `${baseName} (Copy ${counter})`
    counter += 1
  }

  return {
    ...structuredClone(source),
    id: createFileId(),
    name: candidate.slice(0, 80),
    createdAt: now,
    updatedAt: now,
  }
}

function sanitizeStoredFile(
  raw: unknown,
  validFolderIds: Set<string>,
): ArchitectureFile | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const workspace = sanitizeWorkspaceObject(r)
  if (!workspace) return null

  const id =
    typeof r.id === 'string' && r.id.trim()
      ? r.id.trim().slice(0, 80)
      : createFileId()
  const name =
    typeof r.name === 'string' && r.name.trim()
      ? r.name.trim().slice(0, 80)
      : 'Untitled Architecture'
  const folderId =
    typeof r.folderId === 'string' && validFolderIds.has(r.folderId)
      ? r.folderId
      : null
  const now = Date.now()
  const createdAt =
    typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : now
  const updatedAt =
    typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : now
  const trafficRps =
    typeof r.trafficRps === 'number' && Number.isFinite(r.trafficRps)
      ? Math.max(100, Math.min(2000000, Math.round(r.trafficRps)))
      : 5000
  const viewMode =
    r.viewMode === '3d-iso' || r.viewMode === '3d-orbit' || r.viewMode === '2d'
      ? r.viewMode
      : undefined

  return {
    id,
    name,
    folderId,
    createdAt,
    updatedAt,
    ...workspace,
    trafficRps,
    ...(viewMode ? { viewMode } : {}),
  }
}

export function loadFileSystem(): WorkspaceFileIndex {
  try {
    const rawFs = localStorage.getItem(FILE_SYSTEM_STORAGE)
    if (rawFs) {
      const parsed = parseJsonSafe(rawFs) as Record<string, unknown>
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.files)) {
        const folders: ArchitectureFolder[] = []
        const seenFolderIds = new Set<string>()
        if (Array.isArray(parsed.folders)) {
          for (const item of parsed.folders.slice(0, MAX_FOLDERS)) {
            if (!item || typeof item !== 'object') continue
            const f = item as Record<string, unknown>
            const id = typeof f.id === 'string' && f.id.trim() ? f.id.trim().slice(0, 80) : ''
            if (!id || seenFolderIds.has(id)) continue
            seenFolderIds.add(id)
            folders.push({
              id,
              name:
                typeof f.name === 'string' && f.name.trim()
                  ? f.name.trim().slice(0, 64)
                  : 'Folder',
              createdAt:
                typeof f.createdAt === 'number' && Number.isFinite(f.createdAt)
                  ? f.createdAt
                  : Date.now(),
              updatedAt:
                typeof f.updatedAt === 'number' && Number.isFinite(f.updatedAt)
                  ? f.updatedAt
                  : Date.now(),
            })
          }
        }

        const files: ArchitectureFile[] = []
        const seenFileIds = new Set<string>()
        for (const item of parsed.files.slice(0, MAX_FILES)) {
          const file = sanitizeStoredFile(item, seenFolderIds)
          if (!file || seenFileIds.has(file.id)) continue
          seenFileIds.add(file.id)
          files.push(file)
        }

        if (files.length > 0) {
          const activeFileId =
            typeof parsed.activeFileId === 'string' && seenFileIds.has(parsed.activeFileId)
              ? parsed.activeFileId
              : files[0].id
          return {
            version: 1,
            activeFileId,
            folders,
            files,
          }
        }
      }
    }
  } catch {
    // Fall back to legacy migration or clean file
  }

  // Migrate legacy single-workspace storage if present
  try {
    const legacyRaw = localStorage.getItem(LEGACY_WORKSPACE_STORAGE)
    if (legacyRaw) {
      const sanitized = sanitizeWorkspaceJson(legacyRaw)
      if (sanitized) {
        const migrated = createArchitectureFile({
          name: sanitized.nodes.length > 0 ? 'Main Architecture' : 'Untitled Architecture',
          workspace: sanitized,
        })
        return {
          version: 1,
          activeFileId: migrated.id,
          folders: [],
          files: [migrated],
        }
      }
    }
  } catch {
    // Ignore legacy storage read failures
  }

  const initialFile = createArchitectureFile({ name: 'Main Architecture' })
  return {
    version: 1,
    activeFileId: initialFile.id,
    folders: [],
    files: [initialFile],
  }
}

const WORKSPACE_SYNC_CHANNEL = 'design-studio-realtime-sync'
const CLIENT_TAB_ID = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`

export function saveFileSystem(index: WorkspaceFileIndex): void {
  try {
    localStorage.setItem(FILE_SYSTEM_STORAGE, JSON.stringify(index))
  } catch {
    // Ignore storage quota errors
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(WORKSPACE_SYNC_CHANNEL)
      channel.postMessage({ sourceId: CLIENT_TAB_ID, index })
      channel.close()
    } catch {
      // Ignore broadcast channel errors
    }
  }
}

export function subscribeFileSystemSync(
  onRemoteSync: (index: WorkspaceFileIndex) => void,
): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === FILE_SYSTEM_STORAGE) {
      onRemoteSync(loadFileSystem())
    }
  }
  window.addEventListener('storage', onStorage)

  let channel: BroadcastChannel | null = null
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(WORKSPACE_SYNC_CHANNEL)
      channel.onmessage = (event: MessageEvent<{ sourceId?: string; index?: WorkspaceFileIndex }>) => {
        if (event.data?.sourceId && event.data.sourceId !== CLIENT_TAB_ID && event.data.index) {
          onRemoteSync(event.data.index)
        }
      }
    } catch {
      channel = null
    }
  }

  return () => {
    window.removeEventListener('storage', onStorage)
    channel?.close()
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - timestamp) / 1000))
  if (diffSec < 15) return 'just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.round(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.round(diffHr / 24)}d ago`
}

export function parseImportedArchitectureFile(
  rawText: string,
  fallbackName = 'Imported Architecture',
): ArchitectureFile | null {
  const sanitized = sanitizeWorkspaceJson(rawText)
  if (!sanitized) return null
  let parsedName = fallbackName
  try {
    const rawObj = parseJsonSafe(rawText) as Record<string, unknown>
    if (typeof rawObj?.name === 'string' && rawObj.name.trim()) {
      parsedName = rawObj.name.trim().slice(0, 80)
    }
  } catch {
    // Ignore optional name parsing
  }
  return createArchitectureFile({
    name: parsedName,
    workspace: sanitized,
  })
}
