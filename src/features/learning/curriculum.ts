const PROGRESS_STORAGE_KEY = 'design-studio-academy-progress-v1'

export function lessonKeyForArch(archId: string): string {
  return `arch:${archId}`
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
