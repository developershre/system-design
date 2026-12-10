import { autoLayoutNodes } from '@/features/system-design/canvas/lib/layout'
import { DETAIL_LEVEL_META, GROUP_COLOR_META, normalizeModuleType } from '@/features/system-design/catalog/lib/modules'
import { getComponentArchetype } from '@/features/system-design/catalog/lib/componentConfig'
import {
  CONFIG_FIELD_SPECS,
  sanitizeConfigWithSpecs,
  sanitizeGeneratedConfig,
} from '@/features/system-design/catalog/lib/componentFields'
import type {
  ComponentRuntimeConfig,
  DesignDetailLevel,
  DesignEdge,
  DesignGroup,
  DesignNode,
  GenerationResponse,
  GroupColorId,
  HttpMethod,
  ModuleType,
} from '@/features/system-design/types'

export interface ParsedDesign {
  summary: string
  clientOutput?: string
  flow: string[]
  nodes: DesignNode[]
  edges: DesignEdge[]
  provider?: string
  model?: string
  detailLevel: DesignDetailLevel
}

export type SampleCategory =
  | 'Social & Realtime'
  | 'Cloud & Infrastructure'
  | 'AI & Automation'
  | 'Commerce & FinTech'
  | 'Media & Streaming'

export interface StarterPromptIdea {
  id: string
  title: string
  category: SampleCategory
  tagline: string
  tags: string[]
  defaultRps: number
  prompt: string
  pairedProblemId?: string
  pairedProblemTitle?: string
  pairedProblemWhy?: string
}

