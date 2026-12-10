import * as THREE from 'three'
import type { ModuleType } from '@/features/system-design/types'

export type SceneStyleId = 'studio' | 'cyber' | 'blueprint'

export interface SceneStyleConfig {
  id: SceneStyleId
  label: string
  bgHex: number
  planeHex: number
  gridPrimaryHex: number
  gridSecondaryHex: number
  baseHex: number
  baseEdgeHex: number
  wireHex: number
}

export const SCENE_STYLES: Record<SceneStyleId, SceneStyleConfig> = {
  studio: {
    id: 'studio',
    label: 'Clean Studio',
    bgHex: 0xfbf9f5,
    planeHex: 0xf6f2ea,
    gridPrimaryHex: 0xd8cfbe,
    gridSecondaryHex: 0xe9e3d7,
    baseHex: 0xffffff,
    baseEdgeHex: 0x64748b,
    wireHex: 0x334155,
  },
  cyber: {
    id: 'cyber',
    label: 'Neon Dark',
    bgHex: 0x0f172a,
    planeHex: 0x162036,
    gridPrimaryHex: 0x263552,
    gridSecondaryHex: 0x1d2942,
    baseHex: 0x24324c,
    baseEdgeHex: 0x38bdf8,
    wireHex: 0x60a5fa,
  },
  blueprint: {
    id: 'blueprint',
    label: 'CAD Blueprint',
    bgHex: 0x112a5c,
    planeHex: 0x163570,
    gridPrimaryHex: 0x2e64bf,
    gridSecondaryHex: 0x204b96,
    baseHex: 0x1d468f,
    baseEdgeHex: 0x93c5fd,
    wireHex: 0x93c5fd,
  },
}

const MODULE_COLORS: Record<ModuleType, { main: number; accent: number }> = {
  client: { main: 0x0ea5e9, accent: 0x7dd3fc },
  dns: { main: 0x0891b2, accent: 0x67e8f9 },
  cdn: { main: 0x06b6d4, accent: 0x67e8f9 },
  firewall: { main: 0xef4444, accent: 0xfca5a5 },
  reverse_proxy: { main: 0x10b981, accent: 0x6ee7b7 },
  load_balancer: { main: 0x14b8a6, accent: 0x5eead4 },
  api_gateway: { main: 0x6366f1, accent: 0xa5b4fc },
  auth: { main: 0xf59e0b, accent: 0xfcd34d },
  graphql_api: { main: 0xe11d48, accent: 0xfda4af },
  service: { main: 0x8b5cf6, accent: 0xc4b5fd },
  service_mesh: { main: 0x0891b2, accent: 0x67e8f9 },
  websocket: { main: 0xd946ef, accent: 0xf5d0fe },
  worker: { main: 0xd97706, accent: 0xfde68a },
  cache: { main: 0xeab308, accent: 0xfef08a },
  queue: { main: 0xf97316, accent: 0xfdba74 },
  event_stream: { main: 0xea580c, accent: 0xfed7aa },
  search: { main: 0xec4899, accent: 0xf9a8d4 },
  payment_gateway: { main: 0x059669, accent: 0xa7f3d0 },
  notifications: { main: 0xf43f5e, accent: 0xfda4af },
  database: { main: 0x10b981, accent: 0x6ee7b7 },
  postgres_sql: { main: 0x0284c7, accent: 0x7dd3fc },
  mongodb_nosql: { main: 0x16a34a, accent: 0x86efac },
  timeseries_db: { main: 0x0d9488, accent: 0x5eead4 },
  graph_db: { main: 0x4f46e5, accent: 0xa5b4fc },
  vector_db: { main: 0x9333ea, accent: 0xd8b4fe },
  data_warehouse: { main: 0x2563eb, accent: 0x93c5fd },
  object_storage: { main: 0x84cc16, accent: 0xbef264 },
  secrets_vault: { main: 0xb45309, accent: 0xfde68a },
  feature_flags: { main: 0x7c3aed, accent: 0xc4b5fd },
  audit_log: { main: 0x475569, accent: 0xcbd5e1 },
  monitoring: { main: 0x64748b, accent: 0x94a3b8 },
  aws_lambda: { main: 0xf97316, accent: 0xfed7aa },
  aws_ec2: { main: 0xea580c, accent: 0xfdba74 },
  aws_ecs: { main: 0xf59e0b, accent: 0xfef3c7 },
  aws_eks: { main: 0x2563eb, accent: 0x93c5fd },
  aws_s3: { main: 0xef4444, accent: 0xfca5a5 },
  aws_rds: { main: 0x2563eb, accent: 0x93c5fd },
  aws_dynamodb: { main: 0x4338ca, accent: 0xa5b4fc },
  aws_redshift: { main: 0x4f46e5, accent: 0xa5b4fc },
  aws_elasticache: { main: 0xf43f5e, accent: 0xfda4af },
  aws_sqs_sns: { main: 0xc026d3, accent: 0xf0abfc },
  aws_kinesis: { main: 0x9333ea, accent: 0xe9d5ff },
  aws_eventbridge: { main: 0xdb2777, accent: 0xf9a8d4 },
  aws_step_functions: { main: 0xa21caf, accent: 0xf0abfc },
  aws_api_gateway: { main: 0x7c3aed, accent: 0xc4b5fd },
  aws_alb: { main: 0x0d9488, accent: 0x5eead4 },
  aws_route53: { main: 0x0891b2, accent: 0x67e8f9 },
  aws_cognito: { main: 0xd97706, accent: 0xfde68a },
  aws_waf: { main: 0xdc2626, accent: 0xfca5a5 },
  aws_secrets_manager: { main: 0xb45309, accent: 0xfde68a },
  aws_cloudwatch: { main: 0xe11d48, accent: 0xfda4af },
  aws_cloudfront: { main: 0x7e22ce, accent: 0xd8b4fe },
  aws_vpc: { main: 0x059669, accent: 0x6ee7b7 },
  rate_limiter: { main: 0xf59e0b, accent: 0xfef08a },
  cdc_connector: { main: 0x10b981, accent: 0x6ee7b7 },
  distributed_lock: { main: 0x57534e, accent: 0xd6d3d1 },
  dlq: { main: 0xdc2626, accent: 0xfca5a5 },
  etl_pipeline: { main: 0x06b6d4, accent: 0xa5f3fc },
  kafka_broker: { main: 0x334155, accent: 0x94a3b8 },
  rabbitmq_broker: { main: 0xea580c, accent: 0xfdba74 },
  grpc_gateway: { main: 0x0891b2, accent: 0x67e8f9 },
  circuit_breaker: { main: 0x059669, accent: 0x6ee7b7 },
  cdn_edge_worker: { main: 0xd97706, accent: 0xfde68a },
  blob_cdn_origin: { main: 0x9333ea, accent: 0xd8b4fe },
  prometheus_grafana: { main: 0xf97316, accent: 0xfed7aa },
  opentelemetry_collector: { main: 0x0284c7, accent: 0x7dd3fc },
  nginx_ingress: { main: 0x16a34a, accent: 0x86efac },
  llm_gateway: { main: 0x7c3aed, accent: 0xc4b5fd },
  rag_indexer: { main: 0x0d9488, accent: 0x5eead4 },
  docker: { main: 0x0284c7, accent: 0x7dd3fc },
  kubernetes: { main: 0x1d4ed8, accent: 0x93c5fd },
  terraform: { main: 0x7c3aed, accent: 0xc4b5fd },
  cicd: { main: 0x0d9488, accent: 0x5eead4 },
  n8n: { main: 0xf43f5e, accent: 0xfda4af },
  zapier_make: { main: 0xf97316, accent: 0xfed7aa },
  airflow_etl: { main: 0x14b8a6, accent: 0x99f6e4 },
  temporal_workflow: { main: 0x4338ca, accent: 0xa5b4fc },
  rpa_bot: { main: 0x9333ea, accent: 0xe9d5ff },
  webhook: { main: 0x0891b2, accent: 0x67e8f9 },
  cron: { main: 0xd97706, accent: 0xfde68a },
  ai_agent: { main: 0x10b981, accent: 0x818cf8 },
}

