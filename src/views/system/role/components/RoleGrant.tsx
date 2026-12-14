import { useUnsavedChanges, useConfirmDiscard } from '../../../../layout/unsaved'
import { Alert, App, Button, Modal, Spin, Tree } from 'antd'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, request } from '../../../../api/client'
import type { ManagementRow, PageProps } from '../../../../components/ManagementPage'

interface MenuOption {
  id: number
  title: string
  type: number
  permission: string | null
  status: number
  children?: MenuOption[]
}

function treeNodes(options: MenuOption[], t: (key: string) => string): { key: number; title: ReactNode; children?: ReturnType<typeof treeNodes> }[] {
  return options.map(({ id, title, status, type, permission, children }) => ({
    key: id,
    title: <span>{title} <small>
      {type === 1 ? t('directory') : type === 2 ? t('page') : permission}
      {status === 0 && t('disabledTreeSuffix')}
    </small></span>,
    children: children && treeNodes(children, t)
  }))
}

export default function RoleGrant({ token, role, onExpired, onClose }: PageProps & {
  role: ManagementRow
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { message } = App.useApp()
  const [options, setOptions] = useState<MenuOption[]>()
  const [checked, setChecked] = useState<number[]>([])
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const saveRequest = useRef<AbortController>(undefined)
  const [initial, setInitial] = useState<Set<number>>(() => new Set())
  const endpoint = `/system/roles/${role.id}/menus`

  useEffect(() => () => saveRequest.current?.abort(), [token])
  useEffect(() => {
    const controller = new AbortController()
    const context = { token, signal: controller.signal }
    Promise.all([
      request<MenuOption[]>('/system/roles/menu-options', context),
      request<number[]>(endpoint, context)
    ]).then(([tree, selected]) => {
      if (controller.signal.aborted) return
      setOptions(tree)
      setChecked(selected)
      setInitial(new Set(selected))
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && (error.status === 401 || String(error.code) === '10002')) onExpired()
      else setError(t('couldNotLoadPermissionsSavingIsDisabledUntilLoadingSucceeds'))
    })
    return () => controller.abort()
  }, [endpoint, token, attempt, onExpired, t])

  const dirty = checked.length !== initial.size || checked.some(id => !initial.has(id))
  useUnsavedChanges(dirty)
  const confirmDiscard = useConfirmDiscard()
  async function save() {
    if (!options || saveRequest.current) return
    if (!dirty) {
      onClose()
      return
    }
    const controller = new AbortController()
    saveRequest.current = controller
    setSaving(true)
    setError('')
    try {
      await request(endpoint, { token, method: 'PUT', json: { menuIds: checked }, signal: controller.signal })
      if (!controller.signal.aborted) {
        void message.success(t('permissionsSavedHint'))
        onClose()
      }
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && (error.status === 401 || String(error.code) === '10002')) onExpired()
      else setError(error instanceof Error ? error.message : t('tryAgain'))
    } finally {
      saveRequest.current = undefined
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return <Modal open title={t('roleGrantTitle', { value: String(role.name ?? '') })}
    onCancel={() => { if (!saving) confirmDiscard(onClose, dirty) }} onOk={() => void save()}
    okText={t('savePermissions')} okButtonProps={{ disabled: !options }} confirmLoading={saving}>
    <Alert type="info" title={t('grantTreeHint')} />
    {error && <Alert type="error" title={error} action={!options && <Button onClick={() => {
      setError('')
      setAttempt((value) => value + 1)
    }}>{t('tryAgain')}</Button>} />}
    {options ? <Tree checkable checkStrictly defaultExpandAll treeData={treeNodes(options, t)} checkedKeys={checked}
      disabled={saving} onCheck={(keys, info) => {
        const checkedKeys = Array.isArray(keys) ? keys : keys.checked
        const next = new Set(checkedKeys.map(Number))
        const target = Number(info.node.key)
        let selectedNode: MenuOption | undefined
        const locate = (items: MenuOption[], ancestors: MenuOption[] = []): MenuOption[] | undefined => {
          for (const item of items) {
            if (item.id === target) { selectedNode = item; return ancestors }
            const found = item.children && locate(item.children, [...ancestors, item])
            if (found) return found
          }
        }
        const ancestors = locate(options) ?? []
        const checkedNow = next.has(target)
        const updateDescendants = (items: MenuOption[] | undefined, activeOnly: boolean) => items?.forEach((item) => {
          if (!activeOnly || item.status === 1) next.add(item.id)
          if (checkedNow && activeOnly && item.status === 0) return
          if (!checkedNow) next.delete(item.id)
          updateDescendants(item.children, activeOnly)
        })
        if (checkedNow) {
          ancestors.forEach((item) => next.add(item.id))
          if (selectedNode?.status === 1) updateDescendants(selectedNode.children, true)
        } else updateDescendants(selectedNode?.children, false)
        setChecked([...next])
      }} />
      : !error && <Spin />}
  </Modal>
}
