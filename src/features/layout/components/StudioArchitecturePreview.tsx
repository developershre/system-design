import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import type { DesignEdge, DesignNode } from '@/features/system-design/types'
import { cn } from 'cn'

interface StudioArchitecturePreviewProps {
  nodes: DesignNode[]
  edges: DesignEdge[]
  title: string
  className?: string
}

export function StudioArchitecturePreview({
  nodes,
  edges,
  title,
  className,
}: StudioArchitecturePreviewProps) {
  const visibleNodes = nodes.slice(0, 5)
  const centerX = (index: number) =>
    visibleNodes.length === 1
      ? 320
      : 64 + (index * 512) / Math.max(1, visibleNodes.length - 1)
  const positionById = new Map(
    visibleNodes.map((node, index) => [node.id, centerX(index)]),
  )
  const visibleEdges = edges
    .filter(
      (edge) =>
        positionById.has(edge.from) &&
        positionById.has(edge.to) &&
        edge.from !== edge.to,
    )
    .slice(0, 8)

  return (
    <div
      role="img"
      aria-label={`${title} studio canvas preview with ${nodes.length} modules and ${edges.length} connections`}
      className={cn(
        'relative isolate h-40 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-inner',
        className,
      )}
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 50% 0%, rgba(16,185,129,.16), transparent 58%), linear-gradient(145deg, #07111f, #091a2a)',
      }}
    >
      <div
        className="academy-grid-bg pointer-events-none absolute inset-0 opacity-25"
        aria-hidden="true"
      />
      <div className="absolute inset-x-3 top-2.5 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-semibold tracking-wider text-slate-300 uppercase">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          Studio canvas
        </span>
        <span
          title={title}
          className="max-w-[55%] truncate rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[9px] text-slate-300"
        >
          {title}
        </span>
      </div>

      <svg
        viewBox="0 0 640 144"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden="true"
      >
        {visibleEdges.map((edge) => {
          const fromX = positionById.get(edge.from)
          const toX = positionById.get(edge.to)
          if (fromX === undefined || toX === undefined) return null
          const direction = toX >= fromX ? 1 : -1
          const startX = fromX + direction * 54
          const endX = toX - direction * 54
          const controlX = (startX + endX) / 2
          return (
            <g key={edge.id}>
              <path
                d={`M ${startX} 78 C ${controlX} 78, ${controlX} 78, ${endX} 78`}
                fill="none"
                stroke="rgba(94, 234, 212, .55)"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <circle cx={endX} cy="78" r="2.5" fill="#5eead4" />
            </g>
          )
        })}
      </svg>

      {visibleNodes.map((node, index) => (
        <div
          key={node.id}
          title={node.name}
          className="absolute top-[3.15rem] z-[1] flex h-[3.25rem] w-[6.6rem] -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-600/80 bg-slate-900/95 px-2 shadow-lg shadow-black/25"
          style={{ left: `${(centerX(index) / 640) * 100}%` }}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-emerald-300/15 bg-emerald-300/10">
            <ModuleSvgIcon
              type={node.type}
              className="size-3.5 text-emerald-300"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[9px] font-semibold text-slate-100">
              {node.name}
            </span>
            <span className="block truncate font-mono text-[8px] text-slate-400">
              {MODULE_MAP[node.type]?.label ?? node.type}
            </span>
          </span>
        </div>
      ))}

      <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-center justify-between font-mono text-[9px] text-slate-400">
        <span>{nodes.length} modules</span>
        <span>{edges.length} connections</span>
        <span>request flow</span>
      </div>
    </div>
  )
}
