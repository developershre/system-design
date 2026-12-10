import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const grpc_gatewayDefinition: ModuleDefinition = {
  type: 'grpc_gateway',
  label: 'gRPC / Protobuf Mesh',
  role: 'Ultra-fast binary HTTP/2 RPC & streaming',
  simpleAnalogy: 'Like switching from bulky paper letters to compressed binary telegraphs between internal microservices.',
  purpose:
    'Provides strongly typed Protobuf service contracts, HTTP/2 multiplexed streams, and low-CPU binary serialization between internal tiers.',
  howItWorks:
    'Reuses single persistent HTTP/2 connections with bidirectional streaming and Protobuf codegen across Go, Rust, Java, and Node.',
  whenToUse: [
    'Latency-sensitive internal service-to-service communication under high RPS',
    'Bidirectional streaming between edge gateways, ML inference, and core APIs',
  ],
  connectsWith: ['API Gateway', 'Backend Server (Service)', 'Internal Traffic Guard (Mesh)'],
  scalingTip:
    'Remember standard L4 connection-level load balancers pin HTTP/2 streams—use Envoy/ALB L7 gRPC balancing or client-side LB.',
  examples: 'gRPC, Envoy gRPC-Web, ConnectRPC, Buf',
  column: 2,
  category: 'core',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('grpc_gateway'),
    schema: getConfigSchemaForModule('grpc_gateway'),
  },
}
