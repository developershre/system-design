import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  STARTER_PROMPTS,
  buildSampleArchitecturePreview,
  generateDesign,
  type ParsedDesign,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { loadFileSystem, saveFileSystem } from '@/features/system-design/files/lib/fileStore'
import type { DesignDetailLevel, WorkspaceFileIndex } from '@/features/system-design/types'

export const workspaceKeys = {
  all: ['workspace'] as const,
  fileSystem: ['workspace', 'filesystem'] as const,
  samples: (detailLevel: DesignDetailLevel) => ['samples', detailLevel] as const,
}

export interface SampleArchitectureEntry {
  starter: StarterPromptIdea
  preview: ParsedDesign | null
}

/**
 * TanStack Query hook reading the persisted workspace filesystem index.
 */
export function useFileSystemQuery() {
  return useQuery({
    queryKey: workspaceKeys.fileSystem,
    queryFn: (): WorkspaceFileIndex => loadFileSystem(),
    staleTime: Infinity,
  })
}

/**
 * TanStack Mutation persisting the workspace filesystem index and syncing query cache.
 */
export function usePersistFileSystemMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (next: WorkspaceFileIndex): Promise<WorkspaceFileIndex> => {
      saveFileSystem(next)
      return next
    },
    onSuccess: (saved) => {
      client.setQueryData(workspaceKeys.fileSystem, saved)
    },
  })
}

/**
 * TanStack Query caching synthesized topology previews for all sample architectures.
 */
export function useSamplePreviewsQuery(detailLevel: DesignDetailLevel) {
  return useQuery({
    queryKey: workspaceKeys.samples(detailLevel),
    queryFn: (): SampleArchitectureEntry[] =>
      STARTER_PROMPTS.map((starter) => ({
        starter,
        preview: buildSampleArchitecturePreview(starter.id, detailLevel),
      })),
    staleTime: Infinity,
  })
}

/**
 * TanStack Mutation invoking the AI architecture endpoint / local fallback synthesizer.
 */
export function useGenerateArchitectureMutation() {
  return useMutation({
    mutationFn: ({
      prompt,
      detailLevel,
      trafficRps,
    }: {
      prompt: string
      detailLevel: DesignDetailLevel
      trafficRps: number
    }) => generateDesign(prompt, detailLevel, trafficRps),
  })
}
