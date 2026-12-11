import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  exportToMermaid,
  sanitizeWorkspaceJson,
} from '@/features/system-design/architect/lib/generator'
import { autoLayoutNodes, isNodeCenterInsideBounds } from '@/features/system-design/canvas/lib/layout'
import type { SceneStyleId } from '@/features/system-design/canvas/lib/models3d'
import {
  createArchitectureFile,
  createArchitectureFolder,
  duplicateArchitectureFile,
  loadFileSystem,
  parseImportedArchitectureFile,
  saveFileSystem,
  subscribeFileSystemSync,
} from '@/features/system-design/files/lib/fileStore'
import {
  loadCompletedLessonIds,
  saveCompletedLessonIds,
} from '@/features/learning/curriculum'
import {
  advanceClientRequestSequence,
  analyzeAndSimulate,
  type SimulationReport,
} from '@/features/system-design/simulation/lib/simulator'
import {
  useFileSystemQuery,
  useGenerateArchitectureMutation,
  workspaceKeys,
} from '@/features/system-design/workspace/queries/useWorkspaceQueries'
import type {
  ArchitectureFile,
  ArchitectureFolder,
  DesignDetailLevel,
  DesignEdge,
  DesignGroup,
  DesignNode,
  GroupBounds,
  GroupColorId,
  Selection,
  ViewMode,
  WorkspaceFileIndex,
} from '@/features/system-design/types'

const THEME_STORAGE = 'design-studio-theme'
const VIEW_MODE_STORAGE = 'design-studio-view-mode-v2'
const SCENE_STYLE_STORAGE = 'design-studio-scene-style'

const GROUP_COLOR_CYCLE: GroupColorId[] = [
  'indigo',
  'emerald',
  'sky',
  'amber',
  'rose',
  'slate',
]

export interface WorkspaceContextValue {
  allFiles: ArchitectureFile[]
  folders: ArchitectureFolder[]
  activeFileId: string
  activeFile: ArchitectureFile
  openEditorFiles: ArchitectureFile[]
  openTabIds: string[]

  prompt: string
  setPrompt: (value: string) => void
  detailLevel: DesignDetailLevel
  setDetailLevel: (level: DesignDetailLevel) => void
  nodes: DesignNode[]
  setNodes: React.Dispatch<React.SetStateAction<DesignNode[]>>
  edges: DesignEdge[]
  setEdges: React.Dispatch<React.SetStateAction<DesignEdge[]>>
  groups: DesignGroup[]
  setGroups: React.Dispatch<React.SetStateAction<DesignGroup[]>>
  summary: string
  clientOutput: string
  flow: string[]
  trafficRps: number
  setTrafficRps: (rps: number) => void
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void
  sceneStyle: SceneStyleId
  setSceneStyle: (style: SceneStyleId) => void
  isDark: boolean
  toggleTheme: () => void

  nodeById: Map<string, DesignNode>
  simulation: SimulationReport
  mermaidOutput: string
  jsonOutput: string

  isSimActive: boolean
  setIsSimActive: React.Dispatch<React.SetStateAction<boolean>>
  isPlaying: boolean
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>
  activeStepIndex: number
  setActiveStepIndex: React.Dispatch<React.SetStateAction<number>>
  handleTogglePlay: () => void
  handleReplaySim: () => void
  handleStepPrev: () => void
  handleStepNext: () => void

  isGenerating: boolean
  generateError: string | null
  clearGenerateError: () => void
  isArchitectOpen: boolean
  setIsArchitectOpen: React.Dispatch<React.SetStateAction<boolean>>
  studioResetNonce: number
  centerRequest: { nodeId: string | null; nonce: number } | null
  setCenterRequest: React.Dispatch<
    React.SetStateAction<{ nodeId: string | null; nonce: number } | null>
  >

  handleGenerate: () => Promise<void>
  handleSelectFile: (fileId: string) => void
  handleCloseTab: (fileId: string) => void
  handleCreateFile: (opts?: { name?: string; folderId?: string | null; starterId?: string }) => void
  handleRenameFile: (fileId: string, name: string) => void
  handleDuplicateFile: (fileId: string) => void
  handleMoveFile: (fileId: string, folderId: string | null) => void
  handleDeleteFile: (fileId: string) => void
  handleCreateFolder: (name: string) => void
  handleRenameFolder: (folderId: string, name: string) => void
  handleDeleteFolder: (folderId: string) => void
  handleImportAsNewFile: (rawJson: string, fileNameHint?: string) => string | null
  handleImportJson: (jsonText: string) => string | null
  handleClearCanvas: () => void