export const STARTER_PROMPTS: StarterPromptIdea[] = [
  {
    id: 'news-feed',
    title: 'Social News Feed',
    category: 'Social & Realtime',
    tagline: 'Ranked timelines with Redis fan-out cache, queues, and live WebSocket alerts.',
    tags: ['CDN', 'Gateway', 'Redis Cache', 'WebSocket', 'SQL'],
    defaultRps: 15000,
    pairedProblemId: 'leetcode-lru-cache',
    pairedProblemTitle: 'LeetCode 146 · LRU Cache',
    pairedProblemWhy: 'Hot home-timeline entries stay in RAM via O(1) LRU eviction.',
    prompt:
      'A social media news feed where users post text and photos, follow creators, receive ranked home timelines in real time, search posts, and get push notifications.',
  },
  {
    id: 'rate-limiter',
    title: 'API Rate Limiter & Gateway',
    category: 'Cloud & Infrastructure',
    tagline: 'Edge gateway throttling abusive spikes with Redis counters, rules, and 429 fast-fail responses.',
    tags: ['API Gateway', 'Rate Limiter', 'Redis Cache', 'Service', 'Alerts'],
    defaultRps: 20000,
    pairedProblemId: 'leetcode-sliding-window-maximum',
    pairedProblemTitle: 'LeetCode 239 · Sliding Window Maximum',
    pairedProblemWhy: 'Sliding-window timestamp queues enforce exact req/sec ceilings per API key.',
    prompt:
      'A distributed API Gateway and rate limiter using Redis sliding-window counters, auth verification, protected backend microservices, and immediate HTTP 200 or 429 responses back to client apps.',
  },
  {
    id: 'aws-k8s',
    title: 'AWS + Kubernetes',
    category: 'Cloud & Infrastructure',
    tagline: 'Multi-tier AWS cloud stack with CloudFront, EKS pods, Lambda workers, RDS, and S3.',
    tags: ['CloudFront', 'EKS', 'Lambda', 'SQS/SNS', 'RDS', 'S3'],
    defaultRps: 25000,
    pairedProblemId: 'leetcode-word-ladder',
    pairedProblemTitle: 'LeetCode 127 · Word Ladder',
    pairedProblemWhy: 'Service mesh routing & dependency reachability traverse directed service graphs.',
    prompt:
      'A scalable AWS cloud platform using CloudFront, API Gateway, AWS Lambda functions, Kubernetes EKS clusters running Docker containers, SQS/SNS queues, RDS, DynamoDB, and S3 buckets inside a VPC.',
  },
  {
    id: 'n8n-ai',
    title: 'n8n AI Automation',
    category: 'AI & Automation',
    tagline: 'Webhook & cron triggered workflows orchestrated with an LLM agent and CRM sync.',
    tags: ['Webhook', 'n8n', 'AI Agent', 'S3', 'Alerts'],
    defaultRps: 2500,
    pairedProblemId: 'leetcode-valid-parentheses',
    pairedProblemTitle: 'LeetCode 20 · Valid Parentheses',
    pairedProblemWhy: 'Expression evaluators & workflow step parsers validate nested blocks with stacks.',
    prompt:
      'An n8n workflow automation platform triggered by webhooks and cron schedules that invokes an AI LLM agent, enriches customer records in a database, stores files in S3, and sends Slack/email notifications.',
  },
  {
    id: 'ecommerce',
    title: 'Multi-vendor Storefront',
    category: 'Commerce & FinTech',
    tagline: 'High-traffic marketplace with search, checkout, payment gateway, and async fulfillment.',
    tags: ['Gateway', 'Payments', 'Cache', 'Search', 'Postgres'],
    defaultRps: 12000,
    pairedProblemId: 'leetcode-two-sum',
    pairedProblemTitle: 'LeetCode 1 · Two Sum',
    pairedProblemWhy: 'O(1) hash lookups drive cart matching, SKU dedupe, and coupon application.',
    prompt:
      'A high-traffic e-commerce marketplace with storefront search, cart & checkout, Stripe/UPI payments, inventory reservations, async order fulfillment webhooks, and seller analytics.',
  },
  {
    id: 'rag-saas',
    title: 'Enterprise RAG Copilot',
    category: 'AI & Automation',
    tagline: 'Document ingestion pipeline, vector k-NN retrieval, and SSE-streamed cited answers.',
    tags: ['AI Agent', 'Vector DB', 'Search', 'S3', 'SSE Stream'],
    defaultRps: 4000,
    pairedProblemId: 'leetcode-kth-smallest-element-in-a-bst',
    pairedProblemTitle: 'LeetCode 230 · Kth Smallest Element in a BST',
    pairedProblemWhy: 'Tree-based metadata and vector indexes speed up ordered lookup and filtering.',
    prompt:
      'An AI document copilot where teams upload PDFs, trigger ingestion pipelines, index embeddings for hybrid search, stream LLM answers with citations, and audit usage metrics.',
  },
  {
    id: 'fintech-ledger',
    title: 'FinTech Payment Ledger',
    category: 'Commerce & FinTech',
    tagline: 'Double-entry SQL ledger, card/UPI charges, immutable audit logs, and instant receipts.',
    tags: ['Payments', 'Postgres', 'Audit Log', 'Queue', 'Alerts'],
    defaultRps: 8000,
    pairedProblemId: 'leetcode-binary-search',
    pairedProblemTitle: 'LeetCode 704 · Binary Search',
    pairedProblemWhy: 'Time-indexed ledger audits and B-Tree SQL scans rely on O(log n) binary search.',
    prompt:
      'A real-time FinTech payment and double-entry ledger API handling Stripe/UPI charges, idempotent webhooks, fraud verification, ACID Postgres persistence, immutable audit log compliance, and instant receipt push notifications.',
  },
  {
    id: 'video-streaming',
    title: 'Video Streaming & CDN',
    category: 'Media & Streaming',
    tagline: 'Chunked media upload, async worker transcoding, CloudFront HLS delivery, and cache.',
    tags: ['CloudFront', 'Workers', 'Queue', 'S3', 'Edge CDN'],
    defaultRps: 30000,
    pairedProblemId: 'leetcode-sliding-window-maximum',
    pairedProblemTitle: 'LeetCode 239 · Sliding Window Maximum',
    pairedProblemWhy: 'Chunk playback buffers and edge bandwidth gates run on FIFO window queues.',
    prompt:
      'A global live and on-demand video streaming platform using CloudFront edge delivery, creator video uploads to S3, async queue transcoding workers, playback metadata cache, and adaptive HLS streaming back to viewer devices.',
  },
  {
    id: 'collab-workspace',
    title: 'Collaborative Canvas',
    category: 'Social & Realtime',
    tagline: 'Multiplayer CRDT board powered by persistent WebSockets, Redis pub/sub, and Postgres.',
    tags: ['WebSocket', 'Redis', 'Compute', 'Postgres', 'WSS Push'],
    defaultRps: 10000,
    pairedProblemId: 'leetcode-reverse-linked-list',
    pairedProblemTitle: 'LeetCode 206 · Reverse Linked List',
    pairedProblemWhy: 'Ordered operation logs & undo stacks chain edits as linked node sequences.',
    prompt:
      'A multiplayer real-time collaborative whiteboard and document app using WebSocket hubs, Redis pub/sub state sync, CRDT compute servers, persistent Postgres snapshots, and sub-50ms live cursor broadcasts to connected clients.',
  },
  {
    id: 'ride-sharing',
    title: 'Ride Sharing Platform',
    category: 'Commerce & FinTech',
    tagline: 'Live location matching with geospatial indexes, dispatch queues, and trip ledgers.',
    tags: ['Maps', 'WebSocket', 'Geo Index', 'Kafka', 'Postgres'],
    defaultRps: 18000,
    prompt:
      'A global ride sharing platform that matches nearby riders and drivers using live geospatial indexes, surge pricing, WebSocket driver updates, trip and payment ledgers, Redis location caches, and an event queue for dispatch and receipts.',
  },
  {
    id: 'url-shortener',
    title: 'URL Shortener',
    category: 'Cloud & Infrastructure',
    tagline: 'Low-latency redirects with generated keys, cache, analytics, and abuse controls.',
    tags: ['Gateway', 'Base62', 'Redis', 'SQL', 'Analytics'],
    defaultRps: 40000,
    prompt:
      'A highly available URL shortener with custom and generated short keys, edge redirects, Redis hot-link caching, collision-safe SQL persistence, rate limiting, bot detection, and asynchronous click analytics.',
  },
  {
    id: 'notification-service',
    title: 'Global Notification Service',
    category: 'Cloud & Infrastructure',
    tagline: 'Reliable multi-channel fan-out across push, email, SMS, and in-app inboxes.',
    tags: ['Queue', 'Workers', 'Redis', 'SMS', 'Audit Log'],
    defaultRps: 22000,
    prompt:
      'A multi-channel notification platform that accepts events, applies user preferences and quiet hours, deduplicates notifications, fans out through reliable queues, and delivers push, email, SMS, and in-app messages with retries and delivery analytics.',
  },
  {
    id: 'search-autocomplete',
    title: 'Search & Autocomplete',
    category: 'Media & Streaming',
    tagline: 'Typeahead ranking with edge caches, inverted indexes, and trending signals.',
    tags: ['CDN', 'Search', 'Trie', 'Redis', 'Kafka'],
    defaultRps: 35000,
    prompt:
      'A low-latency search and autocomplete system using API gateways, edge caching, trie and prefix indexes, ranking services, Redis trending terms, Kafka indexing pipelines, and analytics feedback loops.',
  },
  {
    id: 'food-delivery',
    title: 'Food Delivery Marketplace',
    category: 'Commerce & FinTech',
    tagline: 'Restaurant discovery, order state machines, courier tracking, and payments.',
    tags: ['Maps', 'Payments', 'Queue', 'WebSocket', 'Postgres'],
    defaultRps: 14000,
    prompt:
      'A real-time food delivery marketplace with restaurant search, menus, cart checkout, payment authorization, order state machines, courier assignment, map location updates, push notifications, and merchant payout settlement.',
  },
  {
    id: 'live-auction',
    title: 'Live Auction Engine',
    category: 'Social & Realtime',
    tagline: 'Fair bid ordering, leaderboards, and instant outbid notifications.',
    tags: ['WebSocket', 'Redis', 'Queue', 'SQL', 'Payments'],
    defaultRps: 9000,
    prompt:
      'A high-concurrency live auction platform with authenticated bidding, Redis atomic bid reservations, ordered bid streams, WebSocket price updates, fraud checks, payment capture, and final winner settlement.',
  },
  {
    id: 'file-sync',
    title: 'Cloud File Sync',
    category: 'Cloud & Infrastructure',
    tagline: 'Chunked uploads, conflict-safe versions, and cross-device change notifications.',
    tags: ['S3', 'CDN', 'Queue', 'Metadata SQL', 'WebSocket'],
    defaultRps: 12000,
    prompt:
      'A cloud file synchronization service supporting chunked resumable uploads, deduplicated object storage, versioned metadata, offline conflict resolution, cross-device notifications, sharing permissions, and CDN downloads.',
  },
  {
    id: 'iot-telemetry',
    title: 'IoT Telemetry Platform',
    category: 'Cloud & Infrastructure',
    tagline: 'Device ingestion, stream processing, time-series storage, and alert rules.',
    tags: ['IoT Gateway', 'Kafka', 'Stream', 'Time Series', 'Alerts'],
    defaultRps: 50000,
    prompt:
      'A fleet-scale IoT telemetry platform that ingests device data over MQTT and HTTP, authenticates devices, buffers bursts with Kafka, processes rolling aggregates, stores time-series readings, and triggers threshold alerts.',
  },
  {
    id: 'analytics-pipeline',
    title: 'Product Analytics Pipeline',
    category: 'AI & Automation',
    tagline: 'Event collection, enrichment, warehouse queries, and real-time dashboards.',
    tags: ['Events', 'Kafka', 'Warehouse', 'Stream', 'BI'],
    defaultRps: 30000,
    prompt:
      'A product analytics platform that collects SDK events, validates and enriches payloads, streams through Kafka, writes to an analytics warehouse, computes business metrics, and serves dashboards with near-real-time reports.',
  },
  {
    id: 'ad-click',
    title: 'Ad Serving & Click Tracking',
    category: 'Media & Streaming',
    tagline: 'Low-latency targeting, bid evaluation, impression logs, and attribution.',
    tags: ['Edge CDN', 'Redis', 'Kafka', 'Data Warehouse', 'ML'],
    defaultRps: 60000,
    prompt:
      'A real-time advertising platform that performs low-latency audience targeting and ad selection, reserves campaign budgets, records impressions and clicks, validates fraud, streams attribution events, and reports conversion metrics.',
  },
  {
    id: 'gaming-leaderboard',
    title: 'Gaming Leaderboard',
    category: 'Social & Realtime',
    tagline: 'Regional rankings, score validation, real-time top-N updates, and rewards.',
    tags: ['Redis', 'WebSocket', 'Queue', 'SQL', 'Cache'],
    defaultRps: 45000,
    prompt:
      'A global multiplayer gaming leaderboard that validates score submissions, updates regional and global rankings in Redis sorted sets, broadcasts rank changes over WebSockets, persists seasons, and distributes verified rewards.',
  },
  {
    id: 'ticket-booking',
    title: 'Ticket Booking Engine',
    category: 'Commerce & FinTech',
    tagline: 'Seat inventory locks, virtual queues, checkout, and live availability.',
    tags: ['Queue', 'Redis Locks', 'Payments', 'Postgres', 'WebSocket'],
    defaultRps: 16000,
    prompt:
      'A high-demand ticket booking platform with virtual waiting rooms, geographic seat inventory, Redis distributed locks, idempotent checkout, payment capture, Postgres reservations, cancellation refunds, and live availability pushed to clients.',
  },
]

