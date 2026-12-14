import { lazy, type ComponentType } from 'react'
import PageLoadFailure from './PageLoadFailure'

const failures = new WeakSet<object>()
if (import.meta.env.PROD) {
  window.addEventListener('vite:preloadError', ({ payload }) => {
    if (payload && typeof payload === 'object') failures.add(payload)
  })
}

// Keep the shell and other open pages mounted. Unrelated exceptions still propagate.
export function lazyPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(async (): Promise<{ default: ComponentType<P> }> => {
    try {
      return await load()
    } catch (error) {
      if (!error || typeof error !== 'object' || !failures.has(error)) throw error
      return { default: PageLoadFailure }
    }
  })
}