  syncBoundedGroupsForNodes: (nextNodes: DesignNode[]) => void
  handleAutoLayout: () => void
  handleResetAllRoutes: () => void

  // Multi-page navigation & Academy progress workflows
  completedLessonIds: string[]
  toggleLessonComplete: (lessonKey: string) => void
  markLessonComplete: (lessonKey: string) => void
  openFileInStudio: (fileId: string) => void
  createBlankAndOpen: (opts: { name: string; viewMode: ViewMode }) => void
  createSampleAndOpen: (starterId: string, detailLevel: DesignDetailLevel, trafficRps: number) => void
  generateNewFileAndOpen: (prompt: string, detailLevel: DesignDetailLevel, name?: string) => Promise<void>
  importAndOpen: (rawJson: string, fileNameHint?: string) => string | null
  openArchitectInStudio: () => void
  nextGroupColor: (index: number) => GroupColorId
  createGroupBoundsForNodes: (name: string, nodeIds: string[], bounds?: GroupBounds) => DesignGroup
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: initialFs } = useFileSystemQuery()
  const initialIndex = useMemo(() => initialFs ?? loadFileSystem(), [initialFs])
  const initialActiveFileId =
    initialIndex.files.find((f) => f.id === initialIndex.activeFileId)?.id ??
    initialIndex.files[0]?.id ??
    ''
  const initialActiveFile = useMemo(
    () =>
      initialIndex.files.find((f) => f.id === initialActiveFileId) ??
      createArchitectureFile({ name: 'Untitled Architecture' }),
    [initialIndex, initialActiveFileId],
  )

  const [storedFiles, setStoredFiles] = useState<ArchitectureFile[]>(initialIndex.files)
  const [folders, setFolders] = useState<ArchitectureFolder[]>(initialIndex.folders)
  const [activeFileId, setActiveFileId] = useState<string>(initialActiveFileId)
  const [openTabIds, setOpenTabIds] = useState<string[]>(
    initialActiveFileId ? [initialActiveFileId] : [],
  )

  const [prompt, setPrompt] = useState(initialActiveFile.prompt)
  const [detailLevel, setDetailLevel] = useState<DesignDetailLevel>(initialActiveFile.detailLevel)
  const [nodes, setNodes] = useState<DesignNode[]>(initialActiveFile.nodes)
  const [edges, setEdges] = useState<DesignEdge[]>(initialActiveFile.edges)
  const [groups, setGroups] = useState<DesignGroup[]>(initialActiveFile.groups ?? [])
  const [summary, setSummary] = useState(initialActiveFile.summary)
  const [clientOutput, setClientOutput] = useState(initialActiveFile.clientOutput ?? '')
  const [flow, setFlow] = useState<string[]>(initialActiveFile.flow)
  const [trafficRps, setTrafficRps] = useState(initialActiveFile.trafficRps)

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (initialActiveFile.viewMode) return initialActiveFile.viewMode
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE)
      if (saved === '3d-iso' || saved === '3d-orbit' || saved === '2d') return saved
    } catch {
      // Ignore storage errors
    }
    return '3d-iso'
  })

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE)
      if (saved === 'dark') return true
      if (saved === 'light') return false
    } catch {
      // Ignore storage access errors
    }
    return false
  })

  const [sceneStyle, setSceneStyle] = useState<SceneStyleId>(() => {
    try {
      const saved = localStorage.getItem(SCENE_STYLE_STORAGE)
      if (saved === 'studio' || saved === 'cyber' || saved === 'blueprint') return saved
    } catch {
      // Ignore storage errors
    }
    return 'studio'
  })

  const [isSimActive, setIsSimActive] = useState(initialActiveFile.nodes.length > 0)
  const [isPlaying, setIsPlaying] = useState(initialActiveFile.nodes.length > 0)
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [isArchitectOpen, setIsArchitectOpen] = useState(false)
  const [studioResetNonce, setStudioResetNonce] = useState(0)
  const [centerRequest, setCenterRequest] = useState<{
    nodeId: string | null
    nonce: number
  } | null>(null)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(() =>
    loadCompletedLessonIds(),
  )

  const toggleLessonComplete = (lessonKey: string) => {
    setCompletedLessonIds((prev) => {
      const next = prev.includes(lessonKey)
        ? prev.filter((id) => id !== lessonKey)
        : [...prev, lessonKey]
      saveCompletedLessonIds(next)
      return next
    })
  }

  const markLessonComplete = (lessonKey: string) => {
    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonKey)) return prev
      const next = [...prev, lessonKey]
      saveCompletedLessonIds(next)
      return next
    })
  }

  const generateMutation = useGenerateArchitectureMutation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    try {
      localStorage.setItem(THEME_STORAGE, isDark ? 'dark' : 'light')
    } catch {
      // Ignore storage errors
    }
  }, [isDark])

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE, viewMode)
    } catch {
      // Ignore storage errors
    }
  }, [viewMode])

  useEffect(() => {
    try {
      localStorage.setItem(SCENE_STYLE_STORAGE, sceneStyle)
    } catch {
      // Ignore storage errors
    }
  }, [sceneStyle])

  const allFiles = useMemo(
    () =>
      storedFiles.map((file) =>
        file.id === activeFileId
          ? {
              ...file,
              prompt,
              detailLevel,
              nodes,
              edges,
              groups,
              summary,
              clientOutput,
              flow,
              trafficRps,
              viewMode,
            }
          : file,
      ),
    [
      storedFiles,
      activeFileId,
      prompt,
      detailLevel,
      nodes,
      edges,
      groups,
      summary,
      clientOutput,
      flow,
      trafficRps,
      viewMode,
    ],
  )

  const activeFile = useMemo(
    () =>
      allFiles.find((f) => f.id === activeFileId) ??
      allFiles[0] ??
      initialActiveFile,
    [allFiles, activeFileId, initialActiveFile],
  )

  const skipNextPersistRef = useRef(false)

  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false
      return
    }
    const nextIndex: WorkspaceFileIndex = {
      version: 1,
      activeFileId,
      folders,
      files: allFiles.map((f) =>
        f.id === activeFileId ? { ...f, updatedAt: Date.now() } : f,
      ),
    }
    saveFileSystem(nextIndex)
    queryClient.setQueryData(workspaceKeys.fileSystem, nextIndex)
  }, [activeFileId, folders, allFiles, queryClient])

  useEffect(() => {
    return subscribeFileSystemSync((remote) => {
      skipNextPersistRef.current = true
      setStoredFiles(remote.files)
      setFolders(remote.folders)
      queryClient.setQueryData(workspaceKeys.fileSystem, remote)
      const updatedActive = remote.files.find((f) => f.id === activeFileId)
      if (updatedActive) {
        setPrompt(updatedActive.prompt)
        setDetailLevel(updatedActive.detailLevel)
        setNodes(updatedActive.nodes)
        setEdges(updatedActive.edges)
        setGroups(updatedActive.groups)
        setSummary(updatedActive.summary)
        setClientOutput(updatedActive.clientOutput ?? '')
        setFlow(updatedActive.flow)
        setTrafficRps(updatedActive.trafficRps)
      }
    })
  }, [activeFileId, queryClient])

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  const simulation = useMemo(
    () => analyzeAndSimulate(nodes, edges, trafficRps),
    [nodes, edges, trafficRps],
  )

  useEffect(() => {
    if (!isPlaying || simulation.steps.length === 0) return
    const current = simulation.steps[Math.min(activeStepIndex, simulation.steps.length - 1)]
    if (activeStepIndex >= simulation.steps.length - 1) {
      setIsPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setActiveStepIndex((prev) =>
        Math.min(prev + 1, simulation.steps.length - 1),
      )
    }, current.durationMs ?? 1600)
    return () => window.clearTimeout(timer)
  }, [isPlaying, activeStepIndex, simulation.steps])

  const mermaidOutput = useMemo(() => exportToMermaid(nodes, edges), [nodes, edges])

  const jsonOutput = useMemo(
    () =>
      JSON.stringify(
        {
          name: activeFile?.name ?? 'Untitled Architecture',
          prompt,
          detailLevel,
          summary,
          clientOutput,
          flow,
          nodes,
          edges,
          groups,
        },
        null,
        2,
      ),
    [activeFile?.name, prompt, detailLevel, summary, clientOutput, flow, nodes, edges, groups],
  )

  const applyFileToCanvas = (target: ArchitectureFile) => {
    setActiveFileId(target.id)
    setOpenTabIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]))
    setPrompt(target.prompt)
    setDetailLevel(target.detailLevel)
    setNodes(target.nodes)
    setEdges(target.edges)
    setGroups(target.groups)
    setSummary(target.summary)
    setClientOutput(target.clientOutput ?? '')
    setFlow(target.flow)
    setTrafficRps(target.trafficRps)
    if (target.viewMode) setViewMode(target.viewMode)
    setGenerateError(null)
    setActiveStepIndex(0)
    setIsSimActive(target.nodes.length > 0)
    setIsPlaying(target.nodes.length > 0)
    setStudioResetNonce((n) => n + 1)
    setCenterRequest({ nodeId: null, nonce: Date.now() })
  }

  const clearActiveWorkspace = () => {
    setActiveFileId('')
    setOpenTabIds([])
    setPrompt('')
    setDetailLevel('mid')
    setNodes([])
    setEdges([])
    setGroups([])
    setSummary('')
    setClientOutput('')
    setFlow([])
    setTrafficRps(5000)
    setGenerateError(null)
    setActiveStepIndex(0)
    setIsSimActive(false)
    setIsPlaying(false)
    setStudioResetNonce((n) => n + 1)
    setCenterRequest({ nodeId: null, nonce: Date.now() })
  }

  const openEditorFiles = useMemo(() => {
    const byId = new Map(allFiles.map((f) => [f.id, f]))
    const resolved = openTabIds
      .map((id) => byId.get(id))
      .filter((f): f is ArchitectureFile => Boolean(f))
    if (resolved.length === 0 && allFiles.length > 0 && activeFile) return [activeFile]
    return resolved
  }, [allFiles, openTabIds, activeFile])

  const handleCloseTab = (fileId: string) => {
    if (openEditorFiles.length <= 1) return
    const nextIds = openEditorFiles.map((f) => f.id).filter((id) => id !== fileId)
    setOpenTabIds(nextIds)
    if (fileId === activeFileId && nextIds.length > 0) {
      const fallback = allFiles.find((f) => f.id === nextIds[nextIds.length - 1])
      if (fallback) {
        setStoredFiles(allFiles)
        applyFileToCanvas(fallback)
      }
    }
  }

  const handleSelectFile = (fileId: string) => {
    if (fileId === activeFileId) return
    const nextFile = allFiles.find((f) => f.id === fileId)
    if (!nextFile) return
    setStoredFiles(allFiles)
    applyFileToCanvas(nextFile)
  }

  const handleCreateFile = (opts?: {
    name?: string
    folderId?: string | null
    starterId?: string
  }) => {
    const newFile = createArchitectureFile({
      name: opts?.name ?? `Architecture ${allFiles.length + 1}`,
      folderId: opts?.folderId ?? null,
      starterId: opts?.starterId,
      viewMode,
    })
    setStoredFiles([...allFiles, newFile])
    applyFileToCanvas(newFile)
  }

  const handleRenameFile = (fileId: string, name: string) => {
    const trimmed = name.trim().slice(0, 80)
    if (!trimmed) return
    setStoredFiles(
      allFiles.map((f) => (f.id === fileId ? { ...f, name: trimmed, updatedAt: Date.now() } : f)),
    )
  }

  const handleDuplicateFile = (fileId: string) => {
    const source = allFiles.find((f) => f.id === fileId)
    if (!source) return
    const copy = duplicateArchitectureFile(source, allFiles)
    setStoredFiles([...allFiles, copy])
    applyFileToCanvas(copy)
  }

  const handleMoveFile = (fileId: string, folderId: string | null) => {
    setStoredFiles(
      allFiles.map((f) => (f.id === fileId ? { ...f, folderId, updatedAt: Date.now() } : f)),
    )
  }

  const handleDeleteFile = (fileId: string) => {
    const remaining = allFiles.filter((f) => f.id !== fileId)
    if (remaining.length === allFiles.length) return
    setStoredFiles(remaining)
    setOpenTabIds((prev) => prev.filter((id) => id !== fileId))
    if (fileId === activeFileId || remaining.length === 0) {
      if (remaining[0]) {
        applyFileToCanvas(remaining[0])
      } else {
        clearActiveWorkspace()
      }
    }
  }

  const handleCreateFolder = (name: string) => {
    const folder = createArchitectureFolder(name)
    setFolders((prev) => [...prev, folder])
  }

  const handleRenameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim().slice(0, 64)
    if (!trimmed) return
    setFolders((prev) =>
      prev.map((fld) => (fld.id === folderId ? { ...fld, name: trimmed, updatedAt: Date.now() } : fld)),
    )
  }

  const handleDeleteFolder = (folderId: string) => {
    setFolders((prev) => prev.filter((fld) => fld.id !== folderId))
    setStoredFiles(allFiles.map((f) => (f.folderId === folderId ? { ...f, folderId: null } : f)))
  }

  const handleImportAsNewFile = (rawJson: string, fileNameHint?: string): string | null => {
    const imported = parseImportedArchitectureFile(
      rawJson,
      fileNameHint || `Imported Architecture ${allFiles.length + 1}`,
    )
    if (!imported) {
      return 'Could not parse architecture JSON. Make sure it contains valid nodes and edges arrays.'
    }
    setStoredFiles([...allFiles, imported])
    applyFileToCanvas(imported)
    return null
  }

  const handleImportJson = (jsonText: string): string | null => {
    try {
      const sanitized = sanitizeWorkspaceJson(jsonText)
      if (!sanitized) {
        return 'JSON must contain valid "nodes" and "edges" arrays (max 512 KB).'
      }
      setNodes(sanitized.nodes)
      setEdges(sanitized.edges)
      setGroups(sanitized.groups)
      if (sanitized.summary) setSummary(sanitized.summary)
      if (sanitized.clientOutput) setClientOutput(sanitized.clientOutput)
      if (sanitized.flow.length > 0) setFlow(sanitized.flow)
      setDetailLevel(sanitized.detailLevel)
      setStudioResetNonce((n) => n + 1)
      setCenterRequest({ nodeId: null, nonce: Date.now() })
      return null
    } catch {
      return 'Invalid JSON format. Please check syntax and try again.'
    }
  }

  const handleClearCanvas = () => {
    setNodes([])
    setEdges([])
    setGroups([])
    setSummary('')
    setClientOutput('')
    setFlow([])
    setIsPlaying(false)
    setIsSimActive(false)
    setActiveStepIndex(0)
    setStudioResetNonce((n) => n + 1)
  }

  const handleGenerate = async () => {
    setGenerateError(null)
    try {
      const result = await generateMutation.mutateAsync({ prompt, detailLevel, trafficRps })
      setNodes(result.nodes)
      setEdges(result.edges)
      setGroups([])
      setSummary(result.summary)
      setClientOutput(result.clientOutput ?? '')
      setFlow(result.flow)
      setActiveStepIndex(0)
      setIsSimActive(true)
      setIsPlaying(true)
      setIsArchitectOpen(false)
      setStudioResetNonce((n) => n + 1)
      setCenterRequest({ nodeId: null, nonce: Date.now() })
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Could not generate design.')
    }
  }

  const syncBoundedGroupsForNodes = (nextNodes: DesignNode[]) => {
    setGroups((prev) => {
      let anyChanged = false
      const updated = prev.map((group) => {
        if (!group.bounds) return group
        const nextIds = nextNodes
          .filter((n) => isNodeCenterInsideBounds(n, group.bounds!))
          .map((n) => n.id)
        const same =
          nextIds.length === group.nodeIds.length &&
          nextIds.every((id, idx) => group.nodeIds[idx] === id)
        if (same) return group
        anyChanged = true
        return { ...group, nodeIds: nextIds }
      })
      return anyChanged ? updated : prev
    })
  }

  const handleAutoLayout = () => {
    setNodes((prev) => autoLayoutNodes(prev, edges))
    setEdges((prev) => prev.map(({ waypoint: _w, routeBend: _b, ...rest }) => rest))
    setCenterRequest({ nodeId: null, nonce: Date.now() })
  }

  const handleResetAllRoutes = () => {
    setEdges((prev) => prev.map(({ waypoint: _w, routeBend: _b, ...rest }) => rest))
  }

  const handleTogglePlay = () => {
    if (simulation.steps.length === 0) return
    if (isPlaying) {
      setIsPlaying(false)
    } else {
      setIsSimActive(true)
      if (activeStepIndex >= simulation.steps.length - 1) {
        setActiveStepIndex(0)
      }
      setIsPlaying(true)
    }
  }

  const handleReplaySim = () => {
    if (simulation.steps.length === 0) return
    setNodes(advanceClientRequestSequence)
    setActiveStepIndex(0)
    setIsSimActive(true)
    setIsPlaying(true)
  }

  const handleStepPrev = () => {
    if (simulation.steps.length === 0) return
    setIsPlaying(false)
    setIsSimActive(true)
    setActiveStepIndex((prev) => Math.max(0, prev - 1))
  }

  const handleStepNext = () => {
    if (simulation.steps.length === 0) return
    setIsPlaying(false)
    setIsSimActive(true)
    setActiveStepIndex((prev) =>
      Math.min(simulation.steps.length - 1, prev + 1),
    )
  }

  const openFileInStudio = (fileId: string) => {
    if (fileId !== activeFileId) {
      const target = allFiles.find((f) => f.id === fileId)
      if (target) {
        setStoredFiles(allFiles)
        applyFileToCanvas(target)
      }
    }
    void navigate({ to: '/studio' })
  }

  const createBlankAndOpen = (opts: { name: string; viewMode: ViewMode }) => {
    const blankFile = createArchitectureFile({
      name: opts.name,
      viewMode: opts.viewMode,
    })
    setStoredFiles([...allFiles, blankFile])
    applyFileToCanvas(blankFile)
    void navigate({ to: '/studio' })
  }

  const createSampleAndOpen = (
    starterId: string,
    sampleDetail: DesignDetailLevel,
    sampleRps: number,
  ) => {
    const sampleFile = createArchitectureFile({
      starterId,
      detailLevel: sampleDetail,
      trafficRps: sampleRps,
      viewMode,
    })
    setStoredFiles([...allFiles, sampleFile])
    applyFileToCanvas(sampleFile)
    void navigate({ to: '/studio' })
  }

  const generateNewFileAndOpen = async (
    customPrompt: string,
    targetDetail: DesignDetailLevel,
    customName?: string,
  ) => {
    setGenerateError(null)
    try {
      const result = await generateMutation.mutateAsync({
        prompt: customPrompt,
        detailLevel: targetDetail,
        trafficRps,
      })
      const docName = customName?.trim() || `AI Architecture ${allFiles.length + 1}`
      const generatedFile = createArchitectureFile({
        name: docName,
        detailLevel: targetDetail,
        viewMode,
        workspace: {
          prompt: customPrompt,
          detailLevel: targetDetail,
          nodes: result.nodes,
          edges: result.edges,
          groups: [],
          summary: result.summary,
          clientOutput: result.clientOutput,
          flow: result.flow,
        },
      })
      setStoredFiles([...allFiles, generatedFile])
      applyFileToCanvas(generatedFile)
      void navigate({ to: '/studio' })
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Could not generate design.')
    }
  }

  const importAndOpen = (rawJson: string, fileNameHint?: string): string | null => {
    const err = handleImportAsNewFile(rawJson, fileNameHint)
    if (!err) {
      void navigate({ to: '/studio' })
    }
    return err
  }

  const openArchitectInStudio = () => {
    setIsArchitectOpen(true)
    void navigate({ to: '/studio' })
  }

  const nextGroupColor = (index: number): GroupColorId =>
    GROUP_COLOR_CYCLE[index % GROUP_COLOR_CYCLE.length]

  const createGroupBoundsForNodes = (
    name: string,
    nodeIds: string[],
    bounds?: GroupBounds,
  ): DesignGroup => ({
    id: `grp_${Date.now().toString(36)}`,
    name,
    color: nextGroupColor(groups.length),
    nodeIds,
    ...(bounds ? { bounds } : {}),
  })

  const value: WorkspaceContextValue = {
    allFiles,
    folders,
    activeFileId,
    activeFile,
    openEditorFiles,
    openTabIds,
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
    toggleTheme: () => setIsDark((d) => !d),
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
    isGenerating: generateMutation.isPending,
    generateError,
    clearGenerateError: () => setGenerateError(null),
    isArchitectOpen,
    setIsArchitectOpen,
    studioResetNonce,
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
    completedLessonIds,
    toggleLessonComplete,
    markLessonComplete,
    openFileInStudio,
    createBlankAndOpen,
    createSampleAndOpen,
    generateNewFileAndOpen,
    importAndOpen,
    openArchitectInStudio,
    nextGroupColor,
    createGroupBoundsForNodes,
  }

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider')
  }
  return ctx
}

export type { Selection }
