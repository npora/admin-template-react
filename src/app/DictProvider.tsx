import { useLayoutEffect, useMemo, type ReactNode } from 'react'
import { request, isUnauthorizedError } from '../api/client'
import { getDictOptions } from '../api/modules/dict'
import { createDictCache } from '../hooks/dict-cache'
import { DictContext } from '../hooks/useDict'
import { storedCredential } from '../auth/credential'
import type { Session } from '../auth/types'

export function DictProvider({ token, session, onExpired, children }: {
  token: string
  session: Session
  onExpired: () => void
  children: ReactNode
}) {
  // A refreshed authorization snapshot may change dictionary access for the same token.
  const cache = useMemo(() => createDictCache(
    (code, signal) => getDictOptions(request, code, token, signal),
    error => { if (storedCredential()?.token === token && isUnauthorizedError(error)) onExpired() }
  ), [token, onExpired])
  useLayoutEffect(() => () => cache.invalidate(), [cache, session])
  return <DictContext value={cache}>{children}</DictContext>
}
