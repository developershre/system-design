import type { ReactNode } from 'react'
import {
  ArrowUpRight,
  Box,
  Clipboard,
  Code2,
  Copy,
  Eye,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { TableRow } from '@/components/ui/table'
import type { DSProblem } from '@/features/dsa/types'
import { type StarterPromptIdea } from '@/features/system-design/architect/lib/generator'
import { DETAIL_LEVEL_META } from '@/features/system-design/catalog/lib/modules'
import type { DesignDetailLevel } from '@/features/system-design/types'

function copyToClipboard(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    void navigator.clipboard.writeText(text)
  }
}

interface BlueprintContextMenuProps {
  sample: StarterPromptIdea
  isCompleted?: boolean
  detailLevel?: DesignDetailLevel
  onChangeDetailLevel?: (level: DesignDetailLevel) => void
  onInspect: () => void
  onOpenStudio: () => void
  onToggleComplete?: () => void
  onOpenPairedProblem?: (problemId: string) => void
  children: ReactNode
}

/**
 * Right-click context menu for System Design blueprint cards across
 * Dashboard, Catalog, and New Sandbox pages.
 */
export function BlueprintContextMenu({
  sample,
  isCompleted = false,
  detailLevel,
  onChangeDetailLevel,
  onInspect,
  onOpenStudio,
  onToggleComplete,
  onOpenPairedProblem,
  children,
}: BlueprintContextMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-full flex-col">{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-60">
        <ContextMenuGroup>
          <ContextMenuLabel className="truncate">{sample.title}</ContextMenuLabel>
          <ContextMenuItem onClick={onOpenStudio}>
            <ArrowUpRight aria-hidden="true" />
            <span>Open in 3D Studio</span>
          </ContextMenuItem>
          <ContextMenuItem onClick={onInspect}>
            <Eye aria-hidden="true" />
            <span>Inspect Topology &amp; Flow</span>
          </ContextMenuItem>
          {onToggleComplete && (
            <ContextMenuCheckboxItem
              checked={isCompleted}
              onCheckedChange={() => onToggleComplete()}
            >
              Mark Completed
            </ContextMenuCheckboxItem>
          )}
        </ContextMenuGroup>

        {detailLevel && onChangeDetailLevel && (
          <>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <SlidersHorizontal aria-hidden="true" />
                  <span>Detail Depth</span>
                </ContextMenuSubTrigger>
                <ContextMenuSubContent className="w-44">
                  <ContextMenuGroup>
                    <ContextMenuRadioGroup
                      value={detailLevel}
                      onValueChange={(value) =>
                        onChangeDetailLevel(value as DesignDetailLevel)
                      }
                    >
                      {(['low', 'mid', 'high'] as const).map((lvl) => (
                        <ContextMenuRadioItem key={lvl} value={lvl}>
                          {DETAIL_LEVEL_META[lvl].label}
                        </ContextMenuRadioItem>
                      ))}
                    </ContextMenuRadioGroup>
                  </ContextMenuGroup>
                </ContextMenuSubContent>
              </ContextMenuSub>
            </ContextMenuGroup>
          </>
        )}

        {sample.pairedProblemId && onOpenPairedProblem && (
          <>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuItem
                onClick={() => onOpenPairedProblem(sample.pairedProblemId!)}
              >
                <Code2 aria-hidden="true" />
                <span className="truncate">
                  DSA: {sample.pairedProblemTitle ?? 'Code Lab'}
                </span>
              </ContextMenuItem>
            </ContextMenuGroup>
          </>
        )}

        <ContextMenuSeparator />
        <ContextMenuGroup>
          <ContextMenuItem
            onClick={() => copyToClipboard(`${sample.title} — ${sample.tagline}`)}
          >
            <Copy aria-hidden="true" />
            <span>Copy Blueprint Summary</span>
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  )
}

interface DsaProblemContextMenuProps {
  problem: DSProblem
  isSolved: boolean
  asTableRow?: boolean
  onOpenLab: (mode: 'starter' | 'solution') => void
  onToggleSolved: () => void
  onOpenPairedArch?: (archId: string) => void
  children: ReactNode
}

/**
 * Right-click context menu for DSA question table rows and cards.
 */
