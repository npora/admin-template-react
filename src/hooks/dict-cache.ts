import type { DictOption } from '../api/modules/dict.ts'

export type DictValue = string | number | null | undefined
export function dictLookup(options: readonly DictOption[]) {
  const getOption = (value: DictValue) =>
    value == null ? undefined : options.find(option => option.value === String(value))
  const getLabel = (value: DictValue) =>
    getOption(value)?.label ?? (value == null || value === '' ? '—' : String(value))
  return { getOption, getLabel }
}

interface Snapshot {
  options: readonly DictOption[]
  loading: boolean
  error: unknown
  revision: number
}
interface Entry {
  snapshot: Snapshot
  expires: number
  controller: AbortController
  result: Promise<readonly DictOption[]>
}

const ttl = 5 * 60 * 1000
const capacity = 100

// Each authenticated provider owns its cache. No credentials or data persist on disk.
export function createDictCache(
  fetchOptions: (code: string, signal: AbortSignal) => Promise<DictOption[]>,
  onError: (error: unknown) => void,
  now = Date.now
) {
  const entries = new Map<string, Entry>()
  const listeners = new Map<string, Set<() => void>>()
  let empty: Snapshot = { options: [], loading: false, error: null, revision: 0 }
  function subscribe(code: string, listener: () => void) {
    const callbacks = listeners.get(code) ?? new Set()
    listeners.set(code, callbacks)
    callbacks.add(listener)
    return () => {
      callbacks.delete(listener)
      if (!callbacks.size) listeners.delete(code)
    }
  }
  function notify(code: string) {
    listeners.get(code)?.forEach(listener => listener())
  }
  function invalidate() {
    for (const entry of entries.values()) entry.controller.abort()
    entries.clear()
    empty = { ...empty, revision: empty.revision + 1 }
    listeners.forEach((_, code) => notify(code))
  }
  function load(code: string, force = false): Promise<readonly DictOption[]> {
    if (!/^[a-z][a-z0-9_]{0,63}$/.test(code)) return Promise.resolve([])
    const old = entries.get(code)
    if (!force && old && (old.snapshot.loading || old.expires > now())) return old.result
    old?.controller.abort()
    if (!old && entries.size >= capacity) {
      const oldest = entries.keys().next().value!
      entries.get(oldest)?.controller.abort()
      entries.delete(oldest)
      notify(oldest)
    }
    const controller = new AbortController()
    const { signal } = controller
    const snapshot = { ...empty, options: old?.snapshot.options ?? [], loading: true }
    const result = Promise.resolve().then(async () => {
      if (signal.aborted) return []
      try {
        const options = await fetchOptions(code, signal)
        if (signal.aborted) return []
        entry.expires = now() + ttl
        entry.snapshot = { ...empty, options }
        notify(code)
        return options
      } catch (error) {
        if (!signal.aborted) {
          entry.snapshot = { ...snapshot, loading: false, error }
          notify(code)
          onError(error)
        }
        return []
      }
    })
    const entry: Entry = { controller, snapshot, expires: 0, result }
    entries.set(code, entry)
    notify(code)
    return result
  }
  return { load, invalidate, subscribe, snapshot: (code: string) => entries.get(code)?.snapshot ?? empty }
}
