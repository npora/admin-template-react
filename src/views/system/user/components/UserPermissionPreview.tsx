import { Alert, Button, Space, Spin, Table, Tag } from 'antd'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, request } from '../../../../api/client'
import { permissionTree, type PreviewEntry, type PermissionRow } from './permission-tree'

interface Preview {
  roles: { id: number; name: string }[]
  entries: PreviewEntry[]
}

export default function UserPermissionPreview({ token, id, onExpired }: {
  token: string
  id: number
  onExpired: () => void
}) {
  const { t } = useTranslation()
  const [preview, setPreview] = useState<Preview>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    request<Preview>('/system/users/' + id + '/permission-preview', { token, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setPreview(data)
      }).catch((reason: unknown) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && (reason.status === 401 || String(reason.code) === '10002')) onExpired()
        else setError(true)
      })
    return () => controller.abort()
  }, [token, id, onExpired, attempt])

  if (error) return <Alert type="error" title={t('userPermissionPreviewUnavailable')}
    action={<Button onClick={() => { setError(false); setAttempt(value => value + 1) }}>{t('tryAgain')}</Button>} />
  if (!preview) return <Spin />
  const roleNames = new Map(preview.roles.map(role => [role.id, role.name]))
  const types = { directory: 'directory', menu: 'page', permission: 'button' }
  return <Table<PermissionRow> rowKey="id" dataSource={permissionTree(preview.entries)} size="middle"
    pagination={false} expandable={{ defaultExpandAllRows: true }} scroll={{ x: 620, y: 'min(480px, 54vh)' }}
    locale={{ emptyText: t('userPermissionPreviewEmpty') }}
    columns={[
      { title: t('name'), dataIndex: 'title', width: 200 },
      { title: t('type'), render: (_, row) => t(types[row.type]), width: 85 },
      { title: t('permissionCode'), dataIndex: 'permission', ellipsis: true },
      { title: t('permissionSource'), render: (_, row) => <Space wrap size={4}>
        {row.source !== 'role' && <Tag>{t(row.source === 'superAdmin' ? 'superAdministrator' : 'permissionSourceInherited')}</Tag>}
        {row.roleIds.map(id => <Tag key={id}>{roleNames.get(id) ?? id}</Tag>)}
      </Space> }
    ]} />
}