export const WORLD_SCALE = 0.024
export const ORIGIN_2D_X = 640
export const ORIGIN_2D_Y = 340
export const NODE_RADIUS_3D = 1.45

export function toWorldCoords(x2d: number, y2d: number): { x: number; z: number } {
  return {
    x: (x2d - ORIGIN_2D_X) * WORLD_SCALE,
    z: (y2d - ORIGIN_2D_Y) * WORLD_SCALE,
  }
}

export function to2DCoords(worldX: number, worldZ: number): { x: number; y: number } {
  return {
    x: Math.round(worldX / WORLD_SCALE + ORIGIN_2D_X),
    y: Math.round(worldZ / WORLD_SCALE + ORIGIN_2D_Y),
  }
}

function makeMat(
  color: number,
  options?: {
    roughness?: number
    metalness?: number
    emissive?: number
    emissiveIntensity?: number
    transparent?: boolean
    opacity?: number
  },
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options?.roughness ?? 0.3,
    metalness: options?.metalness ?? 0.22,
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  })
}

/**
 * High-poly chamfered / rounded rectangular prism centered at origin.
 */
function createBeveledBoxGeo(
  width: number,
  height: number,
  depth: number,
  cornerRadius = 0.07,
  bevelSize = 0.03,
): THREE.BufferGeometry {
  const w = Math.max(0.08, width - bevelSize * 2)
  const d = Math.max(0.08, depth - bevelSize * 2)
  const r = Math.min(cornerRadius, w * 0.4, d * 0.4)
  const hw = w / 2
  const hd = d / 2

  const shape = new THREE.Shape()
  shape.moveTo(-hw + r, -hd)
  shape.lineTo(hw - r, -hd)
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r)
  shape.lineTo(hw, hd - r)
  shape.quadraticCurveTo(hw, hd, hw - r, hd)
  shape.lineTo(-hw + r, hd)
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r)
  shape.lineTo(-hw, -hd + r)
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd)

  const extrudeDepth = Math.max(0.02, height - bevelSize * 2)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 10,
  })
  geo.rotateX(-Math.PI / 2)
  geo.center()
  return geo
}

/**
 * High-poly beveled rounded hexagon pedestal base.
 */
function createBeveledHexGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6
    pts.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius))
  }

  const shape = new THREE.Shape()
  const roundFactor = 0.14
  for (let i = 0; i < 6; i++) {
    const prev = pts[(i + 5) % 6]
    const curr = pts[i]
    const next = pts[(i + 1) % 6]
    const p1 = curr.clone().lerp(prev, roundFactor)
    const p2 = curr.clone().lerp(next, roundFactor)
    if (i === 0) shape.moveTo(p1.x, p1.y)
    else shape.lineTo(p1.x, p1.y)
    shape.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, height - 0.05),
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.025,
    curveSegments: 12,
  })
  geo.rotateX(-Math.PI / 2)
  geo.center()
  return geo
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })
}

/**
 * Builds high-poly, beveled procedural 3D architectural models for every ModuleType.
 */
