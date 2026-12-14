import { useMemo, useSyncExternalStore } from 'react'
import { profileKey, readDetails } from './model'
import type { Account } from './model'

const event = 'npora:profile-changed'
export function notifyProfileChanged() {
  window.dispatchEvent(new Event(event))
}
function subscribe(notify: () => void) {
  window.addEventListener(event, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(event, notify)
    window.removeEventListener('storage', notify)
  }
}

export function useLocalProfile(user?: Account) {
  const key = user ? profileKey(user) : ''
  const raw = useSyncExternalStore(subscribe, () => {
    try { return key ? localStorage.getItem(key) : null }
    catch { return null }
  })
  const name = user?.displayName || user?.username || ''
  const avatar = user?.avatar || ''
  const saved = useMemo(() => readDetails(raw, {
    displayName: name, avatar, email: '', mobile: '', bio: ''
  }), [raw, name, avatar])
  return { key, saved, displayName: saved.displayName, avatar: saved.avatar || avatar || undefined }
}
