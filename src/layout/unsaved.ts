import { App } from 'antd'
import { createContext, useContext, useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'

type Scope = 'editor' | 'security'
export type DirtyRegistry = Map<symbol, Scope>

// One registry per signed-in layout. Never store field values or passwords here.
export const DirtyForms = createContext<DirtyRegistry | null>(null)

export function useUnsavedChanges(dirty: boolean, scope: Scope = 'editor') {
  const forms = useContext(DirtyForms)
  useLayoutEffect(() => {
    if (!dirty) return
    const id = Symbol()
    forms?.set(id, scope)
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      forms?.delete(id)
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, forms, scope])
}

export function useConfirmDiscard() {
  const { t } = useTranslation()
  const { modal } = App.useApp()
  const forms = useContext(DirtyForms)
  return (discard: () => void, condition: boolean | Scope = Boolean(forms?.size)) => {
    const dirty = typeof condition === 'boolean' ? condition : Array.from(forms?.values() ?? []).includes(condition)
    if (!dirty) return discard()
    modal.confirm({
      centered: true,
      title: t('discardChangesConfirm'),
      okText: t('discardChanges'),
      okButtonProps: { danger: true },
      cancelText: t('cancel'),
      onOk: discard
    })
  }
}
