import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'
import { dictLookup, type createDictCache } from './dict-cache'

export const DictContext = createContext<ReturnType<typeof createDictCache> | null>(null)

export function useDictCache() {
  const cache = useContext(DictContext)
  if (!cache) throw new Error('Dictionary access requires a DictProvider')
  return cache
}

export function useDict(code: string) {
  const cache = useDictCache()
  const subscribe = useCallback((listener: () => void) => cache.subscribe(code, listener), [cache, code])
  const read = () => cache.snapshot(code)
  const { options, loading, error, revision } = useSyncExternalStore(subscribe, read, read)
  useEffect(() => { void cache.load(code) }, [cache, code, revision])
  const lookup = useMemo(() => dictLookup(options), [options])
  const refresh = useCallback(() => cache.load(code, true), [cache, code])
  return { options, loading, error, refresh, ...lookup }
}
