import { IsometricNodeGraphic } from '@/features/system-design/canvas/components/IsometricNodeGraphic'
import type { ModuleType } from '@/features/system-design/types'

interface ComponentPreview3DProps {
  type: ModuleType
  className?: string
}

/**
 * Isometric 3D thumbnail matching the 3D Isometric canvas components.
 */
export function ComponentPreview3D({ type, className }: ComponentPreview3DProps) {
  return (
    <div className={className}>
      <IsometricNodeGraphic type={type} compact />
    </div>
  )
}
