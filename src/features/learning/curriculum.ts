export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced'

export interface CourseTrack {
  id: string
  number: string
  title: string
  subtitle: string
  level: CourseLevel
  durationLabel: string
  accentClass: string
  modules: Array<{
    architectureId: string
    problemId: string
    lessonTitle: string
    minutes: number
  }>
}

const PROGRESS_STORAGE_KEY = 'design-studio-academy-progress-v1'

export function lessonKeyForArch(archId: string): string {
  return `arch:${archId}`
}

export function lessonKeyForProblem(problemId: string): string {
  return `ds:${problemId}`
}

export function loadCompletedLessonIds(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string')
    }
  } catch {
    // Ignore storage read errors
  }
  return []
}

export function saveCompletedLessonIds(ids: string[]): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Ignore storage write errors
  }
}

export const COURSE_TRACKS: CourseTrack[] = [
  {
    id: 'track-caching-gateways',
    number: 'Course 01',
    title: 'Low-Latency Caching & Traffic Gateways',
    subtitle:
      'Protect downstream databases using edge rate limiting, token/sliding windows, and O(1) LRU eviction caches.',
    level: 'Beginner',
    durationLabel: '45 min · 4 labs',
    accentClass: 'bg-indigo-500',
    modules: [
      {
        architectureId: 'rate-limiter',
        problemId: 'sliding-window-limiter',
        lessonTitle: 'API Rate Limiting & Sliding Window Queues',
        minutes: 20,
      },
      {
        architectureId: 'news-feed',
        problemId: 'lru-cache',
        lessonTitle: 'Social Timeline Caching & O(1) LRU Eviction',
        minutes: 25,
      },
    ],
  },
  {
    id: 'track-storage-transactions',
    number: 'Course 02',
    title: 'E-Commerce, Sharding & Financial Ledgers',
    subtitle:
      'Design ACID payment pipelines, fast hash-indexed lookups, and O(log n) sorted range scans at scale.',
    level: 'Intermediate',
    durationLabel: '50 min · 4 labs',
    accentClass: 'bg-emerald-500',
    modules: [
      {
        architectureId: 'ecommerce',
        problemId: 'two-sum',
        lessonTitle: 'High-Traffic Storefront & O(1) Hash Indexing',
        minutes: 25,
      },
      {
        architectureId: 'fintech-ledger',
        problemId: 'binary-search',
        lessonTitle: 'Double-Entry Ledger & Sorted Binary Search',
        minutes: 25,
      },
    ],
  },
  {
    id: 'track-cloud-realtime',
    number: 'Course 03',
    title: 'Cloud Microservices & Realtime Collaboration',
    subtitle:
      'Scale Kubernetes EKS meshes, traverse weighted dependency graphs, and sync live multiplayer sessions.',
    level: 'Intermediate',
    durationLabel: '55 min · 4 labs',
    accentClass: 'bg-sky-500',
    modules: [
      {
        architectureId: 'aws-k8s',
        problemId: 'bfs-service-routing',
        lessonTitle: 'AWS + EKS Mesh & Shortest-Hop Graph BFS',
        minutes: 30,
      },
      {
        architectureId: 'collab-workspace',
        problemId: 'reverse-linked-list',
        lessonTitle: 'Realtime WebSocket Canvas & Reverse Linked Lists',
        minutes: 25,
      },
    ],
  },
  {
    id: 'track-ai-streaming',
    number: 'Course 04',
    title: 'AI Agents, RAG Indexing & Media Pipelines',
    subtitle:
      'Orchestrate LLM copilots with vector/tree indexes, validate nested workflow syntax, and stream HLS video.',
    level: 'Advanced',
    durationLabel: '60 min · 5 labs',
    accentClass: 'bg-amber-500',
    modules: [
      {
        architectureId: 'rag-saas',
        problemId: 'bst-operations',
        lessonTitle: 'Enterprise RAG Copilot & Binary Search Trees',
        minutes: 30,
      },
      {
        architectureId: 'n8n-ai',
        problemId: 'valid-parentheses',
        lessonTitle: 'n8n Automation & Stack Expression Validation',
        minutes: 15,
      },
      {
        architectureId: 'video-streaming',
        problemId: 'sliding-window-limiter',
        lessonTitle: 'Global HLS Streaming & Edge Window Buffers',
        minutes: 15,
      },
    ],
  },
]
