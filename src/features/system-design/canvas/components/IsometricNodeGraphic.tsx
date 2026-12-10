import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { cn } from 'cn'
import type { ModuleType } from '@/features/system-design/types'

interface IsometricNodeGraphicProps {
  type: ModuleType
  name?: string
  subtitle?: string
  isSelected?: boolean
  isActive?: boolean
  health?: 'healthy' | 'warn' | 'bottleneck'
  compact?: boolean
}

/**
 * Renders 13 distinct 3D isometric vector illustrations — each module type
 * has its own unique silhouette, lighting, bevels, and crisp ink outlines.
 */
export function IsometricNodeGraphic({
  type,
  name,
  subtitle,
  isSelected = false,
  isActive = false,
  health = 'healthy',
  compact = false,
}: IsometricNodeGraphicProps) {
  const ink = isSelected ? '#4F46E5' : isActive ? '#059669' : '#1E293B'
  const sw = compact ? 2.4 : isSelected || isActive ? 2.3 : 1.75

  const renderShape = () => {
    switch (type) {
      case 'client':
        // Warm ivory bevelled platform + standing 3D smartphone + UI cards
        return (
          <g>
            <path
              d="M 88 30 Q 94 27 100 30 L 154 57 Q 160 60 154 63 L 100 90 Q 94 93 88 90 L 34 63 Q 28 60 34 57 Z"
              transform="translate(0, 14)"
              fill="rgba(15,23,42,0.12)"
            />
            <path
              d="M 31 61 L 31 71 Q 31 74 34 76 L 88 103 L 94 106 L 94 92 L 88 90 L 34 63 Z"
              fill="#DDD6C7"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <path
              d="M 94 92 L 94 106 L 100 103 L 154 76 Q 157 74 157 71 L 157 61 L 154 63 L 100 90 Z"
              fill="#C8BFAF"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <path
              d="M 88 30 Q 94 27 100 30 L 154 57 Q 160 60 154 63 L 100 90 Q 94 93 88 90 L 34 63 Q 28 60 34 57 Z"
              fill="#F5F1E8"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 3D Smartphone */}
            <g transform="translate(72, 10)">
              <polygon points="10,49 35,37 41,40 16,52" fill="rgba(15,23,42,0.18)" />
              <polygon
                points="10,10 35,-2 35,38 10,50"
                fill="#1E293B"
                stroke={ink}
                strokeWidth={sw}
                strokeLinejoin="round"
              />
              <polygon
                points="35,-2 41,1 41,41 35,38"
                fill="#64748B"
                stroke={ink}
                strokeWidth={sw * 0.85}
                strokeLinejoin="round"
              />
              <polygon points="13,13 32,3.5 32,34 13,43.5" fill="#FFFFFF" />
              <polygon points="15,17 30,9.5 30,15 15,22.5" fill="#38BDF8" />
              <line x1="15.5" y1="26.5" x2="29" y2="20" stroke="#CBD5E1" strokeWidth="2.4" />
              <line x1="15.5" y1="32" x2="25" y2="27.5" stroke="#94A3B8" strokeWidth="2.4" />
            </g>
          </g>
        )

      case 'cdn':
      case 'cdn_edge_worker':
        // Circular disc base + 3D cyan globe + tilted orbital satellite ring
        return (
          <g>
            <ellipse cx="94" cy="96" rx="46" ry="20" fill="rgba(15,23,42,0.12)" />
            <path
              d="M 50 74 L 50 84 A 44 18 0 0 0 138 84 L 138 74 Z"
              fill="#67E8F9"
              stroke={ink}
              strokeWidth={sw}
            />
            <ellipse cx="94" cy="74" rx="44" ry="18" fill="#CFFAFE" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="46" r="24" fill="#06B6D4" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="46" rx="11" ry="24" fill="none" stroke="#CFFAFE" strokeWidth="1.5" />
            <line x1="70" y1="46" x2="118" y2="46" stroke="#CFFAFE" strokeWidth="1.5" />
            <ellipse
              cx="94"
              cy="46"
              rx="36"
              ry="10"
              fill="none"
              stroke="#083344"
              strokeWidth="1.8"
              transform="rotate(-22 94 46)"
            />
            <circle cx="125" cy="34" r="4" fill="#A5F3FC" stroke={ink} strokeWidth="1.4" />
            <circle cx="64" cy="57" r="3.5" fill="#22D3EE" stroke={ink} strokeWidth="1.4" />
          </g>
        )

      case 'load_balancer':
      case 'aws_alb':
      case 'nginx_ingress':
        // Octagonal teal platform + central splitter diamond prism + twin output channels
        return (
          <g>
            <ellipse cx="94" cy="98" rx="52" ry="21" fill="rgba(15,23,42,0.12)" />
            {/* Octagonal extruded disc */}
            <path
              d="M 42 64 L 42 75 L 70 92 L 118 92 L 146 75 L 146 64 Z"
              fill="#5EEAD4"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="70,40 118,40 146,60 118,80 70,80 42,60"
              fill="#CCFBF1"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Twin output bars */}
            <polygon points="54,50 70,42 70,64 54,72" fill="#0F766E" stroke={ink} strokeWidth="1.5" />
            <polygon points="118,42 134,50 134,72 118,64" fill="#14B8A6" stroke={ink} strokeWidth="1.5" />
            {/* Central 3D octahedron/prism */}
            <polygon points="94,14 114,36 94,50 74,36" fill="#2DD4BF" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="74,36 94,50 94,68 74,52" fill="#0D9488" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,50 114,36 114,52 94,68" fill="#115E59" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          </g>
        )

      case 'api_gateway':
      case 'aws_api_gateway':
      case 'grpc_gateway':
      case 'llm_gateway':
        // 3D Architectural Portal Archway with glowing energy gate
        return (
          <g>
            <polygon
              points="94,30 152,60 94,90 36,60"
              transform="translate(0, 14)"
              fill="rgba(15,23,42,0.12)"
            />
            <path
              d="M 38 62 L 38 72 L 94 100 L 150 72 L 150 62 Z"
              fill="#818CF8"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="94,32 150,60 94,88 38,60"
              fill="#E0E7FF"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Glowing security barrier inside arch */}
            <polygon points="70,28 118,52 118,74 70,50" fill="#6366F1" opacity="0.35" />
            {/* Back pillar */}
            <polygon points="56,48 68,42 68,14 56,20" fill="#4F46E5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="68,42 78,47 78,19 68,14" fill="#3730A3" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {/* Front pillar */}
            <polygon points="106,73 118,67 118,39 106,45" fill="#4F46E5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="118,67 128,72 128,44 118,39" fill="#3730A3" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {/* Top arch lintel */}
            <polygon points="52,18 66,11 132,44 118,51" fill="#A5B4FC" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="52,18 118,51 118,61 52,28" fill="#6366F1" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="118,51 132,44 132,54 118,61" fill="#3730A3" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          </g>
        )

      case 'auth':
      case 'aws_cognito':
        // Hexagonal amber pedestal + 3D Vault Shield with brass padlock
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="18" fill="rgba(15,23,42,0.12)" />
            <path
              d="M 52 72 L 52 82 L 94 100 L 136 82 L 136 72 Z"
              fill="#F59E0B"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="94,46 136,68 94,88 52,68"
              fill="#FEF3C7"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 3D Vault Shield Monolith */}
            <path
              d="M 94 12 L 122 24 V 48 C 122 65 94 78 94 78 C 94 78 66 65 66 48 V 24 Z"
              fill="#FBBF24"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <path
              d="M 94 12 L 122 24 V 48 C 122 65 94 78 94 78 Z"
              fill="#D97706"
              opacity="0.35"
            />
            {/* Brass padlock */}
            <path
              d="M 85 40 V 34 A 9 9 0 0 1 103 34 V 40"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <rect
              x="80"
              y="40"
              width="28"
              height="20"
              rx="3"
              fill="#78350F"
              stroke={ink}
              strokeWidth="1.5"
            />
            <circle cx="94" cy="49" r="3" fill="#FDE68A" />
          </g>
        )

      case 'service':
        // Upright 3D Server Rack Tower with 3 stacked compute blades & glowing LEDs
        return (
          <g>
            <polygon
              points="94,48 144,73 94,98 44,73"
              transform="translate(0, 12)"
              fill="rgba(15,23,42,0.14)"
            />
            {/* Top face */}
            <polygon
              points="94,10 134,30 94,50 54,30"
              fill="#BFDBFE"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Left face */}
            <polygon
              points="54,30 94,50 94,96 54,76"
              fill="#60A5FA"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Right face */}
            <polygon
              points="94,50 134,30 134,76 94,96"
              fill="#2563EB"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 3 Horizontal blade slots + LEDs */}
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(0, ${i * 14})`}>
                <line
                  x1="60"
                  y1="42"
                  x2="88"
                  y2="56"
                  stroke="#1E3A8A"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="62" cy="43" r="2" fill="#4ADE80" />
                <line
                  x1="100"
                  y1="56"
                  x2="128"
                  y2="42"
                  stroke="#1E3A8A"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        )

      case 'cache':
      case 'aws_elasticache':
        // 3 Rising 3D Memory Fins + Golden Lightning Bolt Crest
        return (
          <g>
            <ellipse cx="94" cy="96" rx="48" ry="18" fill="rgba(15,23,42,0.12)" />
            {/* Base pad */}
            <polygon
              points="94,50 144,75 94,100 44,75"
              fill="#DCFCE7"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 3 Staggered 3D RAM fins */}
            {[
              { dx: -22, dy: 8, h: 38, top: '#86EFAC', left: '#4ADE80', right: '#16A34A' },
              { dx: 0, dy: 0, h: 48, top: '#BBF7D0', left: '#22C55E', right: '#15803D' },
              { dx: 22, dy: 8, h: 34, top: '#86EFAC', left: '#4ADE80', right: '#16A34A' },
            ].map((fin, idx) => (
              <g key={idx} transform={`translate(${fin.dx}, ${fin.dy})`}>
                <polygon
                  points={`94,${48 - fin.h} 106,${54 - fin.h} 94,${60 - fin.h} 82,${54 - fin.h}`}
                  fill={fin.top}
                  stroke={ink}
                  strokeWidth={sw * 0.9}
                  strokeLinejoin="round"
                />
                <polygon
                  points={`82,${54 - fin.h} 94,${60 - fin.h} 94,76 82,70`}
                  fill={fin.left}
                  stroke={ink}
                  strokeWidth={sw * 0.9}
                  strokeLinejoin="round"
                />
                <polygon
                  points={`94,${60 - fin.h} 106,${54 - fin.h} 106,70 94,76`}
                  fill={fin.right}
                  stroke={ink}
                  strokeWidth={sw * 0.9}
                  strokeLinejoin="round"
                />
              </g>
            ))}
            {/* Lightning emblem */}
            <polygon
              points="98,4 85,22 95,22 90,36 105,17 95,17"
              fill="#FACC15"
              stroke={ink}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        )

      case 'queue':
        // Horizontal Isometric Conveyor Trough with 3 queued message blocks
        return (
          <g>
            <polygon
              points="32,68 122,23 158,41 68,86"
              transform="translate(0, 14)"
              fill="rgba(15,23,42,0.12)"
            />
            {/* Trough front & side */}
            <polygon
              points="32,68 68,86 68,97 32,79"
              fill="#EA580C"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="68,86 158,41 158,52 68,97"
              fill="#C2410C"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Conveyor bed */}
            <polygon
              points="32,68 122,23 158,41 68,86"
              fill="#FED7AA"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 3 Queued 3D message packets inside conveyor */}
            {[
              { x: 52, y: 58, c1: '#FDBA74', c2: '#F97316', c3: '#C2410C' },
              { x: 80, y: 44, c1: '#FEF08A', c2: '#EAB308', c3: '#CA8A04' },
              { x: 108, y: 30, c1: '#FDBA74', c2: '#FB923C', c3: '#EA580C' },
            ].map((b, i) => (
              <g key={i} transform={`translate(${b.x}, ${b.y})`}>
                <polygon points="14,0 28,7 14,14 0,7" fill={b.c1} stroke={ink} strokeWidth="1.4" />
                <polygon points="0,7 14,14 14,28 0,21" fill={b.c2} stroke={ink} strokeWidth="1.4" />
                <polygon points="14,14 28,7 28,21 14,28" fill={b.c3} stroke={ink} strokeWidth="1.4" />
              </g>
            ))}
          </g>
        )

      case 'search':
        // Radar Pedestal + 3D Magnifying Lens Tower
        return (
          <g>
            <ellipse cx="94" cy="97" rx="40" ry="16" fill="rgba(15,23,42,0.12)" />
            <path
              d="M 56 76 L 56 85 A 38 15 0 0 0 132 85 L 132 76 Z"
              fill="#C084FC"
              stroke={ink}
              strokeWidth={sw}
            />
            <ellipse cx="94" cy="76" rx="38" ry="15" fill="#F3E8FF" stroke={ink} strokeWidth={sw} />
            {/* Stem & Handle */}
            <rect
              x="89"
              y="53"
              width="10"
              height="22"
              rx="3"
              fill="#6B21A8"
              stroke={ink}
              strokeWidth={sw * 0.9}
            />
            {/* 3D Lens Ring */}
            <circle cx="94" cy="36" r="24" fill="#EC4899" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="36" r="16" fill="#FCE7F3" stroke={ink} strokeWidth={sw * 0.85} />
            <path
              d="M 85 28 Q 92 22 101 26"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        )

      case 'notifications':
        // Broadcast Beacon Tower + 3D Dome & Signal Rings
        return (
          <g>
            <ellipse cx="94" cy="98" rx="40" ry="16" fill="rgba(15,23,42,0.12)" />
            <path
              d="M 58 78 L 58 86 A 36 14 0 0 0 130 86 L 130 78 Z"
              fill="#F472B6"
              stroke={ink}
              strokeWidth={sw}
            />
            <ellipse cx="94" cy="78" rx="36" ry="14" fill="#FCE7F3" stroke={ink} strokeWidth={sw} />
            {/* Bell / Beacon Cone */}
            <path
              d="M 70 76 L 84 32 A 10 5 0 0 1 104 32 L 118 76 Z"
              fill="#E11D48"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <circle cx="94" cy="25" r="8" fill="#FDA4AF" stroke={ink} strokeWidth={sw * 0.9} />
            {/* Signal rings */}
            <ellipse
              cx="94"
              cy="25"
              rx="19"
              ry="7"
              fill="none"
              stroke="#FB7185"
              strokeWidth="2"
            />
            <ellipse
              cx="94"
              cy="25"
              rx="29"
              ry="10.5"
              fill="none"
              stroke="#FDA4AF"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
          </g>
        )

      case 'database':
        // 3-Tier Stacked 3D Database Cylinder Platters
        return (
          <g>
            <ellipse cx="94" cy="100" rx="40" ry="17" fill="rgba(15,23,42,0.14)" />
            {[0, 1, 2].map((tier) => {
              const y = 70 - tier * 20
              return (
                <g key={tier}>
                  <path
                    d={`M 56 ${y} L 56 ${y + 15} A 38 15 0 0 0 132 ${y + 15} L 132 ${y} Z`}
                    fill={tier === 2 ? '#C4B5FD' : '#A78BFA'}
                    stroke={ink}
                    strokeWidth={sw}
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx="94"
                    cy={y}
                    rx="38"
                    ry="15"
                    fill="#EDE9FE"
                    stroke={ink}
                    strokeWidth={sw}
                  />
                  <circle cx="68" cy={y + 11} r="2.2" fill="#4ADE80" />
                </g>
              )
            })}
          </g>
        )

      case 'object_storage':
        // Stacked 3D Isometric Storage Crates / Containers
        return (
          <g>
            <ellipse cx="94" cy="98" rx="48" ry="18" fill="rgba(15,23,42,0.12)" />
            {/* Bottom-left crate */}
            <g transform="translate(46, 40)">
              <polygon points="24,0 48,12 24,24 0,12" fill="#D9F99D" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="0,12 24,24 24,48 0,36" fill="#84CC16" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="24,24 48,12 48,36 24,48" fill="#65A30D" stroke={ink} strokeWidth={sw * 0.9} />
            </g>
            {/* Bottom-right crate */}
            <g transform="translate(94, 40)">
              <polygon points="24,0 48,12 24,24 0,12" fill="#D9F99D" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="0,12 24,24 24,48 0,36" fill="#84CC16" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="24,24 48,12 48,36 24,48" fill="#4D7C0F" stroke={ink} strokeWidth={sw * 0.9} />
            </g>
            {/* Top center crate */}
            <g transform="translate(70, 10)">
              <polygon points="24,0 48,12 24,24 0,12" fill="#ECFCCB" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="0,12 24,24 24,48 0,36" fill="#A3E635" stroke={ink} strokeWidth={sw * 0.9} />
              <polygon points="24,24 48,12 48,36 24,48" fill="#65A30D" stroke={ink} strokeWidth={sw * 0.9} />
            </g>
          </g>
        )

      case 'monitoring':
      case 'aws_cloudwatch':
      case 'prometheus_grafana':
      case 'opentelemetry_collector':
        // 3D Telemetry Console Platform with Rising 3D Bar-Chart Columns
        return (
          <g>
            <polygon
              points="94,46 150,74 94,102 38,74"
              transform="translate(0, 10)"
              fill="rgba(15,23,42,0.12)"
            />
            <path
              d="M 40 72 L 40 82 L 94 108 L 148 82 L 148 72 Z"
              fill="#94A3B8"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="94,44 148,72 94,98 40,72"
              fill="#F1F5F9"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* 4 Rising 3D Bar Columns */}
            {[
              { x: 56, y: 66, h: 24, c1: '#93C5FD', c2: '#3B82F6', c3: '#1D4ED8' },
              { x: 74, y: 58, h: 38, c1: '#A5B4FC', c2: '#6366F1', c3: '#4338CA' },
              { x: 92, y: 48, h: 52, c1: '#6EE7B7', c2: '#10B981', c3: '#047857' },
              { x: 110, y: 60, h: 32, c1: '#93C5FD', c2: '#0EA5E9', c3: '#0369A1' },
            ].map((bar, i) => (
              <g key={i}>
                <polygon
                  points={`${bar.x},${bar.y - bar.h} ${bar.x + 8},${bar.y - bar.h - 4} ${bar.x + 16},${bar.y - bar.h} ${bar.x + 8},${bar.y - bar.h + 4}`}
                  fill={bar.c1}
                  stroke={ink}
                  strokeWidth="1.3"
                />
                <polygon
                  points={`${bar.x},${bar.y - bar.h} ${bar.x + 8},${bar.y - bar.h + 4} ${bar.x + 8},${bar.y + 4} ${bar.x},${bar.y}`}
                  fill={bar.c2}
                  stroke={ink}
                  strokeWidth="1.3"
                />
                <polygon
                  points={`${bar.x + 8},${bar.y - bar.h + 4} ${bar.x + 16},${bar.y - bar.h} ${bar.x + 16},${bar.y} ${bar.x + 8},${bar.y + 4}`}
                  fill={bar.c3}
                  stroke={ink}
                  strokeWidth="1.3"
                />
              </g>
            ))}
          </g>
        )

      case 'aws_lambda':
        // AWS Orange Bevelled Cube + 3D Raised Lambda Emblem
        return (
          <g>
            <ellipse cx="94" cy="99" rx="46" ry="17" fill="rgba(15,23,42,0.13)" />
            <polygon
              points="94,16 142,40 94,64 46,40"
              fill="#FDBA74"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="46,40 94,64 94,98 46,74"
              fill="#F97316"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="94,64 142,40 142,74 94,98"
              fill="#C2410C"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            {/* Crisp λ symbol on top face */}
            <path
              d="M 84 30 L 93 30 L 104 49 M 93 38 L 83 50"
              fill="none"
              stroke="#7C2D12"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )

      case 'aws_ec2':
        // Warm Orange Dual-Unit VM Compute Rack
        return (
          <g>
            <polygon
              points="94,50 144,75 94,100 44,75"
              transform="translate(0, 12)"
              fill="rgba(15,23,42,0.13)"
            />
            <polygon points="94,18 138,40 94,62 50,40" fill="#FED7AA" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="50,40 94,62 94,96 50,74" fill="#FB923C" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,62 138,40 138,74 94,96" fill="#EA580C" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="58" y1="53" x2="86" y2="67" stroke="#7C2D12" strokeWidth="3" strokeLinecap="round" />
            <line x1="58" y1="64" x2="86" y2="78" stroke="#7C2D12" strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="54" r="2.2" fill="#FEF08A" />
            <circle cx="60" cy="65" r="2.2" fill="#4ADE80" />
            <rect x="82" y="34" width="24" height="12" rx="3" fill="#EA580C" stroke={ink} strokeWidth="1.2" transform="rotate(-26 94 40)" />
          </g>
        )

      case 'aws_s3':
        // Classic Red/Coral 3D Cloud Storage Bucket with Arched Handle
        return (
          <g>
            <ellipse cx="94" cy="99" rx="40" ry="16" fill="rgba(15,23,42,0.13)" />
            <path
              d="M 62 38 L 68 84 A 26 11 0 0 0 120 84 L 126 38 Z"
              fill="#EF4444"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <path
              d="M 94 49 L 94 95 A 26 11 0 0 0 120 84 L 126 38 A 32 13 0 0 1 94 49 Z"
              fill="#B91C1C"
              opacity="0.45"
            />
            <ellipse cx="94" cy="38" rx="32" ry="13" fill="#FCA5A5" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="38" rx="23" ry="8" fill="#7F1D1D" opacity="0.4" />
            <path
              d="M 64 36 C 64 10, 124 10, 124 36"
              fill="none"
              stroke={ink}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        )

      case 'aws_rds':
        // Blue 3D Multi-AZ SQL Cylinder Stack
        return (
          <g>
            <ellipse cx="94" cy="100" rx="42" ry="17" fill="rgba(15,23,42,0.13)" />
            {[0, 1, 2].map((tier) => {
              const y = 70 - tier * 20
              return (
                <g key={tier}>
                  <path
                    d={`M 56 ${y} L 56 ${y + 15} A 38 15 0 0 0 132 ${y + 15} L 132 ${y} Z`}
                    fill={tier === 2 ? '#3B82F6' : '#2563EB'}
                    stroke={ink}
                    strokeWidth={sw}
                    strokeLinejoin="round"
                  />
                  <ellipse cx="94" cy={y} rx="38" ry="15" fill="#BFDBFE" stroke={ink} strokeWidth={sw} />
                </g>
              )
            })}
            <text x="94" y="34" textAnchor="middle" fill="#1E3A8A" className="font-mono text-[10px] font-bold">
              SQL
            </text>
          </g>
        )

      case 'aws_dynamodb':
        // Indigo Octagonal NoSQL Table Prism with Lightning Bolt
        return (
          <g>
            <ellipse cx="94" cy="99" rx="46" ry="17" fill="rgba(15,23,42,0.13)" />
            <path
              d="M 54 34 L 54 80 L 76 94 L 112 94 L 134 80 L 134 34 Z"
              fill="#4338CA"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon
              points="76,18 112,18 134,34 112,50 76,50 54,34"
              fill="#A5B4FC"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <polygon points="98,22 86,36 95,36 90,47 104,32 95,32" fill="#FACC15" stroke={ink} strokeWidth="1.2" />
            <line x1="62" y1="62" x2="126" y2="62" stroke="#818CF8" strokeWidth="2.2" />
            <line x1="62" y1="74" x2="126" y2="74" stroke="#818CF8" strokeWidth="2.2" />
          </g>
        )

      case 'aws_sqs_sns':
      case 'aws_eventbridge':
      case 'rabbitmq_broker':
      case 'dlq':
        // Fuchsia/Magenta Dual-Channel Pub/Sub Queue
        return (
          <g>
            <polygon
              points="36,66 122,23 156,40 70,83"
              transform="translate(0, 14)"
              fill="rgba(15,23,42,0.12)"
            />
            <polygon points="36,66 70,83 70,94 36,77" fill="#C026D3" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="70,83 156,40 156,51 70,94" fill="#86198F" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="36,66 122,23 156,40 70,83" fill="#F5D0FE" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${58 + i * 26}, ${52 - i * 13})`}>
                <polygon points="12,0 24,6 12,12 0,6" fill="#F0ABFC" stroke={ink} strokeWidth="1.3" />
                <polygon points="0,6 12,12 12,24 0,18" fill="#D946EF" stroke={ink} strokeWidth="1.3" />
                <polygon points="12,12 24,6 24,18 12,24" fill="#A21CAF" stroke={ink} strokeWidth="1.3" />
              </g>
            ))}
          </g>
        )

      case 'aws_cloudfront':
        // Purple-Violet Edge Globe with Triple Satellites
        return (
          <g>
            <ellipse cx="94" cy="96" rx="46" ry="18" fill="rgba(15,23,42,0.12)" />
            <path d="M 52 74 L 52 84 A 42 16 0 0 0 136 84 L 136 74 Z" fill="#A855F7" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="74" rx="42" ry="16" fill="#F3E8FF" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="45" r="22" fill="#7E22CE" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="45" rx="10" ry="22" fill="none" stroke="#E9D5FF" strokeWidth="1.4" />
            <ellipse cx="94" cy="45" rx="35" ry="9" fill="none" stroke="#581C87" strokeWidth="1.8" transform="rotate(-18 94 45)" />
            <circle cx="62" cy="54" r="4" fill="#FACC15" stroke={ink} strokeWidth="1.3" />
            <circle cx="126" cy="36" r="4" fill="#38BDF8" stroke={ink} strokeWidth="1.3" />
            <circle cx="94" cy="20" r="3.5" fill="#F472B6" stroke={ink} strokeWidth="1.3" />
          </g>
        )

      case 'aws_vpc':
        // Emerald Fenced Network Perimeter Plinth + Inner Shield
        return (
          <g>
            <polygon
              points="94,30 156,61 94,92 32,61"
              transform="translate(0, 14)"
              fill="rgba(15,23,42,0.12)"
            />
            <path d="M 32 61 L 32 71 L 94 102 L 156 71 L 156 61 Z" fill="#10B981" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,30 156,61 94,92 32,61" fill="#D1FAE5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,40 138,61 94,82 50,61" fill="none" stroke="#047857" strokeWidth="2" strokeDasharray="5 3" />
            {/* Corner security bollards */}
            {[
              [94, 30],
              [148, 57],
              [94, 84],
              [40, 57],
            ].map(([bx, by], idx) => (
              <rect key={idx} x={bx - 3} y={by - 8} width="6" height="10" rx="2" fill="#059669" stroke={ink} strokeWidth="1.2" />
            ))}
            <path d="M 94 38 L 110 45 V 57 C 110 66 94 72 94 72 C 94 72 78 66 78 57 V 45 Z" fill="#34D399" stroke={ink} strokeWidth="1.6" />
          </g>
        )

      case 'docker':
      case 'aws_ecs':
        // Sky-Blue Cargo Deck with 4 Stacked Colorful Containers
        return (
          <g>
            <polygon
              points="94,46 154,76 94,106 34,76"
              transform="translate(0, 10)"
              fill="rgba(15,23,42,0.13)"
            />
            <path d="M 36 74 L 36 85 L 94 114 L 152 85 L 152 74 Z" fill="#0284C7" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,45 152,74 94,103 36,74" fill="#E0F2FE" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {[
              { x: 54, y: 42, c1: '#7DD3FC', c2: '#0EA5E9', c3: '#0369A1' },
              { x: 84, y: 27, c1: '#7DD3FC', c2: '#38BDF8', c3: '#0284C7' },
              { x: 84, y: 55, c1: '#BAE6FD', c2: '#0EA5E9', c3: '#0369A1' },
              { x: 70, y: 12, c1: '#E0F2FE', c2: '#38BDF8', c3: '#0284C7' },
            ].map((c, idx) => (
              <g key={idx} transform={`translate(${c.x}, ${c.y})`}>
                <polygon points="18,0 36,9 18,18 0,9" fill={c.c1} stroke={ink} strokeWidth="1.4" />
                <polygon points="0,9 18,18 18,36 0,27" fill={c.c2} stroke={ink} strokeWidth="1.4" />
                <polygon points="18,18 36,9 36,27 18,36" fill={c.c3} stroke={ink} strokeWidth="1.4" />
              </g>
            ))}
          </g>
        )

      case 'kubernetes':
      case 'aws_eks':
        // Royal-Blue Heptagonal K8s Cluster Ring + 3 Orchestrated Pods
        return (
          <g>
            <ellipse cx="94" cy="98" rx="52" ry="20" fill="rgba(15,23,42,0.13)" />
            <path d="M 42 66 L 42 78 L 94 104 L 146 78 L 146 66 Z" fill="#1D4ED8" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon
              points="94,32 132,44 146,66 122,88 66,88 42,66 56,44"
              fill="#DBEAFE"
              stroke={ink}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <ellipse cx="94" cy="64" rx="34" ry="15" fill="none" stroke="#2563EB" strokeWidth="2.5" />
            {/* 3 K8s Pods */}
            {[
              { x: 66, y: 40 },
              { x: 98, y: 40 },
              { x: 82, y: 20 },
            ].map((p, idx) => (
              <g key={idx} transform={`translate(${p.x}, ${p.y})`}>
                <polygon points="12,0 24,6 12,12 0,6" fill="#93C5FD" stroke={ink} strokeWidth="1.4" />
                <polygon points="0,6 12,12 12,26 0,20" fill="#3B82F6" stroke={ink} strokeWidth="1.4" />
                <polygon points="12,12 24,6 24,20 12,26" fill="#1D4ED8" stroke={ink} strokeWidth="1.4" />
              </g>
            ))}
          </g>
        )

      case 'terraform':
        // Violet Interlocking IaC T-Blocks
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="17" fill="rgba(15,23,42,0.12)" />
            {[
              { x: 46, y: 34, c1: '#DDD6FE', c2: '#8B5CF6', c3: '#6D28D9' },
              { x: 76, y: 48, c1: '#C4B5FD', c2: '#7C3AED', c3: '#5B21B6' },
              { x: 108, y: 34, c1: '#A78BFA', c2: '#6D28D9', c3: '#4C1D95' },
              { x: 76, y: 18, c1: '#EDE9FE', c2: '#8B5CF6', c3: '#6D28D9' },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
                <polygon points="16,0 32,8 16,16 0,8" fill={b.c1} stroke={ink} strokeWidth="1.4" />
                <polygon points="0,8 16,16 16,34 0,26" fill={b.c2} stroke={ink} strokeWidth="1.4" />
                <polygon points="16,16 32,8 32,26 16,34" fill={b.c3} stroke={ink} strokeWidth="1.4" />
              </g>
            ))}
          </g>
        )

      case 'cicd':
        // Teal Pipeline Stage Track with Build + Verified Deploy Stage
        return (
          <g>
            <polygon points="36,66 124,22 156,38 68,82" transform="translate(0, 14)" fill="rgba(15,23,42,0.12)" />
            <polygon points="36,66 68,82 68,93 36,77" fill="#0D9488" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="68,82 156,38 156,49 68,93" fill="#0F766E" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="36,66 124,22 156,38 68,82" fill="#CCFBF1" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="72" cy="58" r="14" fill="#14B8A6" stroke={ink} strokeWidth="1.6" />
            <circle cx="72" cy="58" r="5" fill="#F0FDFA" stroke={ink} strokeWidth="1.3" />
            <circle cx="116" cy="37" r="14" fill="#10B981" stroke={ink} strokeWidth="1.6" />
            <path d="M 110 37 L 114 41 L 122 33" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )

      case 'n8n':
        // Rose-Coral Visual Workflow Automation Board with 3 Connected Nodes
        return (
          <g>
            <polygon points="94,32 156,63 94,94 32,63" transform="translate(0, 14)" fill="rgba(15,23,42,0.12)" />
            <path d="M 32 63 L 32 73 L 94 104 L 156 73 L 156 63 Z" fill="#FB7185" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,32 156,63 94,94 32,63" fill="#FFF1F2" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {/* Connected workflow nodes */}
            <path d="M 64 56 L 94 45 L 124 58 M 94 45 L 94 72" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="64" cy="56" r="10" fill="#F43F5E" stroke={ink} strokeWidth="1.6" />
            <circle cx="94" cy="42" r="11" fill="#FB923C" stroke={ink} strokeWidth="1.6" />
            <circle cx="124" cy="58" r="10" fill="#10B981" stroke={ink} strokeWidth="1.6" />
            <circle cx="94" cy="72" r="9" fill="#6366F1" stroke={ink} strokeWidth="1.6" />
          </g>
        )

      case 'webhook':
        // Cyan Angled Receiver Dish / HTTP Trigger Beacon
        return (
          <g>
            <ellipse cx="94" cy="98" rx="40" ry="16" fill="rgba(15,23,42,0.12)" />
            <path d="M 58 76 L 58 86 A 36 14 0 0 0 130 86 L 130 76 Z" fill="#0891B2" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="76" rx="36" ry="14" fill="#CFFAFE" stroke={ink} strokeWidth={sw} />
            <path d="M 68 38 C 68 62, 120 62, 120 38 Z" fill="#06B6D4" stroke={ink} strokeWidth={sw} transform="rotate(-22 94 48)" />
            <ellipse cx="94" cy="36" rx="26" ry="10" fill="#A5F3FC" stroke={ink} strokeWidth={sw} transform="rotate(-22 94 48)" />
            <line x1="94" y1="42" x2="106" y2="22" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="107" cy="20" r="4.5" fill="#F97316" stroke={ink} strokeWidth="1.4" />
          </g>
        )

      case 'cron':
        // Amber-Slate 3D Circular Clock Dial Cylinder
        return (
          <g>
            <ellipse cx="94" cy="98" rx="42" ry="17" fill="rgba(15,23,42,0.13)" />
            <path d="M 54 58 L 54 78 A 40 16 0 0 0 134 78 L 134 58 Z" fill="#D97706" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="58" rx="40" ry="16" fill="#FEF3C7" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="40" r="24" fill="#F59E0B" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="40" r="18" fill="#FFFBEB" stroke={ink} strokeWidth="1.5" />
            <path d="M 94 27 V 40 L 104 45" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="94" cy="40" r="2.5" fill={ink} />
          </g>
        )

      case 'ai_agent':
        // Glowing Emerald-Indigo Faceted Neural Core + Orbiting Nodes
        return (
          <g>
            <ellipse cx="94" cy="99" rx="44" ry="17" fill="rgba(15,23,42,0.13)" />
            <path d="M 54 74 L 54 84 L 94 102 L 134 84 L 134 74 Z" fill="#059669" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,52 134,72 94,92 54,72" fill="#D1FAE5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {/* Faceted AI Crystal */}
            <polygon points="94,10 116,36 94,52 72,36" fill="#6EE7B7" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="72,36 94,52 94,72 72,54" fill="#10B981" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,52 116,36 116,54 94,72" fill="#047857" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <ellipse cx="94" cy="40" rx="34" ry="11" fill="none" stroke="#6366F1" strokeWidth="1.6" strokeDasharray="5 3" transform="rotate(-14 94 40)" />
            <circle cx="62" cy="46" r="4" fill="#818CF8" stroke={ink} strokeWidth="1.3" />
            <circle cx="126" cy="34" r="4" fill="#34D399" stroke={ink} strokeWidth="1.3" />
          </g>
        )

      case 'dns':
      case 'aws_route53':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="46" ry="18" fill="rgba(15,23,42,0.12)" />
            <path d="M 52 72 L 52 82 A 42 16 0 0 0 136 82 L 136 72 Z" fill="#0891B2" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="72" rx="42" ry="16" fill="#ECFEFF" stroke={ink} strokeWidth={sw} />
            <circle cx="94" cy="44" r="21" fill="#06B6D4" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="44" rx="28" ry="10" fill="none" stroke="#1E293B" strokeWidth="1.8" transform="rotate(-18 94 44)" />
            <text x="94" y="48" textAnchor="middle" fill="#FFFFFF" className="font-mono text-[10px] font-bold">DNS</text>
          </g>
        )

      case 'firewall':
      case 'aws_waf':
      case 'circuit_breaker':
      case 'rate_limiter':
        return (
          <g>
            <polygon points="36,68 120,26 152,42 68,84" transform="translate(0, 14)" fill="rgba(15,23,42,0.13)" />
            <polygon points="36,42 68,58 68,88 36,72" fill="#EF4444" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="68,58 152,16 152,46 68,88" fill="#B91C1C" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="36,42 120,0 152,16 68,58" fill="#FECACA" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="94" y1="45" x2="128" y2="28" stroke="#FCA5A5" strokeWidth="2.2" />
            <line x1="88" y1="62" x2="134" y2="39" stroke="#FCA5A5" strokeWidth="2.2" />
          </g>
        )

      case 'reverse_proxy':
        return (
          <g>
            <ellipse cx="94" cy="96" rx="46" ry="18" fill="rgba(15,23,42,0.12)" />
            <path d="M 48 64 L 48 76 L 94 98 L 140 76 L 140 64 Z" fill="#059669" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,40 140,64 94,88 48,64" fill="#D1FAE5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="74,24 114,24 114,56 74,56" fill="#10B981" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M 82 40 H 106 M 99 34 L 106 40 L 99 46" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )

      case 'websocket':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="17" fill="rgba(15,23,42,0.12)" />
            <path d="M 54 74 L 54 84 A 40 16 0 0 0 134 84 L 134 74 Z" fill="#C026D3" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="74" rx="40" ry="16" fill="#FAE8FF" stroke={ink} strokeWidth={sw} />
            <rect x="89" y="34" width="10" height="38" rx="4" fill="#334155" stroke={ink} strokeWidth="1.5" />
            <circle cx="94" cy="28" r="9" fill="#E879F9" stroke={ink} strokeWidth="1.8" />
            <ellipse cx="94" cy="28" rx="22" ry="8" fill="none" stroke="#D946EF" strokeWidth="1.8" />
          </g>
        )

      case 'worker':
      case 'blob_cdn_origin':
        return (
          <g>
            <polygon points="48,62 94,38 140,62 94,86" transform="translate(0, 12)" fill="rgba(15,23,42,0.12)" />
            <polygon points="48,40 94,64 94,88 48,64" fill="#F59E0B" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,64 140,40 140,64 94,88" fill="#B45309" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="48,40 94,16 140,40 94,64" fill="#FEF3C7" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="94" cy="40" r="13" fill="#D97706" stroke={ink} strokeWidth="1.6" />
            <circle cx="94" cy="40" r="5" fill="#FFFBEB" stroke={ink} strokeWidth="1.4" />
          </g>
        )

      case 'event_stream':
      case 'kafka_broker':
      case 'aws_kinesis':
      case 'cdc_connector':
        return (
          <g>
            <polygon points="30,66 122,20 158,38 66,84" transform="translate(0, 14)" fill="rgba(15,23,42,0.12)" />
            <polygon points="30,66 66,84 66,95 30,77" fill="#EA580C" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="66,84 158,38 158,49 66,95" fill="#C2410C" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="30,66 122,20 158,38 66,84" fill="#FFEDD5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {[0, 1, 2].map((idx) => (
              <line
                key={idx}
                x1={42 + idx * 10}
                y1={64 + idx * 5}
                x2={126 + idx * 10}
                y2={22 + idx * 5}
                stroke="#F97316"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            ))}
          </g>
        )

      case 'payment_gateway':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="16" fill="rgba(15,23,42,0.12)" />
            <rect x="46" y="34" width="96" height="58" rx="8" fill="#10B981" stroke={ink} strokeWidth={sw} />
            <rect x="46" y="45" width="96" height="12" fill="#064E3B" />
            <rect x="58" y="64" width="22" height="14" rx="3" fill="#FDE68A" stroke={ink} strokeWidth="1.4" />
            <text x="122" y="76" textAnchor="end" fill="#FFFFFF" className="font-mono text-[11px] font-bold">PAY</text>
          </g>
        )

      case 'vector_db':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="17" fill="rgba(15,23,42,0.13)" />
            <path d="M 52 72 L 52 84 L 94 104 L 136 84 L 136 72 Z" fill="#7E22CE" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,50 136,72 94,94 52,72" fill="#F3E8FF" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <line x1="72" y1="42" x2="116" y2="30" stroke="#9333EA" strokeWidth="2" />
            <line x1="94" y1="22" x2="94" y2="56" stroke="#9333EA" strokeWidth="2" />
            <circle cx="94" cy="36" r="10" fill="#A855F7" stroke={ink} strokeWidth="1.6" />
            <circle cx="72" cy="42" r="6" fill="#C084FC" stroke={ink} strokeWidth="1.4" />
            <circle cx="116" cy="30" r="6" fill="#E9D5FF" stroke={ink} strokeWidth="1.4" />
          </g>
        )

      case 'data_warehouse':
      case 'aws_redshift':
        return (
          <g>
            <ellipse cx="94" cy="99" rx="48" ry="18" fill="rgba(15,23,42,0.14)" />
            <path d="M 46 66 L 46 80 L 94 104 L 142 80 L 142 66 Z" fill="#1D4ED8" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,42 142,66 94,90 46,66" fill="#DBEAFE" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            {[
              { x: 64, y: 34 },
              { x: 90, y: 24 },
              { x: 108, y: 40 },
            ].map((p, i) => (
              <g key={i} transform={`translate(${p.x}, ${p.y})`}>
                <path d="M 0 6 L 0 28 A 10 4 0 0 0 20 28 L 20 6 Z" fill="#3B82F6" stroke={ink} strokeWidth="1.5" />
                <ellipse cx="10" cy="6" rx="10" ry="4" fill="#93C5FD" stroke={ink} strokeWidth="1.5" />
              </g>
            ))}
          </g>
        )

      case 'secrets_vault':
      case 'aws_secrets_manager':
      case 'distributed_lock':
        return (
          <g>
            <polygon points="50,62 94,40 138,62 94,84" transform="translate(0, 14)" fill="rgba(15,23,42,0.13)" />
            <polygon points="50,40 94,62 94,92 50,70" fill="#B45309" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="94,62 138,40 138,70 94,92" fill="#78350F" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="50,40 94,18 138,40 94,62" fill="#FDE68A" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <circle cx="116" cy="64" r="10" fill="#F59E0B" stroke={ink} strokeWidth="1.6" />
            <circle cx="116" cy="64" r="4" fill="#FEF3C7" stroke={ink} strokeWidth="1.3" />
          </g>
        )

      case 'graphql_api':
        return (
          <g>
            <ellipse cx="94" cy="96" rx="44" ry="16" fill="rgba(15,23,42,0.12)" />
            <polygon points="94,20 130,41 130,83 94,104 58,83 58,41" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="94,30 122,78 66,78" fill="none" stroke="#BE123C" strokeWidth="2.2" strokeLinejoin="round" />
            {[
              [94, 20],
              [130, 41],
              [130, 83],
              [94, 104],
              [58, 83],
              [58, 41],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="5.5" fill="#E11D48" stroke={ink} strokeWidth="1.3" />
            ))}
          </g>
        )

      case 'service_mesh':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="46" ry="17" fill="rgba(15,23,42,0.12)" />
            <ellipse cx="94" cy="62" rx="40" ry="18" fill="#CFFAFE" stroke="#0891B2" strokeWidth="2.2" />
            {[
              { x: 66, y: 48 },
              [122, 48],
              [66, 76],
              [122, 76],
            ].map((p, idx) => {
              const px = Array.isArray(p) ? p[0] : p.x
              const py = Array.isArray(p) ? p[1] : p.y
              return (
                <circle key={idx} cx={px} cy={py} r="8.5" fill="#06B6D4" stroke={ink} strokeWidth="1.5" />
              )
            })}
            <polygon points="94,30 108,42 94,54 80,42" fill="#0E7490" stroke={ink} strokeWidth="1.5" />
          </g>
        )

      case 'postgres_sql':
        return (
          <g>
            <ellipse cx="94" cy="99" rx="42" ry="16" fill="rgba(15,23,42,0.14)" />
            <path d="M 56 36 L 56 84 A 38 15 0 0 0 132 84 L 132 36 Z" fill="#0284C7" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="36" rx="38" ry="15" fill="#BAE6FD" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="54" rx="38" ry="12" fill="none" stroke="#7DD3FC" strokeWidth="2" />
            <text x="94" y="75" textAnchor="middle" fill="#FFFFFF" className="font-mono text-[10px] font-bold">SQL</text>
          </g>
        )

      case 'mongodb_nosql':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="16" fill="rgba(15,23,42,0.13)" />
            <polygon points="94,26 136,48 94,70 52,48" transform="translate(0, 26)" fill="#16A34A" stroke={ink} strokeWidth={sw} />
            <polygon points="94,26 136,48 94,70 52,48" transform="translate(0, 14)" fill="#22C55E" stroke={ink} strokeWidth={sw} />
            <polygon points="94,26 136,48 94,70 52,48" fill="#DCFCE7" stroke={ink} strokeWidth={sw} />
            <text x="94" y="52" textAnchor="middle" fill="#15803D" className="font-mono text-[10px] font-bold">{'{ }'}</text>
          </g>
        )

      case 'timeseries_db':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="16" fill="rgba(15,23,42,0.13)" />
            <path d="M 54 68 L 54 84 A 40 15 0 0 0 134 84 L 134 68 Z" fill="#0F766E" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="68" rx="40" ry="15" fill="#CCFBF1" stroke={ink} strokeWidth={sw} />
            <polyline points="62,56 76,38 90,48 106,26 126,38" fill="none" stroke="#14B8A6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="106" cy="26" r="4.5" fill="#5EEAD4" stroke={ink} strokeWidth="1.4" />
          </g>
        )

      case 'graph_db':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="16" fill="rgba(15,23,42,0.12)" />
            <line x1="66" y1="70" x2="94" y2="42" stroke="#4F46E5" strokeWidth="2.4" />
            <line x1="124" y1="68" x2="94" y2="42" stroke="#4F46E5" strokeWidth="2.4" />
            <line x1="94" y1="42" x2="94" y2="82" stroke="#4F46E5" strokeWidth="2.4" />
            <line x1="66" y1="70" x2="124" y2="68" stroke="#6366F1" strokeWidth="2" />
            <circle cx="94" cy="42" r="11" fill="#4F46E5" stroke={ink} strokeWidth="1.7" />
            <circle cx="66" cy="70" r="8" fill="#818CF8" stroke={ink} strokeWidth="1.5" />
            <circle cx="124" cy="68" r="8" fill="#818CF8" stroke={ink} strokeWidth="1.5" />
            <circle cx="94" cy="82" r="7.5" fill="#A5B4FC" stroke={ink} strokeWidth="1.5" />
          </g>
        )

      case 'feature_flags':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="38" ry="15" fill="rgba(15,23,42,0.12)" />
            <rect x="64" y="24" width="6" height="68" rx="3" fill="#475569" stroke={ink} strokeWidth="1.5" />
            <path d="M 70 28 L 132 38 L 70 54 Z" fill="#7C3AED" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <path d="M 70 50 L 122 58 L 70 70 Z" fill="#C4B5FD" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          </g>
        )

      case 'audit_log':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="42" ry="16" fill="rgba(15,23,42,0.13)" />
            <rect x="54" y="26" width="80" height="64" rx="8" fill="#475569" stroke={ink} strokeWidth={sw} />
            <line x1="66" y1="42" x2="118" y2="42" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="66" y1="54" x2="112" y2="54" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="66" y1="66" x2="104" y2="66" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="118" cy="74" r="10" fill="#10B981" stroke={ink} strokeWidth="1.5" />
            <path d="M 114 74 L 117 77 L 122 71" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )

      case 'zapier_make':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="44" ry="16" fill="rgba(15,23,42,0.12)" />
            <circle cx="94" cy="56" r="28" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.2" />
            <path d="M 94 34 V 78 M 72 56 H 116 M 78 40 L 110 72 M 110 40 L 78 72" stroke="#F97316" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="94" cy="56" r="9" fill="#EA580C" stroke={ink} strokeWidth="1.5" />
          </g>
        )

      case 'airflow_etl':
      case 'etl_pipeline':
      case 'rag_indexer':
        return (
          <g>
            <polygon points="34,64 124,20 154,36 64,80" transform="translate(0, 14)" fill="rgba(15,23,42,0.12)" />
            <polygon points="34,64 64,80 64,90 34,74" fill="#0D9488" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="64,80 154,36 154,46 64,90" fill="#0F766E" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="34,64 124,20 154,36 64,80" fill="#CCFBF1" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
            <rect x="54" y="48" width="22" height="16" rx="4" fill="#14B8A6" stroke={ink} strokeWidth="1.5" />
            <rect x="86" y="34" width="22" height="16" rx="4" fill="#06B6D4" stroke={ink} strokeWidth="1.5" />
            <rect x="112" y="46" width="22" height="16" rx="4" fill="#10B981" stroke={ink} strokeWidth="1.5" />
          </g>
        )

      case 'temporal_workflow':
      case 'aws_step_functions':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="42" ry="16" fill="rgba(15,23,42,0.13)" />
            <ellipse cx="94" cy="74" rx="34" ry="14" fill="#4338CA" stroke={ink} strokeWidth={sw} />
            <rect x="86" y="42" width="16" height="32" rx="4" fill="#A5B4FC" stroke={ink} strokeWidth="1.5" />
            <ellipse cx="94" cy="40" rx="34" ry="14" fill="#6366F1" stroke={ink} strokeWidth={sw} />
            <ellipse cx="94" cy="40" rx="20" ry="7" fill="#E0E7FF" />
          </g>
        )

      case 'rpa_bot':
        return (
          <g>
            <ellipse cx="94" cy="98" rx="42" ry="16" fill="rgba(15,23,42,0.13)" />
            <rect x="54" y="32" width="80" height="54" rx="14" fill="#9333EA" stroke={ink} strokeWidth={sw} />
            <rect x="64" y="44" width="60" height="22" rx="8" fill="#1E293B" />
            <circle cx="80" cy="55" r="5" fill="#E9D5FF" />
            <circle cx="108" cy="55" r="5" fill="#E9D5FF" />
            <line x1="94" y1="32" x2="94" y2="20" stroke={ink} strokeWidth="2.4" />
            <circle cx="94" cy="18" r="4.5" fill="#C084FC" stroke={ink} strokeWidth="1.4" />
          </g>
        )
    }
  }

  return (
    <div className={cn('relative select-none', compact ? 'size-full' : 'w-[188px]')}>
      <svg viewBox="0 0 188 118" className="w-full overflow-visible" aria-hidden="true">
        {renderShape()}

        {/* Bottleneck / Warning status dot */}
        {!compact && health !== 'healthy' && (
          <circle
            cx="148"
            cy="24"
            r="6.5"
            fill={health === 'bottleneck' ? '#EF4444' : '#F59E0B'}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        )}
      </svg>

      {/* Crisp Pill Nameplate below every 3D shape so the 3D object stays completely unobstructed */}
      {!compact && name && (
        <div className="pointer-events-none -mt-1.5 flex justify-center">
          <div
            className={cn(
              'inline-flex max-w-[178px] items-center gap-1.5 overflow-hidden rounded-full border bg-white/95 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-slate-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/95 dark:text-slate-100',
              isSelected
                ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                : isActive
                  ? 'border-emerald-600 ring-2 ring-emerald-500/25'
                  : 'border-slate-800 dark:border-slate-600',
            )}
          >
            <ModuleSvgIcon
              type={type}
              className="size-3.5 text-slate-700 dark:text-slate-300"
              strokeWidth={2.2}
            />
            <span className="truncate">{name}</span>
            {subtitle && (
              <span className="max-w-[92px] shrink-0 truncate rounded bg-slate-200/80 px-1 text-[8.5px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {subtitle}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