export function DsaProblemContextMenu({
  problem,
  isSolved,
  asTableRow = false,
  onOpenLab,
  onToggleSolved,
  onOpenPairedArch,
  children,
}: DsaProblemContextMenuProps) {
  return (
    <ContextMenu>
      {asTableRow ? (
        <ContextMenuTrigger render={<TableRow />}>{children}</ContextMenuTrigger>
      ) : (
        <ContextMenuTrigger className="flex h-full flex-col">{children}</ContextMenuTrigger>
      )}
      <ContextMenuContent className="w-60">
        <ContextMenuGroup>
          <ContextMenuLabel className="truncate">
            {problem.displayCode ?? `LC #${problem.lcNumber}`} · {problem.title}
          </ContextMenuLabel>
          {!problem.statementAvailable ? (
            <ContextMenuItem
              disabled={!problem.externalUrl}
              onClick={() => {
                if (problem.externalUrl) {
                  window.open(problem.externalUrl, '_blank', 'noopener,noreferrer')
                }
              }}
            >
              <ArrowUpRight aria-hidden="true" />
              <span>Open official LeetCode problem</span>
            </ContextMenuItem>
          ) : (
            <ContextMenuItem onClick={() => onOpenLab('starter')}>
              <Code2 aria-hidden="true" />
              <span>Practice Starter in Code Lab</span>
            </ContextMenuItem>
          )}
          {problem.solutionAvailable && (
            <ContextMenuItem onClick={() => onOpenLab('solution')}>
              <Sparkles aria-hidden="true" />
              <span>Open Optimal Solution</span>
            </ContextMenuItem>
          )}
          {problem.statementAvailable && (
            <ContextMenuCheckboxItem
              checked={isSolved}
              onCheckedChange={() => onToggleSolved()}
            >
              Mark Solved
            </ContextMenuCheckboxItem>
          )}
        </ContextMenuGroup>

        {problem.pairedArchitectureId && onOpenPairedArch && (
          <>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuItem
                onClick={() => onOpenPairedArch(problem.pairedArchitectureId!)}
              >
                <Box aria-hidden="true" />
                <span className="truncate">
                  System: {problem.pairedArchitectureTitle ?? '3D Studio'}
                </span>
              </ContextMenuItem>
            </ContextMenuGroup>
          </>
        )}

        <ContextMenuSeparator />
        <ContextMenuGroup>
          <ContextMenuItem
            onClick={() =>
              copyToClipboard(
                `LC #${problem.lcNumber} ${problem.title} (${problem.topics?.join(", ") || "LeetCode"})`,
              )
            }
          >
            <Copy aria-hidden="true" />
            <span>Copy Problem Summary</span>
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  )
}

interface SandboxFileContextMenuProps {
  fileName: string
  fileSummary?: string
  canDelete: boolean
  asTableRow?: boolean
  onOpen: () => void
  onDuplicate: () => void
  onDelete: () => void
  children: ReactNode
}

/**
 * Right-click context menu for saved Architecture Sandbox notebooks in cards or tables.
 */
export function SandboxFileContextMenu({
  fileName,
  fileSummary,
  canDelete,
  asTableRow = false,
  onOpen,
  onDuplicate,
  onDelete,
  children,
}: SandboxFileContextMenuProps) {
  return (
    <ContextMenu>
      {asTableRow ? (
        <ContextMenuTrigger render={<TableRow />}>{children}</ContextMenuTrigger>
      ) : (
        <ContextMenuTrigger className="flex h-full flex-col">{children}</ContextMenuTrigger>
      )}
      <ContextMenuContent className="w-56">
        <ContextMenuGroup>
          <ContextMenuLabel className="truncate">{fileName}</ContextMenuLabel>
          <ContextMenuItem onClick={onOpen}>
            <ArrowUpRight aria-hidden="true" />
            <span>Open in 3D Studio</span>
          </ContextMenuItem>
          <ContextMenuItem onClick={onDuplicate}>
            <Copy aria-hidden="true" />
            <span>Duplicate Notebook</span>
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() =>
              copyToClipboard(fileSummary ? `${fileName} — ${fileSummary}` : fileName)
            }
          >
            <Clipboard aria-hidden="true" />
            <span>Copy Notebook Summary</span>
          </ContextMenuItem>
        </ContextMenuGroup>

        <ContextMenuSeparator />
        <ContextMenuGroup>
          <ContextMenuItem
            variant="destructive"
            disabled={!canDelete}
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
            <span>Delete Notebook</span>
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  )
}
