export function pageCacheLimit(value?: string): number {
  const raw = value?.trim() ?? ''
  const limit = Number(raw)
  return /^\d+$/.test(raw) && Number.isSafeInteger(limit) ? limit : 10
}

// Keep the current route first. Only inactive entries count toward the limit.
// Never derive this list from open tabs: evicted pages must not remount on close.
export function cacheOrder(previous: string[], active: string, eligible: Set<string>, limit: number): string[] {
  const inactive = previous.filter(path => path !== active && eligible.has(path))
  return [active, ...inactive.slice(0, limit)]
}