export function buildSampleArchitecturePreview(
  starterId: string,
  detailLevel: DesignDetailLevel = 'mid',
): ParsedDesign | null {
  const starter = STARTER_PROMPTS.find((s) => s.id === starterId)
  if (!starter) return null
  return hydrateGenerationResponse(
    synthesizeLocalArchitecture(starter.prompt, detailLevel),
    detailLevel,
  )
}

const MIN_DESCRIPTION_LENGTH = 12
const GENERATED_DNS_TARGET_TYPES = new Set<ModuleType>([
  'api_gateway',
  'aws_api_gateway',
  'load_balancer',
  'aws_alb',
  'reverse_proxy',
  'nginx_ingress',
  'service_mesh',
  'service',
  'graphql_api',
  'grpc_gateway',
  'aws_ec2',
  'aws_ecs',
  'aws_eks',
  'aws_lambda',
  'kubernetes',
  'webhook',
])

export function validateDescription(description: string): string | null {
  const trimmed = typeof description === 'string' ? description.trim() : ''
  if (!trimmed) {
    return 'Please describe the system you want to design.'
  }
  if (trimmed.length < MIN_DESCRIPTION_LENGTH) {
    return `Please add a bit more detail (at least ${MIN_DESCRIPTION_LENGTH} characters) so we can generate the architecture.`
  }
  return null
}

interface ServerGeneratePayload extends GenerationResponse {
  provider?: string
  model?: string
  error?: string
}

