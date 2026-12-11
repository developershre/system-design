import type { SampleCategory } from '@/features/system-design/architect/lib/generator'

const ARTWORK_BY_CATEGORY: Record<SampleCategory, string> = {
  'Social & Realtime': '/images/architecture-social.svg',
  'Cloud & Infrastructure': '/images/architecture-cloud.svg',
  'AI & Automation': '/images/architecture-ai.svg',
  'Commerce & FinTech': '/images/architecture-commerce.svg',
  'Media & Streaming': '/images/architecture-streaming.svg',
}

export function getArchitectureArtwork(category: SampleCategory): string {
  return ARTWORK_BY_CATEGORY[category]
}
