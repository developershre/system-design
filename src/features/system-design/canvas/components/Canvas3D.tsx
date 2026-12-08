import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import {
  Activity,
  AlertTriangle,
  Box,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  LayoutGrid,
  Link2,
  LocateFixed,
  Magnet,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SquareDashed,
  Zap,
} from 'lucide-react'
<<<<<<< HEAD:src/features/system-design/canvas/components/Canvas3D.tsx
import { ModuleInfoCard } from '@/features/system-design/catalog/components/ModuleInfoCard'
import type { ContextMenuState } from '@/features/system-design/canvas/components/CanvasContextMenu'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { PacketLegend } from '@/features/system-design/canvas/components/PacketLegend'
import { TrafficLoadControl } from '@/features/system-design/simulation/components/TrafficLoadControl'
=======
import { ModuleInfoCard } from '@/components/ModuleInfoCard'
import type { ContextMenuState } from '@/components/CanvasContextMenu'
import { ModuleSvgIcon } from '@/components/ModuleSvgIcon'
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/Canvas3D.tsx
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  resolveFreeCenterPoint,
  type LabelRect,
} from '@/features/system-design/canvas/lib/labelLayout'
import { computeGroupBox, NODE_HEIGHT, NODE_WIDTH } from '@/features/system-design/canvas/lib/layout'
import { summarizeNodeConfig } from '@/features/system-design/catalog/lib/componentConfig'
import { GROUP_COLOR_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import {
  buildModuleMesh3D,
  disposeObject3D,
  NODE_RADIUS_3D,
  SCENE_STYLES,
  type SceneStyleId,
  to2DCoords,
  toWorldCoords,
} from '@/features/system-design/canvas/lib/models3d'
import type { PacketKind, SimulationReport } from '@/features/system-design/simulation/lib/simulator'
import { cn } from 'cn'
import type { DesignEdge, DesignGroup, DesignNode, GroupBounds, ModuleType, Selection } from '@/types/design'

interface Canvas3DProps {
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  selection: Selection
  multiSelectedIds: string[]
  onSelect: (selection: Selection) => void
  onToggleMultiSelect: (nodeId: string) => void
  onClearMultiSelect: () => void
  onCreateGroupFromSelection: () => void
  isAreaDrawMode: boolean
  onToggleAreaDrawMode: (next?: boolean) => void
  onCreateGroupFromArea: (bounds: GroupBounds) => void
  onMoveNode: (id: string, x: number, y: number) => void
  onMoveGroup: (groupId: string, dx: number, dy: number) => void
  onDropNewNode: (type: ModuleType, x: number, y: number) => void
  onCreateEdge: (fromId: string, toId: string) => void
  onUpdateEdge: (id: string, patch: Partial<DesignEdge>) => void
  viewportCenterRef: React.RefObject<() => { x: number; y: number }>
  centerRequest: { nodeId: string | null; nonce: number } | null
  connectRequest?: { nodeId: string; nonce: number } | null
  sceneStyle: SceneStyleId
  onChangeSceneStyle: (style: SceneStyleId) => void
  simulation: SimulationReport
  isSimActive: boolean
  isPlaying: boolean
  activeStepIndex: number
  onTogglePlay: () => void
  onStepPrev: () => void
  onStepNext: () => void
  onReplaySim: () => void
  onAutoLayout: () => void
  onOpenArchitect?: () => void
  onOpenContextMenu: (menu: ContextMenuState) => void
}

const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

const PACKET_HEX: Record<PacketKind, number> = {
  request: 0xf97316,
  response: 0x4ade80,
  pull_query: 0xfbbf24,
  write: 0x6d28d9,
  async_job: 0xeab308,
  failed: 0xef4444,
}

export function Canvas3D({
  nodes,
  edges,
  groups,
  selection,
  multiSelectedIds,
  onSelect,
  onToggleMultiSelect,
  onClearMultiSelect,
  onCreateGroupFromSelection,
  isAreaDrawMode,
  onToggleAreaDrawMode,
  onCreateGroupFromArea,
  onMoveNode,
  onMoveGroup,
  onDropNewNode,
  onCreateEdge,
  onUpdateEdge,
  viewportCenterRef,
  centerRequest,
  connectRequest,
  sceneStyle,
  onChangeSceneStyle,
  simulation,
  isSimActive,
  isPlaying,
  activeStepIndex,
  onTogglePlay,
  onStepPrev,
  onStepNext,
  onReplaySim,
  onAutoLayout,
  onOpenArchitect,
  onOpenContextMenu,
}: Canvas3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [connectMode, setConnectMode] = useState(false)
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null)
  const [prevConnectNonce, setPrevConnectNonce] = useState<number | null>(null)

  if (connectRequest && connectRequest.nonce !== prevConnectNonce) {
    setPrevConnectNonce(connectRequest.nonce)
    setConnectMode(true)
    setConnectSourceId(connectRequest.nodeId)
  }
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null)
  const [snapToGrid, setSnapToGrid] = useState(true)
  const [isDragOver, setIsDragOver] = useState(false)

  // Imperative Three.js refs
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const groundMeshRef = useRef<THREE.Mesh | null>(null)
  const gridRef = useRef<THREE.GridHelper | null>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null)
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null)
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null)
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null)

  const groupRootRef = useRef<THREE.Group | null>(null)
  const nodeRootRef = useRef<THREE.Group | null>(null)
  const edgeRootRef = useRef<THREE.Group | null>(null)
  const packetRootRef = useRef<THREE.Group | null>(null)
  const previewLineRef = useRef<THREE.Line | null>(null)

  const nodeGroupsRef = useRef<Map<string, THREE.Group>>(new Map())
  const groupAnchorPosRef = useRef<Map<string, THREE.Vector3>>(new Map())
  const groupLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const edgeCurvesRef = useRef<
    Map<
      string,
      {
        curve: THREE.Curve<THREE.Vector3>
        isActive: boolean
        packetKind: PacketKind
        travelDurationSec: number
      }
    >
  >(new Map())

  const nodeLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const edgeLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const currentStep =
    isSimActive && simulation.steps.length > 0
      ? simulation.steps[Math.min(activeStepIndex, simulation.steps.length - 1)]
      : null

  const activeEdgeSet = useMemo(
    () => new Set(currentStep?.edgeIds ?? []),
    [currentStep],
  )
  const activeNodeSet = useMemo(
    () => new Set(currentStep?.nodeIds ?? []),
    [currentStep],
  )

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  const latestRef = useRef({
    nodes,
    edges,
    connectMode,
    connectSourceId,
    isAreaDrawMode,
    snapToGrid,
    onSelect,
    onToggleMultiSelect,
    onMoveNode,
    onCreateEdge,
    onUpdateEdge,
    onToggleAreaDrawMode,
    onCreateGroupFromArea,
    onOpenContextMenu,
    setConnectSourceId,
    setHoveredNodeId,
    setHoveredEdgeId,
  })

  useEffect(() => {
    latestRef.current = {
      nodes,
      edges,
      connectMode,
      connectSourceId,
      isAreaDrawMode,
      snapToGrid,
      onSelect,
      onToggleMultiSelect,
      onMoveNode,
      onCreateEdge,
      onUpdateEdge,
      onToggleAreaDrawMode,
      onCreateGroupFromArea,
      onOpenContextMenu,
      setConnectSourceId,
      setHoveredNodeId,
      setHoveredEdgeId,
    }
    if (controlsRef.current) {
      controlsRef.current.enabled = !isAreaDrawMode
    }
  }, [
    nodes,
    edges,
    connectMode,
    connectSourceId,
    isAreaDrawMode,
    snapToGrid,
    onSelect,
    onToggleMultiSelect,
    onMoveNode,
    onCreateEdge,
    onUpdateEdge,
    onToggleAreaDrawMode,
    onCreateGroupFromArea,
    onOpenContextMenu,
  ])

  const raycastGround = (clientX: number, clientY: number): THREE.Vector3 | null => {
    const renderer = rendererRef.current
    const camera = cameraRef.current
    if (!renderer || !camera) return null
    const rect = renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(ndc, camera)
    const target = new THREE.Vector3()
    return raycaster.ray.intersectPlane(GROUND_PLANE, target)
  }

  const centerCameraOn = useCallback(
    (specificNodeId?: string | null) => {
      const camera = cameraRef.current
      const controls = controlsRef.current
      if (!camera || !controls) return

      let tx = 0
      let tz = 0
      if (specificNodeId) {
        const node = nodeById.get(specificNodeId)
        if (node) {
          const w = toWorldCoords(node.x, node.y)
          tx = w.x
          tz = w.z
        }
      } else if (nodes.length > 0) {
        let minX = Number.POSITIVE_INFINITY
        let maxX = Number.NEGATIVE_INFINITY
        let minZ = Number.POSITIVE_INFINITY
        let maxZ = Number.NEGATIVE_INFINITY
        for (const n of nodes) {
          const w = toWorldCoords(n.x, n.y)
          if (w.x < minX) minX = w.x
          if (w.x > maxX) maxX = w.x
          if (w.z < minZ) minZ = w.z
          if (w.z > maxZ) maxZ = w.z
        }
        tx = (minX + maxX) / 2
        tz = (minZ + maxZ) / 2
      }

      const offset = camera.position.clone().sub(controls.target)
      controls.target.set(tx, 0, tz)
      camera.position.copy(controls.target).add(offset)
      controls.update()
    },
    [nodeById, nodes],
  )

  useEffect(() => {
    if (!centerRequest) return
    centerCameraOn(centerRequest.nodeId)
  }, [centerRequest, centerCameraOn])

  // Expose OrbitControls.target in logical 2D coordinates for palette taps
  useEffect(() => {
    viewportCenterRef.current = () => {
      const controls = controlsRef.current
      if (!controls) return { x: 640, y: 340 }
      return to2DCoords(controls.target.x, controls.target.z)
    }
  }, [viewportCenterRef])

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const style = SCENE_STYLES[sceneStyle]
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(style.bgHex)
    scene.fog = new THREE.Fog(style.bgHex, 60, 145)

    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 240)
    camera.position.set(12, 17, 19)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.touchAction = 'none'
    container.appendChild(renderer.domElement)

    // Studio IBL environment reflections balanced cleanly without washing out colors
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envTarget.texture
    scene.environmentIntensity = sceneStyle === 'studio' ? 0.68 : 0.56
    pmrem.dispose()

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 8
    controls.maxDistance = 68
    controls.maxPolarAngle = Math.PI / 2 - 0.08
    controls.target.set(0, 0, 0)

    const hemi = new THREE.HemisphereLight(
      0xffffff,
      sceneStyle === 'studio' ? 0xdbe3ee : 0x263248,
      sceneStyle === 'studio' ? 1.15 : 0.92,
    )
    scene.add(hemi)
    hemiLightRef.current = hemi

    const dirLight = new THREE.DirectionalLight(0xfffdf6, sceneStyle === 'studio' ? 1.24 : 1.05)
    dirLight.position.set(18, 28, 20)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(2048, 2048)
    dirLight.shadow.camera.near = 2
    dirLight.shadow.camera.far = 90
    dirLight.shadow.camera.left = -36
    dirLight.shadow.camera.right = 36
    dirLight.shadow.camera.top = 36
    dirLight.shadow.camera.bottom = -36
    dirLight.shadow.bias = -0.0005
    scene.add(dirLight)
    keyLightRef.current = dirLight

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, sceneStyle === 'studio' ? 0.58 : 0.48)
    fillLight.position.set(-18, 16, -14)
    scene.add(fillLight)
    fillLightRef.current = fillLight

    const rimLight = new THREE.DirectionalLight(0xfef3c7, sceneStyle === 'studio' ? 0.36 : 0.3)
    rimLight.position.set(0, 14, -26)
    scene.add(rimLight)
    rimLightRef.current = rimLight

    // Wide full-board ground plane & grid
    const groundGeo = new THREE.PlaneGeometry(180, 180)
    const groundMat = new THREE.MeshStandardMaterial({
      color: style.planeHex,
      roughness: 0.88,
      metalness: 0.02,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    const grid = new THREE.GridHelper(180, 90, style.gridPrimaryHex, style.gridSecondaryHex)
    grid.position.y = 0.004
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material]
    for (const m of gridMats) {
      m.transparent = true
      m.opacity = sceneStyle === 'studio' ? 0.55 : 0.72
    }
    scene.add(grid)

    const groupRoot = new THREE.Group()
    const nodeRoot = new THREE.Group()
    const edgeRoot = new THREE.Group()
    const packetRoot = new THREE.Group()
    scene.add(groupRoot, nodeRoot, edgeRoot, packetRoot)

    const previewGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ])
    const previewMat = new THREE.LineDashedMaterial({
      color: 0x4f46e5,
      dashSize: 0.45,
      gapSize: 0.25,
    })
    const previewLine = new THREE.Line(previewGeo, previewMat)
    previewLine.visible = false
    scene.add(previewLine)

    sceneRef.current = scene
    cameraRef.current = camera
    rendererRef.current = renderer
    controlsRef.current = controls
    groundMeshRef.current = ground
    gridRef.current = grid
    groupRootRef.current = groupRoot
    nodeRootRef.current = nodeRoot
    edgeRootRef.current = edgeRoot
    packetRootRef.current = packetRoot
    previewLineRef.current = previewLine

    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2()
    let draggingNodeId: string | null = null
    let dragOffsetX = 0
    let dragOffsetZ = 0
    let draggingEdgeId: string | null = null
    let draggingPortFromId: string | null = null
    let areaStartWorld: { x: number; z: number } | null = null
    let areaCurrentWorld: { x: number; z: number } | null = null
    let pointerDownClient = { x: 0, y: 0 }
    let rightDownClient: { x: number; y: number } | null = null

    const areaPreviewGeo = new THREE.PlaneGeometry(1, 1)
    const areaPreviewMat = new THREE.MeshBasicMaterial({
      color: 0x4f46e5,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const areaPreviewMesh = new THREE.Mesh(areaPreviewGeo, areaPreviewMat)
    areaPreviewMesh.rotation.x = -Math.PI / 2
    areaPreviewMesh.position.y = 0.02
    areaPreviewMesh.visible = false
    scene.add(areaPreviewMesh)

    const updateAreaPreview = (a: { x: number; z: number }, b: { x: number; z: number }) => {
      const minX = Math.min(a.x, b.x)
      const maxX = Math.max(a.x, b.x)
      const minZ = Math.min(a.z, b.z)
      const maxZ = Math.max(a.z, b.z)
      areaPreviewMesh.scale.set(Math.max(0.2, maxX - minX), Math.max(0.2, maxZ - minZ), 1)
      areaPreviewMesh.position.set((minX + maxX) / 2, 0.02, (minZ + maxZ) / 2)
      areaPreviewMesh.visible = true
    }

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(pointerNdc, camera)
    }

    const hitGround = (clientX: number, clientY: number): THREE.Vector3 | null => {
      updateNdc(clientX, clientY)
      const pt = new THREE.Vector3()
      return raycaster.ray.intersectPlane(GROUND_PLANE, pt)
    }

    const updateBendedPreview = (fromId: string, toPoint: THREE.Vector3) => {
      const fromGroup = nodeGroupsRef.current.get(fromId)
      if (!fromGroup) return
      const sx = fromGroup.position.x
      const sz = fromGroup.position.z
      const ex = toPoint.x
      const ez = toPoint.z
      const midX = (sx + ex) / 2
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.14, sz),
        new THREE.Vector3(midX, 0.14, sz),
        new THREE.Vector3(midX, 0.14, ez),
        new THREE.Vector3(ex, 0.14, ez),
      ])
      previewLine.geometry.dispose()
      previewLine.geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32))
      previewLine.computeLineDistances()
      previewLine.visible = true
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        rightDownClient = { x: e.clientX, y: e.clientY }
        return
      }
      if (e.button !== 0) return
      pointerDownClient = { x: e.clientX, y: e.clientY }
      updateNdc(e.clientX, e.clientY)

      if (latestRef.current.isAreaDrawMode) {
        const groundPt = hitGround(e.clientX, e.clientY)
        if (groundPt) {
          e.stopPropagation()
          controls.enabled = false
          areaStartWorld = { x: groundPt.x, z: groundPt.z }
          areaCurrentWorld = { x: groundPt.x, z: groundPt.z }
          updateAreaPreview(areaStartWorld, areaCurrentWorld)
          renderer.domElement.setPointerCapture(e.pointerId)
          return
        }
      }

      const nodeHits = raycaster.intersectObjects(nodeRoot.children, true)
      if (nodeHits.length > 0) {
        const hitObj = nodeHits[0].object
        const nodeId = hitObj.userData?.nodeId as string | undefined
        const isPort = Boolean(hitObj.userData?.isConnectPort)

        if (nodeId) {
          const {
            connectMode: isConnectMode,
            connectSourceId: srcId,
            onSelect: selectFn,
            onCreateEdge: createEdgeFn,
            setConnectSourceId: setSrcId,
          } = latestRef.current

          if (isPort) {
            e.stopPropagation()
            controls.enabled = false
            draggingPortFromId = nodeId
            renderer.domElement.setPointerCapture(e.pointerId)
            return
          }

          if (e.shiftKey) {
            e.stopPropagation()
            latestRef.current.onToggleMultiSelect(nodeId)
            return
          }

          if (isConnectMode) {
            e.stopPropagation()
            if (!srcId) {
              setSrcId(nodeId)
              selectFn({ kind: 'node', id: nodeId })
            } else if (srcId === nodeId) {
              setSrcId(null)
            } else {
              createEdgeFn(srcId, nodeId)
              setSrcId(null)
              previewLine.visible = false
            }
            return
          }

          const groundPt = hitGround(e.clientX, e.clientY)
          const group = nodeGroupsRef.current.get(nodeId)
          if (groundPt && group) {
            e.stopPropagation()
            controls.enabled = false
            draggingNodeId = nodeId
            dragOffsetX = group.position.x - groundPt.x
            dragOffsetZ = group.position.z - groundPt.z
            selectFn({ kind: 'node', id: nodeId })
            renderer.domElement.setPointerCapture(e.pointerId)
            return
          }
        }
      }

      const edgeHits = raycaster.intersectObjects(edgeRoot.children, true)
      if (edgeHits.length > 0) {
        const edgeId = edgeHits[0].object.userData?.edgeId as string | undefined
        if (edgeId) {
          e.stopPropagation()
          controls.enabled = false
          draggingEdgeId = edgeId
          renderer.domElement.setPointerCapture(e.pointerId)
          latestRef.current.onSelect({ kind: 'edge', id: edgeId })
          return
        }
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (areaStartWorld) {
        const groundPt = hitGround(e.clientX, e.clientY)
        if (groundPt) {
          areaCurrentWorld = { x: groundPt.x, z: groundPt.z }
          updateAreaPreview(areaStartWorld, areaCurrentWorld)
        }
        return
      }
      if (draggingNodeId) {
        const groundPt = hitGround(e.clientX, e.clientY)
        const group = nodeGroupsRef.current.get(draggingNodeId)
        if (groundPt && group) {
          let wx = groundPt.x + dragOffsetX
          let wz = groundPt.z + dragOffsetZ
          if (latestRef.current.snapToGrid) {
            wx = Math.round(wx / 1.2) * 1.2
            wz = Math.round(wz / 1.2) * 1.2
          }
          wx = Math.max(-75, Math.min(75, wx))
          wz = Math.max(-75, Math.min(75, wz))
          group.position.set(wx, 0, wz)
          const coords2d = to2DCoords(wx, wz)
          latestRef.current.onMoveNode(draggingNodeId, coords2d.x, coords2d.y)
        }
        return
      }

      if (draggingEdgeId) {
        const moved = Math.hypot(e.clientX - pointerDownClient.x, e.clientY - pointerDownClient.y)
        if (moved >= 4) {
          const groundPt = hitGround(e.clientX, e.clientY)
          if (groundPt) {
            let wx = groundPt.x
            let wz = groundPt.z
            if (latestRef.current.snapToGrid) {
              wx = Math.round(wx / 1.2) * 1.2
              wz = Math.round(wz / 1.2) * 1.2
            }
            wx = Math.max(-75, Math.min(75, wx))
            wz = Math.max(-75, Math.min(75, wz))
            const coords2d = to2DCoords(wx, wz)
            latestRef.current.onUpdateEdge(draggingEdgeId, { waypoint: coords2d })
          }
        }
        return
      }

      if (draggingPortFromId) {
        const groundPt = hitGround(e.clientX, e.clientY)
        if (groundPt) updateBendedPreview(draggingPortFromId, groundPt)
        return
      }

      if (latestRef.current.connectMode && latestRef.current.connectSourceId) {
        const groundPt = hitGround(e.clientX, e.clientY)
        if (groundPt) updateBendedPreview(latestRef.current.connectSourceId, groundPt)
      } else {
        if (previewLine.visible) previewLine.visible = false
        updateNdc(e.clientX, e.clientY)
        if (latestRef.current.isAreaDrawMode) {
        const groundPt = hitGround(e.clientX, e.clientY)
        if (groundPt) {
          e.stopPropagation()
          controls.enabled = false
          areaStartWorld = { x: groundPt.x, z: groundPt.z }
          areaCurrentWorld = { x: groundPt.x, z: groundPt.z }
          updateAreaPreview(areaStartWorld, areaCurrentWorld)
          renderer.domElement.setPointerCapture(e.pointerId)
          return
        }
      }

      const nodeHits = raycaster.intersectObjects(nodeRoot.children, true)
        const hitNodeId = (nodeHits[0]?.object.userData?.nodeId as string | undefined) ?? null
        latestRef.current.setHoveredNodeId(hitNodeId)
        const edgeHits = raycaster.intersectObjects(edgeRoot.children, true)
        const hoveredId = (edgeHits[0]?.object.userData?.edgeId as string | undefined) ?? null
        latestRef.current.setHoveredEdgeId(hoveredId)
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId)
      }

      if (areaStartWorld && areaCurrentWorld) {
        areaPreviewMesh.visible = false
        const minWx = Math.min(areaStartWorld.x, areaCurrentWorld.x)
        const maxWx = Math.max(areaStartWorld.x, areaCurrentWorld.x)
        const minWz = Math.min(areaStartWorld.z, areaCurrentWorld.z)
        const maxWz = Math.max(areaStartWorld.z, areaCurrentWorld.z)
        const spanW = maxWx - minWx
        const spanZ = maxWz - minWz
        const p1 = to2DCoords(minWx, minWz)
        const p2 = to2DCoords(maxWx, maxWz)
        areaStartWorld = null
        areaCurrentWorld = null
        if (spanW >= 0.8 && spanZ >= 0.8) {
          latestRef.current.onCreateGroupFromArea({
            x: Math.round(p1.x + NODE_WIDTH / 2),
            y: Math.round(p1.y + NODE_HEIGHT / 2),
            width: Math.max(160, Math.round(p2.x - p1.x)),
            height: Math.max(100, Math.round(p2.y - p1.y)),
          })
        } else {
          latestRef.current.onCreateGroupFromArea({
            x: Math.round(p1.x - 140),
            y: Math.round(p1.y - 90),
            width: 280,
            height: 180,
          })
        }
        latestRef.current.onToggleAreaDrawMode(false)
        controls.enabled = true
        return
      }

      if (draggingNodeId) {
        draggingNodeId = null
        controls.enabled = true
        return
      }

      if (draggingEdgeId) {
        draggingEdgeId = null
        controls.enabled = true
        return
      }

      if (draggingEdgeId) {
        const moved = Math.hypot(e.clientX - pointerDownClient.x, e.clientY - pointerDownClient.y)
        if (moved >= 4) {
          const groundPt = hitGround(e.clientX, e.clientY)
          if (groundPt) {
            let wx = groundPt.x
            let wz = groundPt.z
            if (latestRef.current.snapToGrid) {
              wx = Math.round(wx / 1.2) * 1.2
              wz = Math.round(wz / 1.2) * 1.2
            }
            wx = Math.max(-75, Math.min(75, wx))
            wz = Math.max(-75, Math.min(75, wz))
            const coords2d = to2DCoords(wx, wz)
            latestRef.current.onUpdateEdge(draggingEdgeId, { waypoint: coords2d })
          }
        }
        return
      }

      if (draggingPortFromId) {
        updateNdc(e.clientX, e.clientY)
        const hits = raycaster.intersectObjects(nodeRoot.children, true)
        const targetId = hits[0]?.object.userData?.nodeId as string | undefined
        if (targetId && targetId !== draggingPortFromId) {
          latestRef.current.onCreateEdge(draggingPortFromId, targetId)
        }
        draggingPortFromId = null
        previewLine.visible = false
        controls.enabled = true
        return
      }

      const moved = Math.hypot(e.clientX - pointerDownClient.x, e.clientY - pointerDownClient.y)
      if (moved < 5) {
        updateNdc(e.clientX, e.clientY)
        const anyNode = raycaster.intersectObjects(nodeRoot.children, true).length > 0
        const anyEdge = raycaster.intersectObjects(edgeRoot.children, true).length > 0
        if (!anyNode && !anyEdge) {
          latestRef.current.setConnectSourceId(null)
          previewLine.visible = false
          latestRef.current.onSelect(null)
        }
      }
    }

    const onDblClick = (e: MouseEvent) => {
      updateNdc(e.clientX, e.clientY)

      const nodeHits = raycaster.intersectObjects(nodeRoot.children, true)
      const nodeId = nodeHits[0]?.object.userData?.nodeId as string | undefined
      if (nodeId) {
        const group = nodeGroupsRef.current.get(nodeId)
        if (group) {
          const offset = camera.position.clone().sub(controls.target)
          controls.target.set(group.position.x, 0, group.position.z)
          camera.position.copy(controls.target).add(offset)
          controls.update()
        }
      }
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      const moved = rightDownClient
        ? Math.hypot(e.clientX - rightDownClient.x, e.clientY - rightDownClient.y)
        : 0
      rightDownClient = null
      if (moved >= 5) return

      updateNdc(e.clientX, e.clientY)
      const { onSelect: selectFn, onOpenContextMenu: openMenuFn } = latestRef.current

      const nodeHits = raycaster.intersectObjects(nodeRoot.children, true)
      const nodeId = nodeHits[0]?.object.userData?.nodeId as string | undefined
      if (nodeId) {
        selectFn({ kind: 'node', id: nodeId })
        openMenuFn({
          clientX: e.clientX,
          clientY: e.clientY,
          target: { kind: 'node', id: nodeId },
        })
        return
      }

      const edgeHits = raycaster.intersectObjects(edgeRoot.children, true)
      const edgeId = edgeHits[0]?.object.userData?.edgeId as string | undefined
      if (edgeId) {
        selectFn({ kind: 'edge', id: edgeId })
        openMenuFn({
          clientX: e.clientX,
          clientY: e.clientY,
          target: { kind: 'edge', id: edgeId },
        })
        return
      }

      const groundPt = hitGround(e.clientX, e.clientY)
      const coords2d = groundPt ? to2DCoords(groundPt.x, groundPt.z) : { x: 640, y: 340 }
      openMenuFn({
        clientX: e.clientX,
        clientY: e.clientY,
        target: { kind: 'canvas', x: coords2d.x, y: coords2d.y },
      })
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('dblclick', onDblClick)
    renderer.domElement.addEventListener('contextmenu', onContextMenu)

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.max(1, entry.contentRect.width)
      const h = Math.max(1, entry.contentRect.height)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(container)

    let rafId = 0
    const tmpVec = new THREE.Vector3()
    const clock = new THREE.Clock()

    const packetPool: THREE.Mesh[] = []
    const packetGeo = new THREE.SphereGeometry(0.085, 12, 12)

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      controls.update()

      const w = container.clientWidth
      const h = container.clientHeight
      const elapsed = clock.getElapsedTime()

      const occupied: LabelRect[] = []
      const pendingWrites: Array<{
        el: HTMLDivElement
        opacity: string
        transform?: string
      }> = []

      // 1. Collect & place Node pills cleanly without overlapping each other
      const visibleNodes: Array<{
        id: string
        el: HTMLDivElement
        sx: number
        sy: number
        pw: number
        ph: number
      }> = []
      for (const [id, group] of nodeGroupsRef.current.entries()) {
        const el = nodeLabelRefs.current.get(id)
        if (!el) continue
        tmpVec.set(group.position.x, 2.05, group.position.z)
        tmpVec.project(camera)
        if (tmpVec.z > 1) {
          pendingWrites.push({ el, opacity: '0' })
          continue
        }
        const sx = (tmpVec.x * 0.5 + 0.5) * w
        const sy = (-tmpVec.y * 0.5 + 0.5) * h
        visibleNodes.push({
          id,
          el,
          sx,
          sy,
          pw: el.offsetWidth || 140,
          ph: el.offsetHeight || 24,
        })
      }
      visibleNodes.sort((a, b) => a.sy - b.sy || a.id.localeCompare(b.id))

      for (const item of visibleNodes) {
        const baseCy = item.sy - item.ph / 2
        const candidates = [
          { x: item.sx, y: baseCy },
          { x: item.sx, y: baseCy - 28 },
          { x: item.sx, y: baseCy + 28 },
          { x: item.sx, y: baseCy - 56 },
          { x: item.sx, y: baseCy + 56 },
          { x: item.sx - 64, y: baseCy - 18 },
          { x: item.sx + 64, y: baseCy - 18 },
          { x: item.sx - 64, y: baseCy + 18 },
          { x: item.sx + 64, y: baseCy + 18 },
        ]
        const { point, rect } = resolveFreeCenterPoint(
          candidates,
          item.pw,
          item.ph,
          occupied,
          6,
        )
        occupied.push(rect)
        const rx = Math.round(point.x * 2) / 2
        const ry = Math.round((point.y + item.ph / 2) * 2) / 2
        pendingWrites.push({
          el: item.el,
          opacity: '1',
          transform: `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -100%)`,
        })
      }

      // 2. Collect & place Group header pills away from Node pills
      const visibleGroups: Array<{
        id: string
        el: HTMLDivElement
        sx: number
        sy: number
        pw: number
        ph: number
      }> = []
      for (const [groupId, anchor] of groupAnchorPosRef.current.entries()) {
        const el = groupLabelRefs.current.get(groupId)
        if (!el) continue
        tmpVec.copy(anchor)
        tmpVec.project(camera)
        if (tmpVec.z > 1) {
          pendingWrites.push({ el, opacity: '0' })
          continue
        }
        visibleGroups.push({
          id: groupId,
          el,
          sx: (tmpVec.x * 0.5 + 0.5) * w,
          sy: (-tmpVec.y * 0.5 + 0.5) * h,
          pw: el.offsetWidth || 120,
          ph: el.offsetHeight || 22,
        })
      }
      visibleGroups.sort((a, b) => a.sy - b.sy || a.id.localeCompare(b.id))

      for (const item of visibleGroups) {
        const baseCx = item.sx + item.pw / 2
        const baseCy = item.sy - item.ph / 2
        const candidates = [
          { x: baseCx, y: baseCy },
          { x: baseCx, y: baseCy - 24 },
          { x: baseCx, y: baseCy - 48 },
          { x: baseCx, y: baseCy + 26 },
        ]
        const { point, rect } = resolveFreeCenterPoint(
          candidates,
          item.pw,
          item.ph,
          occupied,
          6,
        )
        occupied.push(rect)
        const rx = Math.round((point.x - item.pw / 2) * 2) / 2
        const ry = Math.round((point.y + item.ph / 2) * 2) / 2
        pendingWrites.push({
          el: item.el,
          opacity: '1',
          transform: `translate3d(${rx}px, ${ry}px, 0) translate(0%, -100%)`,
        })
      }

      // 3. Collect & place Edge protocol labels along each 3D tube, avoiding all Node/Group/Edge pills
      const visibleEdges: Array<{
        edgeId: string
        el: HTMLDivElement
        info: {
          curve: THREE.Curve<THREE.Vector3>
          isActive: boolean
          packetKind: PacketKind
          travelDurationSec: number
        }
        midSx: number
        midSy: number
        pw: number
        ph: number
        candidates: Array<{ x: number; y: number }>
      }> = []

      let packetIdx = 0
      for (const [edgeId, info] of edgeCurvesRef.current.entries()) {
        const el = edgeLabelRefs.current.get(edgeId)
        if (el) {
          const candidates: Array<{ x: number; y: number }> = []
          let midSx = 0
          let midSy = 0
          let midVisible = false

          for (const t of [0.5, 0.38, 0.62, 0.26, 0.74, 0.18, 0.82]) {
            const pt = info.curve.getPointAt(t)
            tmpVec.copy(pt)
            tmpVec.y += 0.16
            tmpVec.project(camera)
            if (tmpVec.z <= 1) {
              const sx = (tmpVec.x * 0.5 + 0.5) * w
              const sy = (-tmpVec.y * 0.5 + 0.5) * h
              if (t === 0.5) {
                midSx = sx
                midSy = sy
                midVisible = true
              }
              candidates.push({ x: sx, y: sy })
            }
          }

          if (candidates.length === 0) {
            pendingWrites.push({ el, opacity: '0' })
          } else {
            if (midVisible) {
              for (const [dx, dy] of [
                [0, -24],
                [0, 24],
                [-48, -16],
                [48, 16],
                [0, -48],
                [0, 48],
              ]) {
                candidates.push({ x: midSx + dx, y: midSy + dy })
              }
            } else {
              midSx = candidates[0].x
              midSy = candidates[0].y
            }
            visibleEdges.push({
              edgeId,
              el,
              info,
              midSx,
              midSy,
              pw: el.offsetWidth || 100,
              ph: el.offsetHeight || 22,
              candidates,
            })
          }
        }

        if (info.isActive) {
          let pkt = packetPool[packetIdx]
          if (!pkt) {
            pkt = new THREE.Mesh(
              packetGeo,
              new THREE.MeshBasicMaterial({ color: PACKET_HEX[info.packetKind] }),
            )
            packetPool.push(pkt)
            packetRoot.add(pkt)
          } else {
            ;(pkt.material as THREE.MeshBasicMaterial).color.setHex(PACKET_HEX[info.packetKind])
          }
          const speed = 1 / Math.max(0.45, info.travelDurationSec)
          const t = (elapsed * speed) % 1
          pkt.position.copy(info.curve.getPointAt(t))
          pkt.visible = true
          packetIdx += 1
        }
      }

      visibleEdges.sort((a, b) => a.midSy - b.midSy || a.edgeId.localeCompare(b.edgeId))
      for (const item of visibleEdges) {
        const { point, rect } = resolveFreeCenterPoint(
          item.candidates,
          item.pw,
          item.ph,
          occupied,
          6,
        )
        occupied.push(rect)
        const rx = Math.round(point.x * 2) / 2
        const ry = Math.round(point.y * 2) / 2
        pendingWrites.push({
          el: item.el,
          opacity: '1',
          transform: `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`,
        })
      }

      // Single batched DOM write pass (prevents layout thrashing)
      for (let i = 0; i < pendingWrites.length; i += 1) {
        const item = pendingWrites[i]
        item.el.style.opacity = item.opacity
        item.el.style.pointerEvents = item.opacity === '0' ? 'none' : 'auto'
        if (item.transform) {
          item.el.style.transform = item.transform
        }
      }

      for (let i = packetIdx; i < packetPool.length; i++) {
        packetPool[i].visible = false
      }

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('dblclick', onDblClick)
      renderer.domElement.removeEventListener('contextmenu', onContextMenu)
      controls.dispose()
      packetGeo.dispose()
      envTarget.dispose()
      disposeObject3D(scene)
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update scene theme colors
  useEffect(() => {
    const scene = sceneRef.current
    const ground = groundMeshRef.current
    const oldGrid = gridRef.current
    if (!scene || !ground) return

    const style = SCENE_STYLES[sceneStyle]
    scene.background = new THREE.Color(style.bgHex)
    scene.fog = new THREE.Fog(style.bgHex, 60, 145)
    scene.environmentIntensity = sceneStyle === 'studio' ? 0.68 : 0.56
    ;(ground.material as THREE.MeshStandardMaterial).color.setHex(style.planeHex)

    if (hemiLightRef.current) {
      hemiLightRef.current.groundColor.setHex(sceneStyle === 'studio' ? 0xdbe3ee : 0x263248)
      hemiLightRef.current.intensity = sceneStyle === 'studio' ? 1.15 : 0.92
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = sceneStyle === 'studio' ? 1.24 : 1.05
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = sceneStyle === 'studio' ? 0.58 : 0.48
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = sceneStyle === 'studio' ? 0.36 : 0.3
    }

    if (oldGrid) {
      scene.remove(oldGrid)
      oldGrid.geometry.dispose()
      if (Array.isArray(oldGrid.material)) {
        oldGrid.material.forEach((m) => m.dispose())
      } else {
        oldGrid.material.dispose()
      }
    }
    const nextGrid = new THREE.GridHelper(180, 90, style.gridPrimaryHex, style.gridSecondaryHex)
    nextGrid.position.y = 0.004
    const nextGridMats = Array.isArray(nextGrid.material) ? nextGrid.material : [nextGrid.material]
    for (const m of nextGridMats) {
      m.transparent = true
      m.opacity = sceneStyle === 'studio' ? 0.55 : 0.72
    }
    scene.add(nextGrid)
    gridRef.current = nextGrid
  }, [sceneStyle])

  // Sync 3D component meshes
  useEffect(() => {
    const nodeRoot = nodeRootRef.current
    if (!nodeRoot) return

    for (const group of nodeGroupsRef.current.values()) {
      nodeRoot.remove(group)
      disposeObject3D(group)
    }
    nodeGroupsRef.current.clear()

    for (const node of nodes) {
      const group = buildModuleMesh3D(node.type, node.id, sceneStyle)
      const worldPos = toWorldCoords(node.x, node.y)
      group.position.set(worldPos.x, 0, worldPos.z)

      const isSelected = selection?.kind === 'node' && selection.id === node.id
      const isMultiSelected = multiSelectedIds.includes(node.id)
      const isConnectSrc = connectSourceId === node.id
      const isFlowNode = activeNodeSet.has(node.id)
      const telemetry = simulation.nodeTelemetry[node.id]

      if (
        isSelected ||
        isMultiSelected ||
        isConnectSrc ||
        isFlowNode ||
        telemetry?.health === 'bottleneck'
      ) {
        const ringColor = isConnectSrc
          ? 0x3b82f6
          : isMultiSelected
            ? 0x0ea5e9
            : isFlowNode
              ? 0x10b981
              : isSelected
                ? 0x4f46e5
                : 0xef4444
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.36, 1.54, 6),
          new THREE.MeshBasicMaterial({
            color: ringColor,
            side: THREE.DoubleSide,
          }),
        )
        ring.rotation.x = -Math.PI / 2
        ring.rotation.z = Math.PI / 6
        ring.position.y = 0.024
        group.add(ring)
      }

      nodeRoot.add(group)
      nodeGroupsRef.current.set(node.id, group)
    }
  }, [
    nodes,
    sceneStyle,
    selection,
    multiSelectedIds,
    connectSourceId,
    activeNodeSet,
    simulation.nodeTelemetry,
  ])

  // Sync 3D translucent group zone pads + outlines
  useEffect(() => {
    const groupRoot = groupRootRef.current
    if (!groupRoot) return

    while (groupRoot.children.length > 0) {
      const child = groupRoot.children[0]
      groupRoot.remove(child)
      disposeObject3D(child)
    }
    groupAnchorPosRef.current.clear()

    for (const group of groups) {
      const box = computeGroupBox(
        group,
        nodeById,
        (n) => {
          const w = toWorldCoords(n.x, n.y)
          return { minX: w.x, minY: w.z, maxX: w.x, maxY: w.z }
        },
        { left: 2.1, top: 2.1, right: 2.1, bottom: 2.1 },
        (b) => {
          const tl = toWorldCoords(b.x - NODE_WIDTH / 2, b.y - NODE_HEIGHT / 2)
          const br = toWorldCoords(
            b.x - NODE_WIDTH / 2 + b.width,
            b.y - NODE_HEIGHT / 2 + b.height,
          )
          return { minX: tl.x, minY: tl.z, maxX: br.x, maxY: br.z }
        },
      )
      if (!box) continue

      const colorHex = GROUP_COLOR_META[group.color].threeHex
      const isSelected = selection?.kind === 'group' && selection.id === group.id
      const cx = box.left + box.width / 2
      const cz = box.top + box.height / 2

      const fillGeo = new THREE.PlaneGeometry(box.width, box.height)
      const fillMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: isSelected ? 0.16 : 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const fillMesh = new THREE.Mesh(fillGeo, fillMat)
      fillMesh.rotation.x = -Math.PI / 2
      fillMesh.position.set(cx, 0.008, cz)
      groupRoot.add(fillMesh)

      const hw = box.width / 2
      const hd = box.height / 2
      const borderPts = [
        new THREE.Vector3(cx - hw, 0.015, cz - hd),
        new THREE.Vector3(cx + hw, 0.015, cz - hd),
        new THREE.Vector3(cx + hw, 0.015, cz + hd),
        new THREE.Vector3(cx - hw, 0.015, cz + hd),
      ]
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts)
      const borderMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.65,
      })
      groupRoot.add(new THREE.LineLoop(borderGeo, borderMat))
      groupAnchorPosRef.current.set(group.id, new THREE.Vector3(box.left, 0.25, box.top))
    }
  }, [groups, nodeById, selection])

  // Sync 3D bended trunk-and-split pipe connectors + junction spheres
  useEffect(() => {
    const edgeRoot = edgeRootRef.current
    if (!edgeRoot) return

    while (edgeRoot.children.length > 0) {
      const child = edgeRoot.children[0]
      edgeRoot.remove(child)
      disposeObject3D(child)
    }
    edgeCurvesRef.current.clear()

    const style = SCENE_STYLES[sceneStyle]

    // Group edges by dominant 3D exit axis so multi-target links split cleanly from a shared 3D trunk
    type Edge3DInfo = {
      edge: DesignEdge
      pFrom: { x: number; z: number }
      pTo: { x: number; z: number }
      axis: 'x' | 'z'
      sign: 1 | -1
      dirKey: string
      hasReverse: boolean
    }
    const customEdges: DesignEdge[] = []
    const groups = new Map<string, Edge3DInfo[]>()

    for (const edge of edges) {
      const fromNode = nodeById.get(edge.from)
      const toNode = nodeById.get(edge.to)
      if (!fromNode || !toNode) continue

      if (edge.waypoint) {
        customEdges.push(edge)
        continue
      }

      const pFrom = toWorldCoords(fromNode.x, fromNode.y)
      const pTo = toWorldCoords(toNode.x, toNode.y)
      const dx = pTo.x - pFrom.x
      const dz = pTo.z - pFrom.z
      const axis: 'x' | 'z' = Math.abs(dx) >= Math.abs(dz) ? 'x' : 'z'
      const sign: 1 | -1 = (axis === 'x' ? dx : dz) >= 0 ? 1 : -1
      const dirKey =
        edge.routeBend === 'flip' ? `flip::${edge.id}` : `${edge.from}::${axis}:${sign}`
      const hasReverse = edges.some((o) => o.from === edge.to && o.to === edge.from)

      const list = groups.get(dirKey) ?? []
      list.push({ edge, pFrom, pTo, axis, sign, dirKey, hasReverse })
      groups.set(dirKey, list)
    }

    const buildCrispCurve = (rawPoints: THREE.Vector3[], filletRadius = 0.32): THREE.CurvePath<THREE.Vector3> => {
      const pts: THREE.Vector3[] = []
      for (const pt of rawPoints) {
        const prev = pts[pts.length - 1]
        if (!prev || prev.distanceTo(pt) > 0.04) {
          pts.push(pt.clone())
        }
      }
      const path = new THREE.CurvePath<THREE.Vector3>()
      if (pts.length < 2) return path
      if (pts.length === 2) {
        path.add(new THREE.LineCurve3(pts[0], pts[1]))
        return path
      }

      let cursor = pts[0].clone()
      for (let i = 1; i < pts.length - 1; i++) {
        const prev = pts[i - 1]
        const curr = pts[i]
        const next = pts[i + 1]
        const vIn = curr.clone().sub(prev)
        const vOut = next.clone().sub(curr)
        const len1 = vIn.length()
        const len2 = vOut.length()
        if (len1 < 0.06 || len2 < 0.06) {
          if (cursor.distanceTo(curr) > 0.02) {
            path.add(new THREE.LineCurve3(cursor, curr))
          }
          cursor = curr.clone()
          continue
        }

        const dirIn = vIn.divideScalar(len1)
        const dirOut = vOut.divideScalar(len2)
        const r = Math.min(filletRadius, len1 * 0.38, len2 * 0.38)
        const pIn = curr.clone().addScaledVector(dirIn, -r)
        const pOut = curr.clone().addScaledVector(dirOut, r)

        if (cursor.distanceTo(pIn) > 0.02) {
          path.add(new THREE.LineCurve3(cursor, pIn))
        }
        path.add(new THREE.QuadraticBezierCurve3(pIn, curr.clone(), pOut))
        cursor = pOut
      }

      const last = pts[pts.length - 1]
      if (cursor.distanceTo(last) > 0.02) {
        path.add(new THREE.LineCurve3(cursor, last))
      }
      return path
    }

    const renderTube = (
      edge: DesignEdge,
      waypoints: THREE.Vector3[],
      isSelected: boolean,
      isHovered: boolean,
      isFlowActive: boolean,
      packetKind: PacketKind,
      travelDurationSec: number,
    ) => {
      const curve = buildCrispCurve(waypoints)
      if (curve.curves.length === 0) return

      const color = isSelected
        ? 0x4f46e5
        : isHovered
          ? 0x6366f1
          : isFlowActive
            ? 0x059669
            : style.wireHex
      const radius = isSelected || isHovered || isFlowActive ? 0.036 : 0.022

      const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 8, false)
      const tubeMat = new THREE.MeshStandardMaterial({
        color,
        emissive: isSelected || isHovered || isFlowActive ? color : 0x000000,
        emissiveIntensity: isSelected || isHovered || isFlowActive ? 0.32 : 0,
        roughness: 0.4,
        metalness: 0.12,
      })
      const tube = new THREE.Mesh(tubeGeo, tubeMat)
      tube.userData = { edgeId: edge.id }
      edgeRoot.add(tube)

      const hitGeo = new THREE.TubeGeometry(curve, 20, 0.24, 6, false)
      const hitMesh = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ visible: false }))
      hitMesh.userData = { edgeId: edge.id }
      edgeRoot.add(hitMesh)

      const start = waypoints[0]
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(isSelected || isHovered ? 0.055 : 0.04, 10, 10),
        tubeMat,
      )
      cap.position.copy(start)
      cap.userData = { edgeId: edge.id }
      edgeRoot.add(cap)

      const end = waypoints[waypoints.length - 1]
      const tangent = curve.getTangentAt(1).normalize()
      const coneLen = 0.21
      const coneGeo = new THREE.ConeGeometry(0.075, coneLen, 12)
      const coneMat = new THREE.MeshStandardMaterial({
        color,
        emissive: isSelected || isHovered || isFlowActive ? color : 0x000000,
        emissiveIntensity: isSelected || isHovered || isFlowActive ? 0.32 : 0,
        roughness: 0.35,
      })
      const cone = new THREE.Mesh(coneGeo, coneMat)
      cone.position.copy(end).addScaledVector(tangent, -(coneLen * 0.35))
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent)
      cone.userData = { edgeId: edge.id }
      edgeRoot.add(cone)

      edgeCurvesRef.current.set(edge.id, {
        curve,
        isActive: isFlowActive,
        packetKind,
        travelDurationSec,
      })
    }

    const Y = 0.1

    for (const edge of customEdges) {
      const fromNode = nodeById.get(edge.from)!
      const toNode = nodeById.get(edge.to)!
      const pFrom = toWorldCoords(fromNode.x, fromNode.y)
      const pTo = toWorldCoords(toNode.x, toNode.y)
      const wp3 = toWorldCoords(edge.waypoint!.x, edge.waypoint!.y)
      const flipped = edge.routeBend === 'flip'

      const leg1X = Math.abs(wp3.x - pFrom.x) >= Math.abs(wp3.z - pFrom.z)
      const leg1Axis: 'x' | 'z' = flipped ? (leg1X ? 'z' : 'x') : leg1X ? 'x' : 'z'
      const dir1 =
        leg1Axis === 'x'
          ? new THREE.Vector3(Math.sign(wp3.x - pFrom.x) || 1, 0, 0)
          : new THREE.Vector3(0, 0, Math.sign(wp3.z - pFrom.z) || 1)
      const start = new THREE.Vector3(pFrom.x, Y, pFrom.z).addScaledVector(dir1, NODE_RADIUS_3D)

      const leg2X = Math.abs(pTo.x - wp3.x) >= Math.abs(pTo.z - wp3.z)
      const leg2Axis: 'x' | 'z' = flipped ? (leg2X ? 'z' : 'x') : leg2X ? 'x' : 'z'
      const dir2 =
        leg2Axis === 'x'
          ? new THREE.Vector3(-(Math.sign(pTo.x - wp3.x) || 1), 0, 0)
          : new THREE.Vector3(0, 0, -(Math.sign(pTo.z - wp3.z) || 1))
      const end = new THREE.Vector3(pTo.x, Y, pTo.z).addScaledVector(dir2, NODE_RADIUS_3D + 0.08)

      const pts: THREE.Vector3[] = [start]
      if (leg1Axis === 'x' && Math.abs(wp3.z - start.z) > 0.2) {
        pts.push(new THREE.Vector3(wp3.x, Y, start.z))
      } else if (leg1Axis === 'z' && Math.abs(wp3.x - start.x) > 0.2) {
        pts.push(new THREE.Vector3(start.x, Y, wp3.z))
      }
      pts.push(new THREE.Vector3(wp3.x, Y, wp3.z))
      if (leg2Axis === 'x' && Math.abs(end.z - wp3.z) > 0.2) {
        pts.push(new THREE.Vector3(wp3.x, Y, end.z))
      } else if (leg2Axis === 'z' && Math.abs(end.x - wp3.x) > 0.2) {
        pts.push(new THREE.Vector3(end.x, Y, wp3.z))
      }
      pts.push(end)

      const isSelected = selection?.kind === 'edge' && selection.id === edge.id
      const isHovered = hoveredEdgeId === edge.id
      const isFlowActive = activeEdgeSet.has(edge.id)
      const packetKind = simulation.edgePacketKinds[edge.id] ?? 'request'
      const travelSec = simulation.edgeTravelDurationSec[edge.id] ?? 1.25
      renderTube(edge, pts, isSelected, isHovered, isFlowActive, packetKind, travelSec)

      if (isSelected || isHovered) {
        const wpMarker = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshStandardMaterial({ color: 0x4f46e5, emissive: 0x4f46e5, emissiveIntensity: 0.35 }),
        )
        wpMarker.scale.set(1, 0.55, 1)
        wpMarker.position.set(wp3.x, Y + 0.04, wp3.z)
        wpMarker.userData = { edgeId: edge.id }
        edgeRoot.add(wpMarker)
      }
    }

    for (const list of groups.values()) {
      if (list.length >= 2) {
        const sample = list[0]
        const unit = sample.axis === 'x' ? new THREE.Vector3(sample.sign, 0, 0) : new THREE.Vector3(0, 0, sample.sign)
        const start = new THREE.Vector3(sample.pFrom.x, Y, sample.pFrom.z).addScaledVector(
          unit,
          NODE_RADIUS_3D,
        )

        const minSpan = Math.min(
          ...list.map((it) =>
            sample.axis === 'x'
              ? Math.abs(it.pTo.x - sample.pFrom.x) - NODE_RADIUS_3D * 2
              : Math.abs(it.pTo.z - sample.pFrom.z) - NODE_RADIUS_3D * 2,
          ),
        )

        if (minSpan >= 1.2) {
          const trunkLen = Math.min(1.6, Math.max(0.85, minSpan * 0.32))
          const junction = start.clone().addScaledVector(unit, trunkLen)

          // Sleek 3D Split Junction Pad
          const jSphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 12, 12),
            new THREE.MeshStandardMaterial({ color: style.baseEdgeHex, roughness: 0.35 }),
          )
          jSphere.scale.y = 0.65
          jSphere.position.copy(junction)
          edgeRoot.add(jSphere)

          for (const item of list) {
            const end = new THREE.Vector3(item.pTo.x, Y, item.pTo.z).addScaledVector(
              unit,
              -(NODE_RADIUS_3D + 0.08),
            )
            const pts: THREE.Vector3[] = [start.clone(), junction.clone()]
            if (item.axis === 'x' && Math.abs(end.z - junction.z) > 0.25) {
              pts.push(new THREE.Vector3(junction.x, Y, end.z))
            } else if (item.axis === 'z' && Math.abs(end.x - junction.x) > 0.25) {
              pts.push(new THREE.Vector3(end.x, Y, junction.z))
            }
            pts.push(end)

            const isSelected = selection?.kind === 'edge' && selection.id === item.edge.id
            const isHovered = hoveredEdgeId === item.edge.id
            const isFlowActive = activeEdgeSet.has(item.edge.id)
            const packetKind = simulation.edgePacketKinds[item.edge.id] ?? 'request'
            const travelSec = simulation.edgeTravelDurationSec[item.edge.id] ?? 1.25
            renderTube(item.edge, pts, isSelected, isHovered, isFlowActive, packetKind, travelSec)
          }
          continue
        }
      }

      for (const item of list) {
        const effAxis: 'x' | 'z' =
          item.edge.routeBend === 'flip' ? (item.axis === 'x' ? 'z' : 'x') : item.axis
        const effSign =
          effAxis === 'x'
            ? item.pTo.x - item.pFrom.x >= 0
              ? 1
              : -1
            : item.pTo.z - item.pFrom.z >= 0
              ? 1
              : -1
        const unit = effAxis === 'x' ? new THREE.Vector3(effSign, 0, 0) : new THREE.Vector3(0, 0, effSign)
        const laneShift = item.hasReverse ? (item.edge.from > item.edge.to ? 0.24 : -0.24) : 0
        const start = new THREE.Vector3(item.pFrom.x, Y, item.pFrom.z).addScaledVector(
          unit,
          NODE_RADIUS_3D,
        )
        const end = new THREE.Vector3(item.pTo.x, Y, item.pTo.z).addScaledVector(
          unit,
          -(NODE_RADIUS_3D + 0.08),
        )
        if (effAxis === 'x') {
          start.z += laneShift
          end.z += laneShift
        } else {
          start.x += laneShift
          end.x += laneShift
        }

        const pts: THREE.Vector3[] = [start]
        if (effAxis === 'x' && Math.abs(end.z - start.z) > 0.25) {
          const midX = (start.x + end.x) / 2
          pts.push(new THREE.Vector3(midX, Y, start.z), new THREE.Vector3(midX, Y, end.z))
        } else if (effAxis === 'z' && Math.abs(end.x - start.x) > 0.25) {
          const midZ = (start.z + end.z) / 2
          pts.push(new THREE.Vector3(start.x, Y, midZ), new THREE.Vector3(end.x, Y, midZ))
        }
        pts.push(end)

        const isSelected = selection?.kind === 'edge' && selection.id === item.edge.id
        const isHovered = hoveredEdgeId === item.edge.id
        const isFlowActive = activeEdgeSet.has(item.edge.id)
        const packetKind = simulation.edgePacketKinds[item.edge.id] ?? 'request'
        const travelSec = simulation.edgeTravelDurationSec[item.edge.id] ?? 1.25
        renderTube(item.edge, pts, isSelected, isHovered, isFlowActive, packetKind, travelSec)
      }
    }
  }, [
    edges,
    nodeById,
    selection,
    hoveredEdgeId,
    activeEdgeSet,
    sceneStyle,
    simulation.edgePacketKinds,
    simulation.edgeTravelDurationSec,
  ])

  const setCameraPreset = (preset: 'iso' | 'front' | 'top') => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    const t = controls.target.clone()
    if (preset === 'top') {
      camera.position.set(t.x, 31, t.z + 0.01)
    } else if (preset === 'front') {
      camera.position.set(t.x, 12, t.z + 24)
    } else {
      camera.position.set(t.x + 12, 17, t.z + 19)
    }
    controls.update()
  }

  const zoomCamera = (factor: number) => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    const offset = camera.position.clone().sub(controls.target)
    const nextLen = Math.min(68, Math.max(8, offset.length() * factor))
    offset.setLength(nextLen)
    camera.position.copy(controls.target).add(offset)
    controls.update()
  }

  return (
    <main className="relative flex min-h-[440px] flex-1 flex-col overflow-hidden bg-background">
      {/* Top HUD: Unified Telemetry Bar + Grouped Playback & Action Tools */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-start justify-between gap-2.5">
        <div className="pointer-events-auto flex flex-wrap items-center divide-x divide-border/70 rounded-xl border border-border/80 bg-card/88 shadow-xs backdrop-blur-md">
          <div className="flex items-center gap-2 px-3 py-1.5">
            <div className="flex size-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Activity className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[8.5px] tracking-wider text-muted-foreground uppercase">
                Latency (p50 / p95)
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {simulation.estimatedLatencyMs} ms{' '}
                <span className="text-[10px] font-normal text-muted-foreground">
                  / {simulation.p95LatencyMs}ms
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5">
            <div className="flex size-6 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Zap className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[8.5px] tracking-wider text-muted-foreground uppercase">
                Cache Hit
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {simulation.cacheHitRatePct}%
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 px-3 py-1.5 sm:flex">
            <div className="flex size-6 items-center justify-center rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Database className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[8.5px] tracking-wider text-muted-foreground uppercase">
                Modules
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {nodes.length}
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 px-3 py-1.5 md:flex">
            <div
              className={cn(
                'flex size-6 items-center justify-center rounded-md',
                simulation.bottleneckCount > 0
                  ? 'bg-destructive/15 text-destructive'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
              )}
            >
              <AlertTriangle className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[8.5px] tracking-wider text-muted-foreground uppercase">
                Score · {simulation.optimizationScore}/100
              </div>
              <div
                className={cn(
                  'font-mono text-xs font-semibold',
                  simulation.bottleneckCount > 0
                    ? 'text-destructive'
                    : 'text-emerald-600 dark:text-emerald-400',
                )}
              >
                {simulation.bottleneckCount > 0
                  ? `${simulation.bottleneckCount} bottleneck`
                  : 'Optimized'}
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <TrafficLoadControl trafficRps={trafficRps} onTrafficChange={onTrafficChange} />

          {/* Playback capsule */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/88 p-1 shadow-xs backdrop-blur-md">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onReplaySim}
              disabled={simulation.steps.length === 0}
              className="h-7 gap-1 rounded-lg px-2 font-mono text-[11px]"
            >
              <RotateCcw className="size-3" />
              Replay
            </Button>
            <Button
              type="button"
              size="xs"
              variant={isPlaying ? 'secondary' : 'default'}
              onClick={onTogglePlay}
              disabled={simulation.steps.length === 0}
              className="h-7 gap-1 rounded-lg px-2.5 font-mono text-[11px]"
            >
              {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
              {isPlaying ? 'Pause' : 'Play'}
            </Button>
            <div className="mx-0.5 h-4 w-px bg-border" />
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={onStepPrev}
              disabled={simulation.steps.length === 0}
              aria-label="Previous step"
              className="size-7 rounded-lg"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={onStepNext}
              disabled={simulation.steps.length === 0}
              aria-label="Next step"
              className="size-7 rounded-lg"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>

          {/* 3D Action capsule */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/88 p-1 shadow-xs backdrop-blur-md">
            <Button
              type="button"
              size="xs"
              variant={connectMode ? 'default' : 'ghost'}
              onClick={() => {
                setConnectMode((m) => !m)
                setConnectSourceId(null)
              }}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
            >
              <Link2 className="size-3.5" />
              {connectMode ? (connectSourceId ? 'Pick target...' : 'Pick source') : 'Connect'}
            </Button>
            <Button
              type="button"
              size="xs"
              variant={snapToGrid ? 'secondary' : 'ghost'}
              onClick={() => setSnapToGrid((s) => !s)}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
            >
              <Magnet className="size-3.5" />
              Snap
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() =>
                centerCameraOn(selection?.kind === 'node' ? selection.id : null)
              }
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title={selection?.kind === 'node' ? 'Center selected component' : 'Center diagram'}
            >
              <LocateFixed className="size-3.5" />
              <span className="hidden sm:inline">Center</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onCreateGroupFromSelection}
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Create a group zone (Shift+click nodes first to multi-select)"
            >
              <Layers className="size-3.5" />
              <span className="hidden sm:inline">
                {multiSelectedIds.length > 0 ? `Group (${multiSelectedIds.length})` : 'Group'}
              </span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant={isAreaDrawMode ? 'default' : 'ghost'}
              onClick={() => onToggleAreaDrawMode()}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Draw a group area on the 3D ground plane (G)"
            >
              <SquareDashed className="size-3.5" />
              <span className="hidden sm:inline">Area</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onAutoLayout}
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">Tidy</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Right Floating 3D Camera & Scene Style Dock */}
<<<<<<< HEAD:src/features/system-design/canvas/components/Canvas3D.tsx
      <div className="pointer-events-none absolute right-3 bottom-16 z-20 flex flex-col items-end gap-2">
        <Card className="pointer-events-auto flex-row items-center gap-0 rounded-xl border border-border/80 bg-card/88 p-1 shadow-xs backdrop-blur-md">
          <ToggleGroup
            aria-label="3D scene style"
            size="sm"
            spacing={0}
            value={[sceneStyle]}
            onValueChange={(vals) => {
              const next = vals[vals.length - 1] as SceneStyleId | undefined
              if (next) onChangeSceneStyle(next)
            }}
          >
            {(
              [
                { id: 'studio', label: 'Studio', dot: 'bg-amber-100 border-amber-400' },
                { id: 'cyber', label: 'Dark', dot: 'bg-slate-900 border-sky-400' },
                { id: 'blueprint', label: 'Blueprint', dot: 'bg-blue-700 border-blue-300' },
              ] as Array<{ id: SceneStyleId; label: string; dot: string }>
            ).map((theme) => (
              <ToggleGroupItem
                key={theme.id}
                value={theme.id}
                className="h-7 gap-1.5 rounded-lg px-2 text-[10.5px]"
              >
                <span className={cn('size-2 rounded-full border', theme.dot)} />
                {theme.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Card>
=======
      <div className="pointer-events-none absolute right-3 bottom-3 z-20 flex flex-col items-end gap-2">
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-border/80 bg-card/88 p-1 shadow-xs backdrop-blur-md">
          {(
            [
              { id: 'studio', label: 'Studio', dot: 'bg-amber-100 border-amber-400' },
              { id: 'cyber', label: 'Dark', dot: 'bg-slate-900 border-sky-400' },
              { id: 'blueprint', label: 'Blueprint', dot: 'bg-blue-700 border-blue-300' },
            ] as Array<{ id: SceneStyleId; label: string; dot: string }>
          ).map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChangeSceneStyle(theme.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10.5px] font-medium transition-colors',
                sceneStyle === theme.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className={cn('size-2 rounded-full border', theme.dot)} />
              {theme.label}
            </button>
          ))}
        </div>
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/Canvas3D.tsx

        <Card className="pointer-events-auto flex-row items-center gap-0.5 rounded-xl border border-border/80 bg-card/88 p-1 shadow-xs backdrop-blur-md">
          <span className="inline-flex items-center gap-1 px-1.5 font-mono text-[9.5px] text-muted-foreground">
            <Box className="size-3" />
            Cam
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setCameraPreset('iso')}
            className="h-7 rounded-lg px-2 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            Iso
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setCameraPreset('front')}
            className="h-7 rounded-lg px-2 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            Front
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setCameraPreset('top')}
            className="h-7 rounded-lg px-2 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            Top
          </Button>
          <Separator orientation="vertical" className="mx-0.5 h-4" />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => zoomCamera(1.2)}
            aria-label="Zoom out"
            className="size-7 rounded-lg"
          >
            <Minus className="size-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => zoomCamera(0.82)}
            aria-label="Zoom in"
            className="size-7 rounded-lg"
          >
            <Plus className="size-3" />
          </Button>
        </Card>
      </div>

      {/* 3D WebGL Plane Stage + Projected HTML Labels */}
      <div
        className={cn(
          'relative flex-1 overflow-hidden transition-all',
          isDragOver && 'ring-2 ring-inset ring-primary',
        )}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-design-module')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
            setIsDragOver(true)
          }
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          setIsDragOver(false)
          const rawType = e.dataTransfer.getData('application/x-design-module') as ModuleType
          if (!rawType) return
          e.preventDefault()
          const hit = raycastGround(e.clientX, e.clientY)
          if (hit) {
            const wx = snapToGrid ? Math.round(hit.x / 1.2) * 1.2 : hit.x
            const wz = snapToGrid ? Math.round(hit.z / 1.2) * 1.2 : hit.z
            const pos2d = to2DCoords(wx, wz)
            onDropNewNode(rawType, pos2d.x, pos2d.y)
          } else {
            const center = viewportCenterRef.current()
            onDropNewNode(rawType, center.x, center.y)
          }
        }}
      >
        <div ref={containerRef} className="size-full" />

        {/* Multi-select Group Action Bar */}
        {multiSelectedIds.length > 0 && (
          <div
            data-canvas-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto absolute top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-indigo-500/40 bg-card/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md"
          >
            <span className="font-medium text-foreground">
              {multiSelectedIds.length} component{multiSelectedIds.length > 1 ? 's' : ''} selected
            </span>
            <Button
              type="button"
              size="xs"
              className="h-6 gap-1 px-2.5 text-[11px]"
              onClick={onCreateGroupFromSelection}
            >
              <Layers className="size-3" />
              Group selection
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="h-6 px-2 text-[11px]"
              onClick={onClearMultiSelect}
            >
              Clear
            </Button>
          </div>
        )}

        {/* Projected 3D Labels Overlay */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {groups.map((group) => {
            const theme = GROUP_COLOR_META[group.color]
            const isSelected = selection?.kind === 'group' && selection.id === group.id
            const memberCount = group.nodeIds.filter((id) => nodeById.has(id)).length
            if (memberCount === 0 && !group.bounds) return null
            return (
              <div
                key={group.id}
                ref={(el) => {
                  if (el) groupLabelRefs.current.set(group.id, el)
                  else groupLabelRefs.current.delete(group.id)
                }}
                style={{ left: 0, top: 0, opacity: 0 }}
                className="pointer-events-auto absolute will-change-transform"
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    if (e.button !== 0) return
                    e.stopPropagation()
                    const controls = controlsRef.current
                    if (controls) controls.enabled = false
                    let lastPt = raycastGround(e.clientX, e.clientY)
                    const onMove = (ev: PointerEvent) => {
                      const nextPt = raycastGround(ev.clientX, ev.clientY)
                      if (lastPt && nextPt) {
                        const prev2d = to2DCoords(lastPt.x, lastPt.z)
                        const next2d = to2DCoords(nextPt.x, nextPt.z)
                        const dx = next2d.x - prev2d.x
                        const dy = next2d.y - prev2d.y
                        if (dx !== 0 || dy !== 0) {
                          onMoveGroup(group.id, dx, dy)
                          lastPt = nextPt
                        }
                      }
                    }
                    const onUp = () => {
                      if (controls) controls.enabled = true
                      window.removeEventListener('pointermove', onMove)
                      window.removeEventListener('pointerup', onUp)
                    }
                    window.addEventListener('pointermove', onMove)
                    window.addEventListener('pointerup', onUp)
                  }}
                  onClick={() => onSelect({ kind: 'group', id: group.id })}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onSelect({ kind: 'group', id: group.id })
                    onOpenContextMenu({
                      clientX: e.clientX,
                      clientY: e.clientY,
                      target: { kind: 'group', id: group.id },
                    })
                  }}
                  title="Drag to move entire group · Click to edit group"
                  className={cn(
                    'inline-flex cursor-grab items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold shadow-xs backdrop-blur-md active:cursor-grabbing',
                    theme.pillClass,
                    isSelected && 'ring-2 ring-indigo-500/40',
                  )}
                >
                  <Layers className="size-3" />
                  <span>{group.name}</span>
                  <span className="opacity-75">({memberCount})</span>
                </button>
              </div>
            )
          })}
          {nodes.map((node) => {
            const meta = MODULE_MAP[node.type]
            const isSelected = selection?.kind === 'node' && selection.id === node.id
            const telemetry = simulation.nodeTelemetry[node.id]
            return (
              <div
                key={node.id}
                ref={(el) => {
                  if (el) nodeLabelRefs.current.set(node.id, el)
                  else nodeLabelRefs.current.delete(node.id)
                }}
                style={{ left: 0, top: 0, opacity: 0 }}
                className="pointer-events-auto absolute will-change-transform"
              >
                <div
                  className="group flex items-center gap-1"
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
                >
                  <div
                    onClick={() => {
                      if (connectMode) {
                        if (!connectSourceId) {
                          setConnectSourceId(node.id)
                        } else if (connectSourceId !== node.id) {
                          onCreateEdge(connectSourceId, node.id)
                          setConnectSourceId(null)
                        } else {
                          setConnectSourceId(null)
                        }
                      } else {
                        onSelect({ kind: 'node', id: node.id })
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onSelect({ kind: 'node', id: node.id })
                      onOpenContextMenu({
                        clientX: e.clientX,
                        clientY: e.clientY,
                        target: { kind: 'node', id: node.id },
                      })
                    }}
                    onDoubleClick={() => centerCameraOn(node.id)}
                    className={cn(
                      'flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold shadow-sm backdrop-blur-md transition-all',
                      isSelected
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-indigo-500/25'
                        : connectSourceId === node.id
                          ? 'border-sky-500 bg-sky-600 text-white'
                          : 'border-border/80 bg-card/90 text-foreground hover:border-indigo-500/70',
                    )}
                  >
                    {telemetry && telemetry.health !== 'healthy' && (
                      <span
                        title={telemetry.reason}
                        className={cn(
                          'size-1.5 rounded-full',
                          telemetry.health === 'bottleneck'
                            ? 'bg-destructive animate-pulse'
                            : 'bg-amber-500',
                        )}
                      />
                    )}
                    <span
                      className={cn(
                        'flex size-4.5 shrink-0 items-center justify-center rounded-md',
                        isSelected || connectSourceId === node.id
                          ? 'bg-white/20 text-white'
                          : meta.badgeClass,
                      )}
                    >
                      <ModuleSvgIcon type={node.type} className="size-3" />
                    </span>
                    <span className="max-w-32 truncate">{node.name}</span>
                    <span className="rounded bg-foreground/8 px-1 py-0 text-[8.5px] opacity-75">
                      {node.config ? summarizeNodeConfig(node) : meta.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    title={`Connect from ${node.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setConnectMode(true)
                      setConnectSourceId(node.id)
                      onSelect({ kind: 'node', id: node.id })
                    }}
                    className={cn(
                      'flex size-5 items-center justify-center rounded-full border border-indigo-600 bg-white text-indigo-600 shadow-xs transition-all hover:scale-110 hover:bg-indigo-600 hover:text-white',
                      isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                    )}
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
              </div>
            )
          })}

          {edges.map((edge) => {
            const isSelected = selection?.kind === 'edge' && selection.id === edge.id
            const isHovered = hoveredEdgeId === edge.id
            const isFlowActive = activeEdgeSet.has(edge.id)
            if (!edge.label && !isSelected && !isHovered) return null
            return (
              <div
                key={edge.id}
                ref={(el) => {
                  if (el) edgeLabelRefs.current.set(edge.id, el)
                  else edgeLabelRefs.current.delete(edge.id)
                }}
                style={{ left: 0, top: 0, opacity: 0 }}
                className="pointer-events-auto absolute flex items-center gap-1 will-change-transform"
              >
                {edge.label && (
                  <button
                    type="button"
                    onClick={() => onSelect({ kind: 'edge', id: edge.id })}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onSelect({ kind: 'edge', id: edge.id })
                      onOpenContextMenu({
                        clientX: e.clientX,
                        clientY: e.clientY,
                        target: { kind: 'edge', id: edge.id },
                      })
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      onUpdateEdge(edge.id, { waypoint: undefined, routeBend: undefined })
                    }}
                    title="Click to inspect · Drag 3D wire to reroute · Double-click to reset"
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium shadow-xs backdrop-blur-md transition-colors',
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : isFlowActive
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'border-border/80 bg-card/92 text-foreground hover:border-indigo-500',
                    )}
                  >
                    {(edge.waypoint || edge.routeBend === 'flip') && (
                      <span className="size-1.5 rounded-full bg-indigo-400" />
                    )}
                    {edge.label}
                  </button>
                )}
                {(isSelected || isHovered) && (
                  <button
                    type="button"
                    title="Branch & split from this connector's source"
                    onClick={() => {
                      setConnectMode(true)
                      setConnectSourceId(edge.from)
                    }}
                    className="flex size-5 items-center justify-center rounded-full border border-indigo-600 bg-white text-indigo-600 shadow-xs hover:bg-indigo-600 hover:text-white"
                  >
                    <Plus className="size-3" />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
            <div
              data-canvas-ui="true"
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto max-w-sm rounded-xl border border-dashed border-border bg-card/85 p-5 text-center backdrop-blur-xs"
            >
              <p className="text-sm font-medium text-foreground">3D Orbit Plane is empty</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Drag 3D components from the left dock onto the plane, or generate an architecture
                by choosing Low, Mid, or High Level in AI Prompt.
              </p>
              {onOpenArchitect && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenArchitect}
                  className="mt-3 font-mono text-xs"
                >
                  Open AI Prompt
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hover Info Card for 3D board nodes */}
      {hoveredNodeId && !connectMode && nodeById.get(hoveredNodeId) && (
<<<<<<< HEAD:src/features/system-design/canvas/components/Canvas3D.tsx
        <div className="pointer-events-none absolute bottom-16 left-3 z-30 w-72">
=======
        <div className="pointer-events-none absolute bottom-3 left-3 z-30 w-72 sm:left-17">
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/Canvas3D.tsx
          <ModuleInfoCard
            type={nodeById.get(hoveredNodeId)!.type}
            node={nodeById.get(hoveredNodeId)!}
            healthNote={simulation.nodeTelemetry[hoveredNodeId]}
            hint="Click to inspect · Press H for full guide"
          />
        </div>
      )}

<<<<<<< HEAD:src/features/system-design/canvas/components/Canvas3D.tsx
      {/* Floating Bottom Grid Legend + Step Capsule */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-end justify-between gap-2">
        <PacketLegend />

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-2 shadow-xs backdrop-blur-md">
          <p className="max-w-[320px] truncate font-mono text-[11px] text-muted-foreground lg:max-w-[440px]">
            {currentStep ? (
              <>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {currentStep.index + 1}/{simulation.steps.length}:{' '}
                </span>
                <span className="text-foreground">{currentStep.description}</span>
              </>
            ) : (
              simulation.insight
            )}
          </p>
        </div>
      </div>
=======
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/Canvas3D.tsx
    </main>
  )
}