export function synthesizeLocalArchitecture(
  description: string,
  detailLevel: DesignDetailLevel,
): ServerGeneratePayload {
  const q = description.toLowerCase()
  const isAws = /\b(aws|ec2|lambda|s3|rds|dynamodb|sqs|sns|cloudfront|vpc)\b/.test(q)
  const isK8s = /\b(kubernetes|k8s|docker|eks|container|pod)\b/.test(q)
  const isAutomation = /\b(n8n|zapier|make|workflow|automation|webhook|cron|rpa|etl|airflow|temporal)\b/.test(q)
  const isAi = /\b(ai|llm|rag|agent|vector|embedding|copilot|chatbot|gemini|gpt|claude|openrouter)\b/.test(q)
  const isCommerce = /\b(shop|store|ecommerce|e-commerce|checkout|cart|payment|stripe|upi|marketplace|order|fintech|ledger)\b/.test(q)
  const isRideSharing = /\b(ride.?sharing|ride.?hailing|driver|rider|trip|dispatch)\b/.test(q)
  const isLedger = /\b(ledger|audit|fintech|compliance|double-entry)\b/.test(q)
  const isVideo = /\b(video|stream|transcod|hls|media|vod)\b/.test(q)
  const isRealtime =
    /\b(chat|websocket|realtime|real[\s-]?time|collab|multiplayer|feed|whiteboard|presence)\b/.test(q) ||
    /\blive (updates|presence|events|locations)\b/.test(q)
  const isAnalytics = /\b(analytics|warehouse|metrics|telemetry|iot|timeseries|bi)\b/.test(q)
  const isUrlShortener = /\b(url shortener|link shortener|short urls?)\b/.test(q)
  const hasAwsLambda = /\blambda\b/.test(q)
  const hasS3 = /\b(s3|bucket|object storage)\b/.test(q)
  const hasDynamoDb = /\b(dynamodb|dynamo db)\b/.test(q)
  const hasRds = /\b(rds|relational database|postgres|postgresql)\b/.test(q)
  const isDns = /\b(dns|route53|domain resolution|hostname)\b/.test(q)
  const hasNotifications = /\b(notification|alert|email|sms|push|slack)\b/.test(q)
  const hasBackgroundWork =
    isAutomation ||
    isVideo ||
    isAnalytics ||
    isCommerce ||
    isRealtime ||
    hasNotifications ||
    hasAwsLambda ||
    /\b(async|background|fulfillment|dispatch|ingestion|indexing|queue|sqs|sns|eventbridge)\b/.test(q)
  const isSocketRequest =
    isRealtime &&
    !isCommerce &&
    !isAi &&
    /\b(websocket|collab|multiplayer|whiteboard)\b/.test(q)

  const requestMethod: HttpMethod =
    isAutomation ||
    isVideo ||
    isCommerce ||
    isAi ||
    (isAnalytics && !isUrlShortener) ||
    (isRealtime && !isSocketRequest && !/\b(feed|timeline)\b/.test(q))
      ? 'POST'
      : 'GET'
  const requestPath = isAutomation
    ? '/webhooks/events'
    : isVideo
      ? '/videos'
      : isCommerce
        ? isRideSharing
          ? '/trips'
          : '/orders'
        : isAi
          ? '/chat/completions'
          : isUrlShortener
            ? '/abc123'
            : isAnalytics
              ? '/events'
              : isRealtime
                ? isSocketRequest
                  ? '/realtime'
                  : /\bchat\b/.test(q)
                    ? '/messages'
                    : '/feed'
                : hasNotifications
                  ? '/notifications'
                  : '/api/resource'
  const requestBody =
    requestMethod === 'GET'
      ? ''
      : JSON.stringify(
          isAutomation
            ? { event: 'sample', payload: {} }
            : isVideo
              ? { title: 'Sample video', sourceUrl: 'https://uploads.local/video.mp4' }
              : isCommerce
                ? { items: [{ sku: 'sample-item', quantity: 1 }] }
                : isAi
                  ? { message: 'How does the system work?' }
                  : isAnalytics
                    ? { event: 'sample', occurredAt: '2025-01-01T00:00:00Z' }
                    : hasNotifications
                      ? { recipientId: 'sample-user', message: 'Sample notification' }
                      : {},
        )
  const responseStatus =
    isAutomation ||
    isVideo ||
    (isAnalytics && !isCommerce && !isAi) ||
    (hasNotifications && !isCommerce && !isAi)
      ? 202
      : isCommerce
        ? 201
        : isSocketRequest
          ? 101
          : 200
  const responseBody = JSON.stringify(
    isAutomation ||
      isVideo ||
      (isAnalytics && !isCommerce && !isAi) ||
      (hasNotifications && !isCommerce && !isAi)
        ? { executionId: 'job_sample', status: 'accepted' }
      : isCommerce
        ? isRideSharing
          ? { tripId: 'trip_sample', status: 'matched' }
          : { orderId: 'order_sample', status: 'confirmed' }
        : isAi
          ? { answer: 'Sample response', citations: [] }
          : isSocketRequest
            ? { connected: true }
            : { data: [], requestId: 'request_sample' },
  )

  const components: Array<{ id: string; name: string; type: ModuleType; desc: string }> = []
  const links: Array<{ from: string; to: string; label: string }> = []
  const addNode = (id: string, name: string, type: ModuleType, desc: string) => {
    if (!components.some((c) => c.id === id)) components.push({ id, name, type, desc })
  }
  const addLink = (from: string, to: string, label: string) => {
    if (
      from !== to &&
      components.some((c) => c.id === from) &&
      components.some((c) => c.id === to) &&
      !links.some((l) => l.from === from && l.to === to)
    ) {
      links.push({ from, to, label })
    }
  }

  addNode('client', 'User App', 'client', 'Web and mobile user interface')
  const requestLabel = `${requestMethod} ${requestPath}`
  let entryTail = 'client'
  const routeNodes = ['client']

  if (isDns) {
    addNode('dns', isAws ? 'Route 53 DNS' : 'DNS Resolver', isAws ? 'aws_route53' : 'dns', 'Resolves api.local to the public entry point')
    addLink(entryTail, 'dns', 'DNS A lookup api.local')
    entryTail = 'dns'
    routeNodes.push('dns')
  }

  if (detailLevel === 'high') {
    addNode(
      'cdn',
      isAws ? 'CloudFront Edge' : 'Edge CDN',
      isAws ? 'aws_cloudfront' : 'cdn',
      'Serves static assets close to users and forwards API traffic',
    )
    addLink(entryTail, 'cdn', `HTTPS ${requestLabel}`)
    entryTail = 'cdn'
    routeNodes.push('cdn')
  }

  if (detailLevel !== 'low') {
    addNode('api_gw', 'API Gateway', 'api_gateway', 'Routes calls & enforces rate limits')
    addLink(entryTail, 'api_gw', `HTTPS ${requestLabel}`)
    entryTail = 'api_gw'
    routeNodes.push('api_gw')
    if (detailLevel === 'high' || /\b(auth|login|account|jwt|secure|identity)\b/.test(q)) {
      addNode('auth', 'Identity & Auth', isAws ? 'aws_cognito' : 'auth', 'Verifies user identity and request tokens')
      addLink(entryTail, 'auth', 'Verify request identity')
      entryTail = 'auth'
      routeNodes.push('auth')
    }
  }

  if (isAws && /\bvpc\b/.test(q)) {
    addNode('vpc', 'AWS Virtual Private Cloud', 'aws_vpc', 'Isolates private application and data traffic')
    addLink(entryTail, 'vpc', 'Route through private network')
    entryTail = 'vpc'
    routeNodes.push('vpc')
  }

  if (isAutomation) {
    addNode('webhook', 'Event Webhook', 'webhook', 'Receives external HTTP callbacks')
    addLink(entryTail, 'webhook', `POST ${requestPath}`)
    entryTail = 'webhook'
    routeNodes.push('webhook')
  }

  if (isSocketRequest) {
    addNode('ws_hub', 'Live Chat Socket', 'websocket', 'Keeps persistent live connections')
    addLink(entryTail, 'ws_hub', `WSS ${requestPath}`)
    entryTail = 'ws_hub'
    routeNodes.push('ws_hub')
  }

  const usesLoadBalancer =
    isK8s ||
    detailLevel === 'high' ||
    /\b(load.?balanc|high traffic|highly available|horizontal scale|multiple replicas)\b/.test(q)
  if (usesLoadBalancer) {
    addNode(
      'lb',
      isAws ? 'Application Load Balancer' : 'Load Balancer',
      isAws ? 'aws_alb' : 'load_balancer',
      'Routes each request to one healthy application replica',
    )
    addLink(entryTail, 'lb', 'Route request')
    entryTail = 'lb'
    routeNodes.push('lb')
    if (isK8s) {
      addNode(
        'k8s',
        isAws ? 'Amazon EKS Cluster' : 'Kubernetes Cluster',
        isAws ? 'aws_eks' : 'kubernetes',
        'Routes requests to healthy application pods',
      )
      addLink(entryTail, 'k8s', 'Route to healthy pods')
      entryTail = 'k8s'
      routeNodes.push('k8s')
    }
  }

  const computeIds = usesLoadBalancer ? ['server_main', 'server_replica'] : ['server_main']
  for (const computeId of computeIds) {
    addNode(
      computeId,
      computeId === 'server_replica'
        ? 'Application Replica'
        : isCommerce
          ? 'Orders & Store Service'
          : isAi
            ? 'AI Product Service'
            : isAutomation
              ? 'Workflow API Service'
              : 'Application Service',
      isAws && !isK8s ? 'aws_ec2' : 'service',
      'Validates the operation and coordinates its required dependencies',
    )
    addLink(entryTail, computeId, 'Forward request')
  }

  const syncRouteIds = [...routeNodes, ...computeIds]
  let syncTailIds = computeIds
  const appendSyncNode = (
    id: string,
    name: string,
    type: ModuleType,
    desc: string,
    label: string,
  ) => {
    addNode(id, name, type, desc)
    for (const tailId of syncTailIds) addLink(tailId, id, label)
    syncTailIds = [id]
    syncRouteIds.push(id)
  }

  if (isCommerce) {
    appendSyncNode('payments', 'Payment Processor', 'payment_gateway', 'Authorizes card and UPI charges', 'Authorize payment')
  }

  if (isAi && !isAutomation) {
    appendSyncNode('ai_brain', 'AI Assistant', 'ai_agent', 'Generates an answer using retrieved product context', 'Generate answer')
    appendSyncNode('vector_mem', 'Vector Search', 'vector_db', 'Retrieves semantically relevant documents', 'Search relevant context')
  }

  if (isVideo) {
    appendSyncNode(
      'files',
      isAws ? 'S3 Media Bucket' : 'Media Object Storage',
      isAws ? 'aws_s3' : 'object_storage',
      'Stores the uploaded source video and encoded segments',
      'Store uploaded video',
    )
  }

  if (isLedger) {
    appendSyncNode('audit', 'Immutable Audit Log', 'audit_log', 'Persists a tamper-evident record for the transaction', 'Append audit record')
  }

  const needsCache =
    requestMethod === 'GET' &&
    !isSocketRequest &&
    !isAi &&
    !isAutomation &&
    !isVideo &&
    (!isAnalytics || isUrlShortener)
  if (needsCache) {
    appendSyncNode('cache', 'Fast Memory Cache', 'cache', 'Serves hot reads and forwards misses to the origin', 'Cache lookup')
  }

  const dbType: ModuleType = isAws
    ? hasDynamoDb && !hasRds
      ? 'aws_dynamodb'
      : 'aws_rds'
    : isCommerce || isLedger
      ? 'postgres_sql'
      : 'database'
  appendSyncNode(
    'primary_db',
    isAws ? 'AWS SQL Database' : isCommerce || isLedger ? 'Transactional SQL Database' : 'Application Database',
    dbType,
    'Persists the application records required by the request',
    needsCache ? 'Read cache origin / write data' : 'Persist request data',
  )

  let asyncTailId: string | undefined
  if (hasBackgroundWork) {
    addNode(
      'queue',
      isAws ? 'AWS Message Queue' : 'Background Work Queue',
      (isCommerce && isAnalytics) || (isAnalytics && hasNotifications)
        ? isAws
          ? 'aws_kinesis'
          : 'event_stream'
        : isAws
          ? 'aws_sqs_sns'
          : 'queue',
      'Accepts work for processing after the client response',
    )
    for (const computeId of computeIds) addLink(computeId, 'queue', 'Enqueue background work')

    if (isAutomation) {
      addNode('n8n_flow', 'Workflow Engine', 'n8n', 'Runs the accepted multi-step workflow')
      addLink('queue', 'n8n_flow', 'Consume workflow job')
      asyncTailId = 'n8n_flow'
      if (isAi) {
        addNode('async_ai', 'Workflow AI Agent', 'ai_agent', 'Enriches the workflow with an AI decision')
        addLink(asyncTailId, 'async_ai', 'Run AI step')
        asyncTailId = 'async_ai'
      }
    } else if (isVideo) {
      addNode('transcoder', 'Transcode Workers', 'worker', 'Encodes adaptive HLS video segments')
      addLink('queue', 'transcoder', 'Consume transcode job')
      addLink('transcoder', 'files', 'Write HLS segments')
      asyncTailId = 'transcoder'
    } else if (isCommerce) {
      addNode('fulfillment_worker', 'Order Fulfillment Worker', 'worker', 'Reserves inventory and fulfills confirmed orders')
      addLink('queue', 'fulfillment_worker', 'Consume order-created event')
      asyncTailId = 'fulfillment_worker'
      if (isAnalytics) {
        addNode('etl_worker', 'Seller Analytics ETL', 'etl_pipeline', 'Aggregates seller and order events')
        addNode('warehouse', 'Analytics Warehouse', 'data_warehouse', 'Stores queryable historical metrics')
        addLink('queue', 'etl_worker', 'Consume analytics event')
        addLink('etl_worker', 'warehouse', 'Write aggregated metrics')
      }
    } else if (isAws && hasAwsLambda) {
      addNode('lambda_worker', 'AWS Lambda Worker', 'aws_lambda', 'Processes queue-triggered event jobs')
      addLink('queue', 'lambda_worker', 'Invoke Lambda for event')
      asyncTailId = 'lambda_worker'
      if (hasS3) {
        addNode('s3_files', 'AWS S3 Bucket', 'aws_s3', 'Stores files produced by asynchronous processing')
        addLink(asyncTailId, 's3_files', 'Write generated files')
        asyncTailId = 's3_files'
      }
      if (hasDynamoDb) {
        addNode('dynamo_records', 'AWS DynamoDB', 'aws_dynamodb', 'Stores low-latency key-value records')
        addLink(asyncTailId, 'dynamo_records', 'Persist event metadata')
        asyncTailId = 'dynamo_records'
      }
    } else if (isAnalytics) {
      addNode('etl_worker', 'Analytics ETL', 'etl_pipeline', 'Aggregates events for reporting')
      addNode('warehouse', 'Analytics Warehouse', 'data_warehouse', 'Stores queryable historical metrics')
      addLink('queue', 'etl_worker', 'Consume analytics batch')
      addLink('etl_worker', 'warehouse', 'Write aggregated metrics')
      if (hasNotifications) {
        addNode('notification_worker', 'Notification Worker', 'worker', 'Delivers analytics event status and user notifications')
        addLink('queue', 'notification_worker', 'Consume notification event')
        asyncTailId = 'notification_worker'
      } else {
        asyncTailId = 'etl_worker'
      }
    } else if (isRealtime) {
      addNode('fanout_worker', 'Event Fan-out Worker', 'worker', 'Distributes committed updates to live subscribers')
      addLink('queue', 'fanout_worker', 'Consume live event')
      if (!isSocketRequest) {
        addNode('ws_hub', 'Live Update Socket', 'websocket', 'Pushes committed updates to connected clients')
        addLink('fanout_worker', 'ws_hub', 'Publish live update')
        addLink('ws_hub', 'client', 'WSS live updates')
      }
      asyncTailId = 'fanout_worker'
    } else {
      addNode('background_worker', 'Background Worker', 'worker', 'Processes deferred fulfillment and delivery tasks')
      addLink('queue', 'background_worker', 'Consume background job')
      asyncTailId = 'background_worker'
    }
  }

  if (isRealtime && !isSocketRequest && hasBackgroundWork && !components.some((component) => component.id === 'ws_hub')) {
    addNode('ws_hub', 'Live Update Socket', 'websocket', 'Pushes committed updates to connected clients')
    const pushSourceId = isAnalytics && !isCommerce ? 'warehouse' : asyncTailId
    if (pushSourceId) addLink(pushSourceId, 'ws_hub', 'Publish live update')
    addLink('ws_hub', 'client', 'WSS live updates')
  }

  if (hasNotifications && hasBackgroundWork) {
    addNode('alerts', 'Email & Push Notifications', 'notifications', 'Delivers accepted work status and receipts')
    addLink(asyncTailId ?? 'queue', 'alerts', 'Deliver notification')
    addLink('alerts', 'client', 'Push Notification')
  }

  if (isSocketRequest) {
    addLink('ws_hub', 'client', 'WSS live updates')
  }

  if (detailLevel === 'high') {
    addNode('telemetry', 'Telemetry Event Stream', 'event_stream', 'Buffers metrics and traces outside the request path')
    addNode('monitor', 'Health & Logs Monitor', 'monitoring', 'Aggregates latency, error, and capacity signals')
    for (const computeId of computeIds) addLink(computeId, 'telemetry', 'Publish metrics asynchronously')
    addLink('telemetry', 'monitor', 'Consume telemetry')
  }

  const hasCache = components.some((component) => component.id === 'cache')
  const hasQueue = components.some((component) => component.id === 'queue')
  const hasAlerts = components.some((component) => component.id === 'alerts')
  const hasSocket = components.some((component) => component.id === 'ws_hub')
  const clientRequest = {
    method: requestMethod,
    path: requestPath,
    body: requestBody,
  }
  const clientResponse = {
    status: responseStatus,
    body: responseBody,
  }
  const clientOutput = isAutomation
    ? `Client receives HTTP 202 with an accepted workflow job id${hasAlerts ? ' and a later notification' : ''}.`
    : isAi
      ? `Client receives HTTP ${responseStatus} answer JSON over the request path${hasQueue ? ' while document ingestion continues asynchronously' : ''}.`
    : isVideo
      ? 'Client receives HTTP 202 with an accepted upload job id; transcoding and segment writes continue asynchronously.'
      : isCommerce
        ? isRideSharing
          ? `Client receives HTTP 201 with a trip confirmation after payment authorization and persistence${hasSocket ? '; live driver updates are pushed separately' : ''}.`
          : `Client receives HTTP 201 with an order confirmation after payment authorization and persistence${hasAlerts ? '; fulfillment and receipts continue asynchronously' : ''}.`
        : isRealtime
          ? `Client receives HTTP ${responseStatus} connection or feed data${hasSocket ? ' and separate live updates over WebSocket' : ''}.`
          : `Client receives HTTP ${responseStatus} JSON over the request path${hasAlerts ? ' with later push notifications' : ''}.`

  const levelLabel = DETAIL_LEVEL_META[detailLevel].label
  const componentName = (id: string) => components.find((component) => component.id === id)?.name ?? id
  const syncDependencyIds = syncRouteIds.slice(routeNodes.length + computeIds.length)
  const syncPathLabel = [
    ...routeNodes.slice(1).map(componentName),
    computeIds.map(componentName).join(' or '),
    ...syncDependencyIds.map(componentName),
  ].join(' -> ')
  const flow = [
    `User App sends ${requestLabel}${requestBody ? ` with ${requestBody}` : ''} through ${routeNodes.slice(1).map(componentName).join(' -> ') || 'the application entry point'}.`,
    `The synchronous route is ${syncPathLabel}${usesLoadBalancer ? '; the load balancer selects one application replica.' : '.'}`,
  ]
  if (hasCache) flow.push('Cache hits return without reading the downstream database; misses continue to storage.')
  if (hasQueue) flow.push('The application enqueues background work; the HTTP response returns before workers process that job.')
  flow.push(`The synchronous HTTP ${responseStatus} response returns to User App over the request path: ${responseBody}.`)
  if (hasSocket) flow.push('Live updates are pushed separately over the WebSocket connection.')
  if (hasAlerts) flow.push('Notifications are delivered later through an explicit push channel.')
  if (detailLevel === 'high') flow.push('Telemetry is published to an event stream and processed separately from user requests.')

  return {
    summary: `Synthesized a ${levelLabel} architecture (${components.length} components) with a single synchronous request path, alternative load-balanced replicas where appropriate, and separate asynchronous work.`,
    clientOutput,
    flow,
    components,
    links,
    clientRequest,
    clientResponse,
    provider: 'local-fallback',
  }
}