export function buildModuleMesh3D(
  type: ModuleType,
  nodeId: string,
  styleId: SceneStyleId,
): THREE.Group {
  const style = SCENE_STYLES[styleId]
  const palette = MODULE_COLORS[type]
  const group = new THREE.Group()
  group.userData = { nodeId }

  // High-poly chamfered hexagonal base plinth
  const baseGeo = createBeveledHexGeo(1.22, 0.16)
  const baseMat = makeMat(style.baseHex, { roughness: 0.42, metalness: 0.14 })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.position.y = 0.08
  base.userData = { nodeId }
  group.add(base)

  // Recessed glowing collar under plinth rim
  const rimGeo = new THREE.RingGeometry(1.25, 1.32, 48)
  const rimMat = makeMat(palette.main, {
    emissive: palette.main,
    emissiveIntensity: styleId === 'cyber' ? 0.38 : 0.1,
    roughness: 0.28,
  })
  const rim = new THREE.Mesh(rimGeo, rimMat)
  rim.rotation.x = -Math.PI / 2
  rim.position.y = 0.012
  group.add(rim)

  const body = new THREE.Group()
  body.position.y = 0.16

  const mainMat = makeMat(palette.main, { roughness: 0.24, metalness: 0.22 })
  const accentMat = makeMat(palette.accent, {
    emissive: palette.main,
    emissiveIntensity: styleId === 'cyber' ? 0.42 : 0.16,
    roughness: 0.18,
    metalness: 0.18,
  })
  const trimMat = makeMat(styleId === 'studio' ? 0x475569 : 0x334155, {
    roughness: 0.3,
    metalness: 0.35,
  })
  const glassMat = makeMat(0xf8fafc, {
    roughness: 0.1,
    metalness: 0.12,
    transparent: true,
    opacity: 0.85,
  })

  switch (type) {
    case 'client': {
      // Sculpted ultrabook + curved bezel display + mini floating mobile handset
      const deck = new THREE.Mesh(createBeveledBoxGeo(1.26, 0.1, 0.84, 0.08, 0.025), trimMat)
      deck.position.set(-0.08, 0.05, 0.14)
      const trackpad = new THREE.Mesh(createBeveledBoxGeo(0.42, 0.02, 0.24, 0.04, 0.01), glassMat)
      trackpad.position.set(-0.08, 0.1, 0.32)

      const lid = new THREE.Mesh(createBeveledBoxGeo(1.24, 0.84, 0.08, 0.07, 0.025), mainMat)
      lid.position.set(-0.08, 0.48, -0.26)
      lid.rotation.x = -0.18
      const screen = new THREE.Mesh(createBeveledBoxGeo(1.08, 0.68, 0.03, 0.04, 0.01), accentMat)
      screen.position.set(-0.08, 0.48, -0.22)
      screen.rotation.x = -0.18

      const phone = new THREE.Mesh(createBeveledBoxGeo(0.32, 0.62, 0.06, 0.05, 0.015), trimMat)
      phone.position.set(0.68, 0.34, 0.26)
      phone.rotation.y = -0.35
      const phoneGlass = new THREE.Mesh(createBeveledBoxGeo(0.26, 0.52, 0.02, 0.03, 0.008), accentMat)
      phoneGlass.position.set(0.66, 0.34, 0.29)
      phoneGlass.rotation.y = -0.35

      body.add(deck, trackpad, lid, screen, phone, phoneGlass)
      break
    }

    case 'dns':
    case 'aws_route53': {
      // Multi-ring gyroscopic DNS globe on tapered pedestal
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.42, 40), trimMat)
      ped.position.y = 0.21
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 20, 48), accentMat)
      collar.rotation.x = Math.PI / 2
      collar.position.y = 0.42
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.34, 36, 28), mainMat)
      sphere.position.y = 0.84
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 20, 64), accentMat)
      ringA.position.y = 0.84
      ringA.rotation.x = Math.PI / 2.2
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 18, 56), mainMat)
      ringB.position.y = 0.84
      ringB.rotation.set(Math.PI / 3, Math.PI / 4, 0)
      body.add(ped, collar, sphere, ringA, ringB)
      break
    }

    case 'cdn':
    case 'cdn_edge_worker': {
      // Smooth subdivided edge globe + 3 intersecting orbital satellites
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 0.3, 40), trimMat)
      stand.position.y = 0.15
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 2), mainMat)
      globe.position.y = 0.74
      const eq = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.04, 20, 64), accentMat)
      eq.position.y = 0.74
      eq.rotation.x = Math.PI / 3
      const orb2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 18, 64), glassMat)
      orb2.position.y = 0.74
      orb2.rotation.set(-Math.PI / 4, Math.PI / 3, 0)
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), accentMat)
      sat.position.set(0.68, 0.94, 0.32)
      body.add(stand, globe, eq, orb2, sat)
      break
    }

    case 'firewall':
    case 'aws_waf':
    case 'circuit_breaker':
    case 'rate_limiter': {
      // Curved chamfered fortress shield barrier with active laser aperture
      const wall = new THREE.Mesh(createBeveledBoxGeo(1.42, 0.88, 0.34, 0.09, 0.03), mainMat)
      wall.position.y = 0.44
      const crest = new THREE.Mesh(createBeveledBoxGeo(1.48, 0.16, 0.4, 0.07, 0.025), accentMat)
      crest.position.y = 0.94
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 32), trimMat)
      core.rotation.x = Math.PI / 2
      core.position.y = 0.48
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 18, 40), accentMat)
      lens.position.set(0, 0.48, 0.2)
      body.add(wall, crest, core, lens)
      break
    }

    case 'reverse_proxy':
    case 'nginx_ingress':
    case 'load_balancer':
    case 'aws_alb': {
      // Sculpted twin-turbine traffic distributor with curved manifold ring
      const baseHub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.34, 48), trimMat)
      baseHub.position.y = 0.17
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), mainMat)
      core.position.y = 0.68
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.055, 22, 56), accentMat)
      halo.rotation.x = Math.PI / 2
      halo.position.y = 0.68
      const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 32), accentMat)
      podL.position.set(-0.62, 0.44, 0)
      const podR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 32), accentMat)
      podR.position.set(0.62, 0.44, 0)
      body.add(baseHub, core, halo, podL, podR)
      break
    }

    case 'api_gateway':
    case 'grpc_gateway':
    case 'llm_gateway':
    case 'aws_api_gateway': {
      // High-poly triumphal portal arch + chamfered columns + energy curtain
      const plinth = new THREE.Mesh(createBeveledBoxGeo(1.5, 0.12, 0.64, 0.08, 0.025), trimMat)
      plinth.position.y = 0.06
      const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.0, 32), mainMat)
      colL.position.set(-0.52, 0.58, 0)
      const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.0, 32), mainMat)
      colR.position.set(0.52, 0.58, 0)
      const lintel = new THREE.Mesh(createBeveledBoxGeo(1.5, 0.24, 0.52, 0.1, 0.03), mainMat)
      lintel.position.set(0, 1.14, 0)
      const beam = new THREE.Mesh(createBeveledBoxGeo(0.76, 0.82, 0.08, 0.04, 0.015), accentMat)
      beam.position.set(0, 0.54, 0)
      body.add(plinth, colL, colR, lintel, beam)
      break
    }

    case 'auth':
    case 'aws_cognito': {
      // Rounded armored padlock + chamfered biometric core
      const vault = new THREE.Mesh(createBeveledBoxGeo(1.04, 0.96, 0.44, 0.12, 0.035), mainMat)
      vault.position.y = 0.5
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 22, 48, Math.PI), trimMat)
      shackle.position.set(0, 0.96, 0)
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 36), accentMat)
      dial.rotation.x = Math.PI / 2
      dial.position.set(0, 0.5, 0.22)
      const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 24), trimMat)
      keyhole.rotation.x = Math.PI / 2
      keyhole.position.set(0, 0.5, 0.24)
      body.add(vault, shackle, dial, keyhole)
      break
    }

    case 'service': {
      // Multi-blade rounded blade server chassis with bevelled fins & status rings
      const frame = new THREE.Mesh(createBeveledBoxGeo(1.04, 1.24, 0.92, 0.1, 0.035), trimMat)
      frame.position.y = 0.62
      body.add(frame)
      for (let i = 0; i < 3; i++) {
        const tray = new THREE.Mesh(createBeveledBoxGeo(0.88, 0.24, 0.96, 0.06, 0.02), mainMat)
        tray.position.y = 0.26 + i * 0.36
        const led = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 20), accentMat)
        led.rotation.x = Math.PI / 2
        led.position.set(-0.28, 0.26 + i * 0.36, 0.47)
        const vent = new THREE.Mesh(createBeveledBoxGeo(0.44, 0.06, 0.04, 0.02, 0.01), accentMat)
        vent.position.set(0.1, 0.26 + i * 0.36, 0.49)
        body.add(tray, led, vent)
      }
      break
    }

    case 'websocket': {
      // Broadcast spire with 3 stacked harmonic ripple tori
      const baseDish = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.24, 48), trimMat)
      baseDish.position.y = 0.12
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.92, 32), trimMat)
      mast.position.y = 0.58
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), mainMat)
      emitter.position.y = 1.12
      const wave1 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 18, 48), accentMat)
      wave1.rotation.x = Math.PI / 2
      wave1.position.y = 1.12
      const wave2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 16, 56), mainMat)
      wave2.rotation.x = Math.PI / 2
      wave2.position.y = 1.12
      body.add(baseDish, mast, emitter, wave1, wave2)
      break
    }

    case 'worker':
    case 'blob_cdn_origin': {
      // Twin interlocking machined turbines on rounded cradle
      const cradle = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.56, 0.84, 0.1, 0.03), trimMat)
      cradle.position.y = 0.28
      const wheelL = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 24, 48), mainMat)
      wheelL.position.set(-0.28, 0.84, 0)
      const axleL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 28), accentMat)
      axleL.rotation.x = Math.PI / 2
      axleL.position.set(-0.28, 0.84, 0)
      const wheelR = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 20, 44), accentMat)
      wheelR.position.set(0.32, 0.78, 0)
      body.add(cradle, wheelL, axleL, wheelR)
      break
    }

    case 'cache':
    case 'aws_elasticache': {
      // Radial high-speed anodized cooling fins + faceted energy core
      const basePlate = new THREE.Mesh(createBeveledBoxGeo(1.26, 0.14, 1.0, 0.09, 0.025), trimMat)
      basePlate.position.y = 0.07
      body.add(basePlate)
      for (let i = -2; i <= 2; i++) {
        const h = 0.86 - Math.abs(i) * 0.14
        const fin = new THREE.Mesh(createBeveledBoxGeo(0.14, h, 0.86, 0.04, 0.015), mainMat)
        fin.position.set(i * 0.24, h / 2 + 0.12, 0)
        body.add(fin)
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), accentMat)
      orb.position.y = 1.24
      body.add(orb)
      break
    }

    case 'queue':
    case 'dlq':
    case 'rabbitmq_broker':
    case 'cdc_connector':
    case 'aws_kinesis':
    case 'kafka_broker':
    case 'event_stream': {
      // Curved multi-lane stream conduit with smooth capsules
      const bed = new THREE.Mesh(createBeveledBoxGeo(1.54, 0.18, 0.86, 0.1, 0.03), trimMat)
      bed.position.y = 0.1
      body.add(bed)
      const lanes = type === 'event_stream' ? [-0.24, 0, 0.24] : [0]
      lanes.forEach((zOff, li) => {
        for (let i = -1; i <= 1; i++) {
          const capGeo =
            type === 'event_stream'
              ? new THREE.CapsuleGeometry(0.09, 0.22, 12, 24)
              : createBeveledBoxGeo(0.34, 0.36, 0.44, 0.07, 0.025)
          const item = new THREE.Mesh(capGeo, (i + li) % 2 === 0 ? accentMat : mainMat)
          if (type === 'event_stream') item.rotation.z = Math.PI / 2
          item.position.set(i * 0.44, type === 'event_stream' ? 0.3 + li * 0.06 : 0.42, zOff)
          body.add(item)
        }
      })
      break
    }

    case 'search': {
      // Smooth gimbaled optical radar dish / precision lens
      const baseCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.48, 40), trimMat)
      baseCol.position.y = 0.24
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.1, 24, 56), mainMat)
      ring.position.set(0, 0.94, 0)
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 48), glassMat)
      glass.rotation.x = Math.PI / 2
      glass.position.set(0, 0.94, 0)
      const reticle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 14, 36), accentMat)
      reticle.position.set(0, 0.94, 0.05)
      body.add(baseCol, ring, glass, reticle)
      break
    }

    case 'payment_gateway': {
      // Chamfered dual-card vault with raised metallic EMV chip
      const backCard = new THREE.Mesh(createBeveledBoxGeo(1.28, 0.78, 0.12, 0.09, 0.025), trimMat)
      backCard.position.set(-0.08, 0.56, -0.14)
      backCard.rotation.set(-0.18, 0.14, 0)
      const frontCard = new THREE.Mesh(createBeveledBoxGeo(1.3, 0.8, 0.14, 0.09, 0.025), mainMat)
      frontCard.position.set(0.06, 0.54, 0.12)
      frontCard.rotation.x = -0.16
      const chip = new THREE.Mesh(createBeveledBoxGeo(0.28, 0.22, 0.06, 0.04, 0.012), accentMat)
      chip.position.set(-0.32, 0.48, 0.19)
      chip.rotation.x = -0.16
      body.add(backCard, frontCard, chip)
      break
    }

    case 'notifications': {
      // Smooth sculpted bell beacon + concentric radial wave halos
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 0.76, 48), mainMat)
      bell.position.y = 0.44
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), accentMat)
      crown.position.y = 0.96
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 18, 48), accentMat)
      ringA.rotation.x = Math.PI / 2
      ringA.position.y = 0.96
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.03, 16, 56), glassMat)
      ringB.rotation.x = Math.PI / 2
      ringB.position.y = 0.96
      body.add(bell, crown, ringA, ringB)
      break
    }

    case 'database':
    case 'aws_rds':
    case 'aws_dynamodb': {
      // Smooth 48-segment (or 12-gon faceted NoSQL) stacked platters + rounded collars
      const segs = type === 'aws_dynamodb' ? 12 : 48
      for (let i = 0; i < 3; i++) {
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.26, segs), mainMat)
        platter.position.y = 0.16 + i * 0.36
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 16, segs), accentMat)
        collar.rotation.x = Math.PI / 2
        collar.position.y = 0.28 + i * 0.36
        body.add(platter, collar)
      }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.08, segs), trimMat)
      cap.position.y = 1.18
      body.add(cap)
      break
    }

    case 'vector_db': {
      // High-poly geodesic neural core + suspended cluster nodes
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), mainMat)
      core.position.y = 0.74
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.035, 18, 56), trimMat)
      orbit.position.y = 0.74
      orbit.rotation.set(Math.PI / 3, Math.PI / 6, 0)
      const nodesPos: Array<[number, number, number]> = [
        [-0.58, 0.44, 0.4],
        [0.58, 0.44, -0.4],
        [0, 1.24, 0],
        [-0.36, 1.06, -0.42],
      ]
      nodesPos.forEach(([px, py, pz]) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), accentMat)
        dot.position.set(px, py, pz)
        body.add(dot)
      })
      body.add(core, orbit)
      break
    }

    case 'data_warehouse':
    case 'aws_redshift': {
      // High-poly 4-column OLAP silo + chamfered capstone canopy
      const floor = new THREE.Mesh(createBeveledBoxGeo(1.42, 0.12, 1.08, 0.1, 0.025), trimMat)
      floor.position.y = 0.06
      body.add(floor)
      const colOffsets: Array<[number, number]> = [
        [-0.44, -0.26],
        [0.44, -0.26],
        [-0.44, 0.26],
        [0.44, 0.26],
      ]
      colOffsets.forEach(([cx, cz]) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.88, 36), mainMat)
        cyl.position.set(cx, 0.52, cz)
        body.add(cyl)
      })
      const roof = new THREE.Mesh(createBeveledBoxGeo(1.44, 0.2, 1.1, 0.1, 0.03), accentMat)
      roof.position.y = 1.06
      body.add(roof)
      break
    }

    case 'object_storage':
    case 'docker':
    case 'aws_ecs': {
      // Rounded chamfered containers stacked cleanly on beveled pallet
      const pallet = new THREE.Mesh(createBeveledBoxGeo(1.44, 0.14, 0.98, 0.09, 0.025), trimMat)
      pallet.position.y = 0.07
      const c1 = new THREE.Mesh(createBeveledBoxGeo(0.56, 0.46, 0.48, 0.07, 0.025), mainMat)
      c1.position.set(-0.34, 0.37, 0.16)
      const c2 = new THREE.Mesh(createBeveledBoxGeo(0.56, 0.46, 0.48, 0.07, 0.025), mainMat)
      c2.position.set(0.34, 0.37, -0.16)
      const c3 = new THREE.Mesh(createBeveledBoxGeo(0.58, 0.46, 0.48, 0.07, 0.025), accentMat)
      c3.position.set(0, 0.83, 0)
      body.add(pallet, c1, c2, c3)
      break
    }

    case 'secrets_vault':
    case 'aws_secrets_manager':
    case 'distributed_lock': {
      // Heavy chamfered bank safe with cylindrical locking wheel
      const safe = new THREE.Mesh(createBeveledBoxGeo(1.08, 1.06, 0.96, 0.12, 0.04), trimMat)
      safe.position.y = 0.53
      const door = new THREE.Mesh(createBeveledBoxGeo(0.88, 0.88, 0.12, 0.09, 0.025), mainMat)
      door.position.set(0, 0.53, 0.46)
      const dial = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 20, 48), accentMat)
      dial.position.set(0, 0.53, 0.54)
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 28), trimMat)
      hub.rotation.x = Math.PI / 2
      hub.position.set(0, 0.53, 0.54)
      body.add(safe, door, dial, hub)
      break
    }

    case 'monitoring':
    case 'aws_cloudwatch':
    case 'prometheus_grafana':
    case 'opentelemetry_collector': {
      // Chamfered metric console + 4 smooth cylindrical/pill equalizer bars
      const baseBar = new THREE.Mesh(createBeveledBoxGeo(1.32, 0.14, 0.82, 0.09, 0.025), trimMat)
      baseBar.position.y = 0.07
      body.add(baseBar)
      const heights = [0.42, 0.74, 1.04, 0.64]
      heights.forEach((h, idx) => {
        const bar = new THREE.Mesh(
          createBeveledBoxGeo(0.2, h, 0.26, 0.06, 0.02),
          idx === 2 ? accentMat : mainMat,
        )
        bar.position.set(-0.42 + idx * 0.28, h / 2 + 0.12, 0)
        body.add(bar)
      })
      break
    }

    case 'aws_lambda': {
      // High-poly hexagonal pedestal + smooth beveled Lambda pylon + levitating core
      const baseCore = new THREE.Mesh(createBeveledHexGeo(0.66, 0.34), mainMat)
      baseCore.position.y = 0.18
      const legL = new THREE.Mesh(createBeveledBoxGeo(0.18, 0.76, 0.22, 0.05, 0.02), accentMat)
      legL.position.set(-0.15, 0.74, 0)
      legL.rotation.z = -0.34
      const legR = new THREE.Mesh(createBeveledBoxGeo(0.18, 0.76, 0.22, 0.05, 0.02), accentMat)
      legR.position.set(0.15, 0.74, 0)
      legR.rotation.z = 0.34
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), accentMat)
      crown.position.set(0, 1.18, 0)
      body.add(baseCore, legL, legR, crown)
      break
    }

    case 'aws_ec2': {
      // Chamfered dual-tier compute node + top cooling shroud
      const chassis = new THREE.Mesh(createBeveledBoxGeo(1.06, 0.94, 0.94, 0.1, 0.035), mainMat)
      chassis.position.y = 0.48
      const collar = new THREE.Mesh(createBeveledBoxGeo(1.1, 0.14, 0.98, 0.08, 0.02), trimMat)
      collar.position.y = 0.52
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 40), accentMat)
      fan.position.y = 1.04
      body.add(chassis, collar, fan)
      break
    }

    case 'aws_s3': {
      // High-poly smooth S3 bucket + rolled rim + curved bail handle
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.96, 48), mainMat)
      bucket.position.y = 0.48
      const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 20, 56), accentMat)
      rimTop.rotation.x = Math.PI / 2
      rimTop.position.y = 0.96
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 16, 40, Math.PI), trimMat)
      handle.position.y = 0.96
      body.add(bucket, rimTop, handle)
      break
    }

    case 'aws_sqs_sns':
    case 'aws_eventbridge': {
      const track = new THREE.Mesh(createBeveledBoxGeo(1.52, 0.16, 0.74, 0.09, 0.025), trimMat)
      track.position.y = 0.1
      body.add(track)
      for (let i = -1; i <= 1; i++) {
        const msg = new THREE.Mesh(
          createBeveledBoxGeo(0.34, 0.36, 0.46, 0.07, 0.025),
          i === 0 ? accentMat : mainMat,
        )
        msg.position.set(i * 0.44, 0.38, 0)
        body.add(msg)
      }
      break
    }

    case 'aws_cloudfront': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 0.28, 36), trimMat)
      stand.position.y = 0.14
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 2), mainMat)
      globe.position.y = 0.72
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 20, 64), accentMat)
      orbit.position.y = 0.72
      orbit.rotation.x = Math.PI / 3
      body.add(stand, globe, orbit)
      break
    }

    case 'aws_vpc': {
      const shield = new THREE.Mesh(createBeveledBoxGeo(1.22, 0.5, 1.22, 0.14, 0.035), accentMat)
      shield.position.y = 0.26
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), mainMat)
      core.position.y = 0.88
      body.add(shield, core)
      break
    }

    case 'kubernetes':
    case 'aws_eks': {
      // Smooth beveled heptagon cluster ring + 3 chamfered pod towers
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.1, 22, 56), accentMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.16
      body.add(ring)
      const offsets: Array<[number, number]> = [
        [-0.36, 0.22],
        [0.36, 0.22],
        [0, -0.34],
      ]
      offsets.forEach(([ox, oz]) => {
        const pod = new THREE.Mesh(createBeveledBoxGeo(0.38, 0.56, 0.38, 0.07, 0.025), mainMat)
        pod.position.set(ox, 0.48, oz)
        body.add(pod)
      })
      break
    }

    case 'terraform': {
      const b1 = new THREE.Mesh(createBeveledBoxGeo(0.44, 0.62, 0.44, 0.07, 0.025), mainMat)
      b1.position.set(-0.36, 0.32, 0.18)
      const b2 = new THREE.Mesh(createBeveledBoxGeo(0.44, 0.88, 0.44, 0.07, 0.025), accentMat)
      b2.position.set(0, 0.44, -0.06)
      const b3 = new THREE.Mesh(createBeveledBoxGeo(0.44, 0.52, 0.44, 0.07, 0.025), mainMat)
      b3.position.set(0.38, 0.27, 0.14)
      body.add(b1, b2, b3)
      break
    }

    case 'cicd': {
      const rail = new THREE.Mesh(createBeveledBoxGeo(1.44, 0.16, 0.68, 0.09, 0.025), trimMat)
      rail.position.y = 0.08
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 24, 48), mainMat)
      gear.position.set(-0.32, 0.56, 0)
      const ok = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 40), accentMat)
      ok.rotation.x = Math.PI / 2
      ok.position.set(0.38, 0.56, 0)
      body.add(rail, gear, ok)
      break
    }

    case 'n8n': {
      const board = new THREE.Mesh(createBeveledBoxGeo(1.48, 0.14, 1.06, 0.1, 0.025), trimMat)
      board.position.y = 0.08
      const n1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 22), mainMat)
      n1.position.set(-0.45, 0.44, 0.2)
      const n2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 22), accentMat)
      n2.position.set(0, 0.54, -0.22)
      const n3 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 22), mainMat)
      n3.position.set(0.45, 0.44, 0.2)
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 16), accentMat)
      link.rotation.z = Math.PI / 2
      link.position.set(0, 0.44, 0)
      body.add(board, n1, n2, n3, link)
      break
    }

    case 'webhook': {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.4, 32), trimMat)
      mast.position.y = 0.2
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.5, 48, 1, true), mainMat)
      dish.position.y = 0.62
      dish.rotation.x = Math.PI * 0.75
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 28, 20), accentMat)
      beacon.position.set(0, 0.94, 0.22)
      body.add(mast, dish, beacon)
      break
    }

    case 'cron': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.28, 36), trimMat)
      stand.position.y = 0.14
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.22, 48), mainMat)
      dial.position.y = 0.62
      dial.rotation.x = Math.PI / 3
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.055, 20, 48), accentMat)
      bezel.position.set(0, 0.68, 0.08)
      bezel.rotation.x = Math.PI / 3 - Math.PI / 2
      const hand = new THREE.Mesh(createBeveledBoxGeo(0.08, 0.38, 0.08, 0.02, 0.01), trimMat)
      hand.position.set(0, 0.72, 0.18)
      body.add(stand, dial, bezel, hand)
      break
    }

    case 'ai_agent': {
      // Smooth subdivided neural core + dual orbital rings
      const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.6, 0.18, 48), trimMat)
      basePad.position.y = 0.09
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 2), mainMat)
      crystal.position.y = 0.78
      const orbitA = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.04, 20, 64), accentMat)
      orbitA.position.y = 0.78
      orbitA.rotation.x = Math.PI / 2.6
      const orbitB = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.032, 18, 56), glassMat)
      orbitB.position.y = 0.78
      orbitB.rotation.set(-Math.PI / 3, Math.PI / 4, 0)
      body.add(basePad, crystal, orbitA, orbitB)
      break
    }

    case 'graphql_api': {
      // Hexagonal federated GraphQL prism + 6 perimeter resolver vertices
      const hexRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 20, 6), mainMat)
      hexRing.rotation.x = Math.PI / 2
      hexRing.position.y = 0.62
      const triA = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 3), accentMat)
      triA.position.y = 0.62
      const coreNode = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 18), trimMat)
      coreNode.position.y = 0.96
      body.add(hexRing, triA, coreNode)
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2
        const v = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), accentMat)
        v.position.set(Math.cos(ang) * 0.62, 0.62, Math.sin(ang) * 0.62)
        body.add(v)
      }
      break
    }

    case 'service_mesh': {
      // Interconnected 4-node zero-trust sidecar ring lattice
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 20, 56), trimMat)
      baseRing.rotation.x = Math.PI / 2
      baseRing.position.y = 0.36
      const topShield = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), accentMat)
      topShield.position.y = 0.88
      body.add(baseRing, topShield)
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4
        const proxy = new THREE.Mesh(createBeveledBoxGeo(0.28, 0.46, 0.28, 0.05, 0.02), mainMat)
        proxy.position.set(Math.cos(ang) * 0.56, 0.4, Math.sin(ang) * 0.56)
        body.add(proxy)
      }
      break
    }

    case 'postgres_sql': {
      // Classic relational table cylinders + crisp beveled SQL tablet header
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.82, 48), mainMat)
      col.position.y = 0.44
      const collarTop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 18, 48), accentMat)
      collarTop.rotation.x = Math.PI / 2
      collarTop.position.y = 0.85
      const collarMid = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 16, 48), trimMat)
      collarMid.rotation.x = Math.PI / 2
      collarMid.position.y = 0.46
      const tablet = new THREE.Mesh(createBeveledBoxGeo(0.84, 0.16, 0.56, 0.06, 0.02), glassMat)
      tablet.position.y = 1.02
      body.add(col, collarTop, collarMid, tablet)
      break
    }

    case 'mongodb_nosql': {
      // Layered stacked JSON document shards inside bevelled leaf cradle
      const cradle = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.16, 0.92, 0.12, 0.03), trimMat)
      cradle.position.y = 0.08
      body.add(cradle)
      for (let i = 0; i < 3; i++) {
        const docSheet = new THREE.Mesh(
          createBeveledBoxGeo(0.92 - i * 0.08, 0.16, 0.68 - i * 0.06, 0.08, 0.025),
          i === 2 ? accentMat : mainMat,
        )
        docSheet.position.set(0, 0.28 + i * 0.26, 0)
        docSheet.rotation.y = (i - 1) * 0.18
        body.add(docSheet)
      }
      break
    }

    case 'timeseries_db': {
      // Chronological stepped wave drum + smooth helical accent pulse
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.36, 48), trimMat)
      drum.position.y = 0.2
      body.add(drum)
      const bars = [0.34, 0.62, 0.48, 0.88, 0.72]
      bars.forEach((h, idx) => {
        const pillar = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.08, h * 0.65, 10, 20),
          idx === 3 ? accentMat : mainMat,
        )
        pillar.position.set(-0.48 + idx * 0.24, h * 0.4 + 0.38, 0)
        body.add(pillar)
      })
      break
    }

    case 'graph_db': {
      // Connected 3D node-and-edge constellation cluster
      const pts: Array<[number, number, number]> = [
        [0, 0.72, 0],
        [-0.55, 0.42, 0.34],
        [0.55, 0.42, -0.32],
        [0.12, 1.16, -0.26],
        [-0.3, 1.04, -0.44],
      ]
      pts.forEach(([px, py, pz], idx) => {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(idx === 0 ? 0.26 : 0.16, 28, 22),
          idx === 0 ? mainMat : accentMat,
        )
        sphere.position.set(px, py, pz)
        body.add(sphere)
        if (idx > 0) {
          const a = new THREE.Vector3(0, 0.72, 0)
          const b = new THREE.Vector3(px, py, pz)
          const dir = b.clone().sub(a)
          const strut = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, dir.length(), 14),
            trimMat,
          )
          strut.position.copy(a.clone().addScaledVector(dir, 0.5))
          strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
          body.add(strut)
        }
      })
      break
    }

    case 'feature_flags': {
      // Sculpted mast + dual-tone bevelled rollout banner flag
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.18, 24), trimMat)
      pole.position.set(-0.42, 0.59, 0)
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), accentMat)
      finial.position.set(-0.42, 1.22, 0)
      const bannerTop = new THREE.Mesh(createBeveledBoxGeo(0.92, 0.3, 0.1, 0.04, 0.015), mainMat)
      bannerTop.position.set(0.08, 0.96, 0)
      const bannerBot = new THREE.Mesh(createBeveledBoxGeo(0.76, 0.24, 0.1, 0.04, 0.015), accentMat)
      bannerBot.position.set(0.0, 0.64, 0)
      body.add(pole, finial, bannerTop, bannerBot)
      break
    }

    case 'audit_log': {
      // Tamper-proof ledger monolith with stacked scroll bands & seal emblem
      const slab = new THREE.Mesh(createBeveledBoxGeo(0.98, 1.14, 0.52, 0.1, 0.03), trimMat)
      slab.position.y = 0.58
      body.add(slab)
      for (let i = 0; i < 3; i++) {
        const line = new THREE.Mesh(createBeveledBoxGeo(0.68, 0.12, 0.56, 0.04, 0.015), mainMat)
        line.position.y = 0.34 + i * 0.28
        body.add(line)
      }
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 32), accentMat)
      seal.rotation.x = Math.PI / 2
      seal.position.set(0.28, 0.28, 0.27)
      body.add(seal)
      break
    }

    case 'zapier_make': {
      // Radial starburst hub connecting 4 orbital app nodes
      const centerHub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 24), mainMat)
      centerHub.position.y = 0.62
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 18, 48), accentMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.62
      body.add(centerHub, ring)
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2
        const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 10, 20), accentMat)
        pod.position.set(Math.cos(ang) * 0.62, 0.62, Math.sin(ang) * 0.62)
        body.add(pod)
      }
      break
    }

    case 'airflow_etl':
    case 'etl_pipeline':
    case 'rag_indexer': {
      // Staged 3-column DAG pipeline blocks with curved transfer bridge
      const deck = new THREE.Mesh(createBeveledBoxGeo(1.48, 0.14, 0.92, 0.09, 0.025), trimMat)
      deck.position.y = 0.08
      const stageIn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.52, 32), mainMat)
      stageIn.position.set(-0.48, 0.42, 0.14)
      const stageDag = new THREE.Mesh(createBeveledBoxGeo(0.42, 0.72, 0.48, 0.08, 0.025), accentMat)
      stageDag.position.set(0, 0.52, -0.14)
      const stageOut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 32), mainMat)
      stageOut.position.set(0.48, 0.47, 0.14)
      body.add(deck, stageIn, stageDag, stageOut)
      break
    }

    case 'temporal_workflow':
    case 'aws_step_functions': {
      // Twin-state durable hourglass / infinity loop workflow sculpture
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 22, 48), mainMat)
      baseRing.rotation.x = Math.PI / 2
      baseRing.position.y = 0.34
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 22, 48), accentMat)
      topRing.rotation.x = Math.PI / 2
      topRing.position.y = 0.94
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.68, 32), trimMat)
      core.position.y = 0.64
      body.add(baseRing, topRing, core)
      break
    }

    case 'rpa_bot': {
      // Sleek beveled robotic visor unit + twin glowing optical lenses
      const torso = new THREE.Mesh(createBeveledBoxGeo(0.96, 0.42, 0.76, 0.1, 0.03), trimMat)
      torso.position.y = 0.22
      const head = new THREE.Mesh(createBeveledBoxGeo(1.06, 0.58, 0.72, 0.14, 0.035), mainMat)
      head.position.y = 0.76
      const visor = new THREE.Mesh(createBeveledBoxGeo(0.84, 0.24, 0.1, 0.06, 0.015), trimMat)
      visor.position.set(0, 0.78, 0.35)
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), accentMat)
      eyeL.position.set(-0.2, 0.78, 0.4)
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), accentMat)
      eyeR.position.set(0.2, 0.78, 0.4)
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 16), accentMat)
      ant.position.y = 1.16
      body.add(torso, head, visor, eyeL, eyeR, ant)
      break
    }
  }

  // Subtle crisp edge highlights only at true sharp architectural corners (>= 45 deg)
  const edgeMat = new THREE.LineBasicMaterial({
    color: style.baseEdgeHex,
    transparent: true,
    opacity: styleId === 'studio' ? 0.16 : 0.34,
  })
  const meshesToOutline: THREE.Mesh[] = []
  body.traverse((child) => {
    child.userData.nodeId = nodeId
    if (child instanceof THREE.Mesh) {
      meshesToOutline.push(child)
    }
  })
  for (const mesh of meshesToOutline) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 45)
    const lines = new THREE.LineSegments(edges, edgeMat)
    lines.userData.nodeId = nodeId
    mesh.add(lines)
  }

  // Soft contact shadow disc on ground plane
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 48),
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: styleId === 'studio' ? 0.07 : 0.22,
    }),
  )
  shadowDisc.rotation.x = -Math.PI / 2
  shadowDisc.position.y = 0.006
  group.add(shadowDisc)

  enableShadows(group)
  group.add(body)

  // Low-profile 3D connection port pin (+X edge)
  const portGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.08, 28)
  const portMat = makeMat(0x4f46e5, {
    emissive: 0x4f46e5,
    emissiveIntensity: 0.3,
    roughness: 0.25,
  })
  const port = new THREE.Mesh(portGeo, portMat)
  port.position.set(1.3, 0.1, 0)
  port.userData = { nodeId, isConnectPort: true }
  group.add(port)

  return group
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose())
      } else {
        obj.material.dispose()
      }
    }
  })
}