export function hydrateGenerationResponse(
  raw: ServerGeneratePayload,
  detailLevel: DesignDetailLevel,
): ParsedDesign {
  const seenIds = new Set<string>()
  const nodes: DesignNode[] = []

  for (const comp of raw.components ?? []) {
    if (!comp || typeof comp.id !== 'string' || typeof comp.name !== 'string') continue
    const id = comp.id.trim()
    const name = comp.name.trim()
    if (!id || !name || seenIds.has(id)) continue

    seenIds.add(id)
    const type = normalizeModuleType(comp.type)
    // Keep only the config fields this component type actually exposes; the
    // AI may not set simulator-managed values (client request, DNS, responses).
    const config = sanitizeGeneratedConfig(type, comp.config)
    nodes.push({
      id,
      type,
      name,
      desc: typeof comp.desc === 'string' ? comp.desc.trim() : '',
      x: 0,
      y: 0,
      ...(config ? { config } : {}),
    })
  }

  if (nodes.length < 2) {
    throw new Error('The AI service returned fewer than 2 valid components. Please try again.')
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const seenEdges = new Set<string>()
  const edges: DesignEdge[] = []

  for (const link of raw.links ?? []) {
    if (!link || typeof link.from !== 'string' || typeof link.to !== 'string') continue
    const from = link.from.trim()
    const to = link.to.trim()
    if (!from || !to || from === to) continue
    if (!nodeById.has(from) || !nodeById.has(to)) continue

    const pairKey = `${from}->${to}`
    if (seenEdges.has(pairKey)) continue
    seenEdges.add(pairKey)

    edges.push({
      id: `edge_${from}_${to}`,
      from,
      to,
      label: typeof link.label === 'string' ? link.label.trim().slice(0, 80) : '',
    })
  }

  const generatedRequest = raw.clientRequest
  const requestMethods = new Set<HttpMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
  const method = generatedRequest && requestMethods.has(generatedRequest.method)
    ? generatedRequest.method
    : 'GET'
  const rawPath = generatedRequest?.path?.trim()
  const path = rawPath && rawPath.startsWith('/') && !rawPath.startsWith('//') ? rawPath : '/'
  const requestBody =
    method === 'GET' || typeof generatedRequest?.body !== 'string'
      ? ''
      : generatedRequest.body.slice(0, 2000)
  const clientNode = nodes.find((node) => node.type === 'client')
  if (clientNode) {
    clientNode.config = {
      ...clientNode.config,
      httpMethod: method,
      requestUrl: `http://api.local${path}`,
      requestBody,
    }
  }

  const generatedResponse = raw.clientResponse
  const responseStatus =
    generatedResponse &&
    Number.isInteger(generatedResponse.status) &&
    generatedResponse.status >= 100 &&
    generatedResponse.status <= 599
      ? generatedResponse.status
      : 200
  const responseBody =
    generatedResponse && typeof generatedResponse.body === 'string'
      ? generatedResponse.body.slice(0, 1600)
      : '{"ok":true}'
  for (const node of nodes) {
    if (node.type === 'client' || getComponentArchetype(node.type) === 'queue') continue
    node.config = {
      ...node.config,
      responseStatus,
      responseBody,
    }
  }

  const dnsNodes = nodes.filter((node) => node.type === 'dns' || node.type === 'aws_route53')
  if (dnsNodes.length > 0) {
    const client = nodes.find((node) => node.type === 'client')
    const outgoing = new Map<string, DesignEdge[]>()
    for (const edge of edges) {
      outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge])
    }

    const pending = client ? [client.id] : []
    const visited = new Set<string>()
    let dnsTarget: DesignNode | undefined
    let dnsNextHop: DesignNode | undefined
    let fallbackTarget: DesignNode | undefined
    while (pending.length > 0 && !dnsTarget) {
      const currentId = pending.shift()
      if (!currentId || visited.has(currentId)) continue
      visited.add(currentId)
      for (const edge of outgoing.get(currentId) ?? []) {
        const target = nodeById.get(edge.to)
        if (!target || target.type === 'client') continue
        const isDnsNode = target.type === 'dns' || target.type === 'aws_route53'
        if (isDnsNode) {
          pending.push(target.id)
          continue
        }
        if (GENERATED_DNS_TARGET_TYPES.has(target.type)) {
          dnsTarget = target
          break
        }
        if (!dnsNextHop && dnsNodes.some((dnsNode) => dnsNode.id === edge.from)) {
          dnsNextHop = target
        }
        if (!fallbackTarget) fallbackTarget = target
        pending.push(target.id)
      }
    }

    // Every generated DNS design needs a registered endpoint IP, otherwise the
    // simulator's resolution stage reports "no component is registered at that IP".
    const resolvedTarget = dnsTarget ?? dnsNextHop ?? fallbackTarget
    if (resolvedTarget) {
      const ipAddress = '10.0.0.254'
      resolvedTarget.config = { ...resolvedTarget.config, ipAddress }
      for (const dnsNode of dnsNodes) {
        dnsNode.config = {
          ...dnsNode.config,
          dnsRecords: `api.local=${ipAddress}`,
        }
      }
    }
  }

  const clientNodes = nodes.filter((node) => node.type === 'client')
  if (clientNodes.length !== 1 || !edges.some((edge) => edge.from === clientNodes[0]?.id)) {
    throw new Error('The AI architecture must include one connected client entry point. Please try again.')
  }
  if (edges.length === 0) {
    throw new Error('The AI architecture has no connected request flow. Please try again.')
  }

  const flow = Array.isArray(raw.flow)
    ? raw.flow.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
    : []

  return {
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim()
        : 'AI-generated system architecture.',
    clientOutput:
      typeof raw.clientOutput === 'string' && raw.clientOutput.trim()
        ? raw.clientOutput.trim()
        : undefined,
    flow,
    nodes: autoLayoutNodes(nodes, edges),
    edges,
    provider: typeof raw.provider === 'string' ? raw.provider : undefined,
    model: typeof raw.model === 'string' ? raw.model : undefined,
    detailLevel,
  }
}

export async function generateDesign(
  description: string,
  detailLevel: DesignDetailLevel,
  trafficRps = 5000,
): Promise<ParsedDesign> {
  const normalizedDescription = typeof description === 'string' ? description : ''
  const validationError = validateDescription(normalizedDescription)
  if (validationError) {
    throw new Error(validationError)
  }

  let res: Response
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        description: normalizedDescription.trim(),
        detailLevel,
        trafficRps,
      }),
    })
  } catch {
    throw new Error(
      'Could not reach the architecture service. Make sure the dev server is running (npm run dev), then try again.',
    )
  }

  if (res.status === 404) {
    return hydrateGenerationResponse(
      synthesizeLocalArchitecture(normalizedDescription.trim(), detailLevel),
      detailLevel,
    )
  }

  const payload = (await res.json().catch(() => null)) as ServerGeneratePayload | null

  if (!res.ok) {
    throw new Error(
      payload?.error || `Could not generate architecture (${res.status}). Please try again.`,
    )
  }

  if (!payload) {
    throw new Error('Empty response from architecture service. Please try again.')
  }

  return hydrateGenerationResponse(payload, detailLevel)
}

export function createNodeId(type: ModuleType): string {
  return `${type}_${Math.random().toString(36).slice(2, 8)}`
}

export function exportToMermaid(nodes: DesignNode[], edges: DesignEdge[]): string {
  const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, '_')
  const safeLabel = (text: string) => text.replace(/"/g, "'")

  const lines = ['flowchart LR']
  for (const node of nodes) {
    lines.push(`  ${safeId(node.id)}["${safeLabel(node.name)}"]`)
  }
  for (const edge of edges) {
    const labelPart = edge.label ? `|"${safeLabel(edge.label)}"|` : ''
    lines.push(`  ${safeId(edge.from)} -->${labelPart} ${safeId(edge.to)}`)
  }
  return lines.join('\n')
}

export interface SanitizedWorkspace {
  prompt: string
  detailLevel: DesignDetailLevel
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  summary: string
  clientOutput?: string
  flow: string[]
}

const UNSAFE_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function parseJsonSafe(rawText: string): unknown {
  return JSON.parse(rawText, (key, value) => (UNSAFE_JSON_KEYS.has(key) ? undefined : value))
}

function clampCoord(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(-20000, Math.min(20000, Math.round(val)))
    : fallback
}

function clampInt(raw: unknown, min: number, max: number): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined
  return Math.max(min, Math.min(max, Math.round(raw)))
}

function sanitizeNodeConfig(raw: unknown): ComponentRuntimeConfig | undefined {
  // Type-agnostic pass for imported workspaces; constraints live in the shared
  // CONFIG_FIELD_SPECS registry so inspector, prompt, and AI stay in sync.
  return sanitizeConfigWithSpecs(raw, CONFIG_FIELD_SPECS)
}

export function sanitizeWorkspaceObject(raw: unknown): SanitizedWorkspace | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (!Array.isArray(record.nodes) || !Array.isArray(record.edges)) return null

  const seenNodeIds = new Set<string>()
  const nodes: DesignNode[] = []

  for (const item of record.nodes.slice(0, 250)) {
    if (!item || typeof item !== 'object') continue
    const n = item as Record<string, unknown>
    const id = typeof n.id === 'string' ? n.id.trim().slice(0, 80) : ''
    if (!id || seenNodeIds.has(id)) continue
    seenNodeIds.add(id)
    const rawType = typeof n.type === 'string' ? n.type : undefined
    const name = typeof n.name === 'string' && n.name.trim() ? n.name.trim().slice(0, 120) : 'Module'
    const desc = typeof n.desc === 'string' ? n.desc.trim().slice(0, 500) : ''
    const config = sanitizeNodeConfig(n.config)
    nodes.push({
      id,
      type: normalizeModuleType(rawType),
      name,
      desc,
      x: clampCoord(n.x, 240),
      y: clampCoord(n.y, 200),
      ...(config ? { config } : {}),
    })
  }

  const seenEdgeIds = new Set<string>()
  const edges: DesignEdge[] = []
  for (const item of record.edges.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const e = item as Record<string, unknown>
    const from = typeof e.from === 'string' ? e.from.trim() : ''
    const to = typeof e.to === 'string' ? e.to.trim() : ''
    if (!from || !to || from === to || !seenNodeIds.has(from) || !seenNodeIds.has(to)) continue
    const rawId =
      typeof e.id === 'string' && e.id.trim()
        ? e.id.trim().slice(0, 100)
        : `edge_${from}_${to}`
    if (seenEdgeIds.has(rawId)) continue
    seenEdgeIds.add(rawId)
    const label = typeof e.label === 'string' ? e.label.trim().slice(0, 80) : ''
    const waypoint =
      e.waypoint && typeof e.waypoint === 'object'
        ? {
            x: clampCoord((e.waypoint as Record<string, unknown>).x, 0),
            y: clampCoord((e.waypoint as Record<string, unknown>).y, 0),
          }
        : undefined
    const routeBend = e.routeBend === 'flip' ? 'flip' : e.routeBend === 'auto' ? 'auto' : undefined
    edges.push({ id: rawId, from, to, label, ...(waypoint ? { waypoint } : {}), ...(routeBend ? { routeBend } : {}) })
  }

  const groups: DesignGroup[] = []
  if (Array.isArray(record.groups)) {
    const seenGroupIds = new Set<string>()
    for (const item of record.groups.slice(0, 100)) {
      if (!item || typeof item !== 'object') continue
      const g = item as Record<string, unknown>
      const id = typeof g.id === 'string' ? g.id.trim().slice(0, 80) : ''
      if (!id || seenGroupIds.has(id)) continue
      const rawMembers = Array.isArray(g.nodeIds) ? g.nodeIds : []
      const nodeIds = rawMembers
        .filter((nid): nid is string => typeof nid === 'string' && seenNodeIds.has(nid))
      let bounds: DesignGroup['bounds']
      if (g.bounds && typeof g.bounds === 'object') {
        const b = g.bounds as Record<string, unknown>
        const bx = clampCoord(b.x, 0)
        const by = clampCoord(b.y, 0)
        const bw = clampInt(b.width, 120, 20000)
        const bh = clampInt(b.height, 80, 20000)
        if (bw !== undefined && bh !== undefined) {
          bounds = { x: bx, y: by, width: bw, height: bh }
        }
      }
      if (nodeIds.length === 0 && !bounds) continue
      seenGroupIds.add(id)
      const color =
        typeof g.color === 'string' && g.color in GROUP_COLOR_META
          ? (g.color as GroupColorId)
          : 'indigo'
      const name = typeof g.name === 'string' && g.name.trim() ? g.name.trim().slice(0, 80) : 'Group'
      groups.push({
        id,
        name,
        color,
        nodeIds: Array.from(new Set(nodeIds)),
        ...(bounds ? { bounds } : {}),
      })
    }
  }

  const detailLevel: DesignDetailLevel =
    record.detailLevel === 'low' || record.detailLevel === 'mid' || record.detailLevel === 'high'
      ? record.detailLevel
      : 'mid'

  const flow = Array.isArray(record.flow)
    ? record.flow
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 300))
        .slice(0, 12)
    : []

  return {
    prompt: typeof record.prompt === 'string' ? record.prompt.slice(0, 4000) : '',
    detailLevel,
    nodes,
    edges,
    groups,
    summary: typeof record.summary === 'string' ? record.summary.slice(0, 2000) : '',
    ...(typeof record.clientOutput === 'string' && record.clientOutput.trim()
      ? { clientOutput: record.clientOutput.trim().slice(0, 1500) }
      : {}),
    flow,
  }
}

export function sanitizeWorkspaceJson(rawText: string): SanitizedWorkspace | null {
  if (typeof rawText !== 'string' || rawText.length > 512 * 1024) return null
  const parsed = parseJsonSafe(rawText)
  return sanitizeWorkspaceObject(parsed)
}
