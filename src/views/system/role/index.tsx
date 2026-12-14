import { Button } from 'antd'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { can } from '../../../auth/permissions'
import RoleGrant from './components/RoleGrant'
import type { ManagementRow } from '../../../components/ManagementPage'
import ManagementPage from '../../../components/ManagementPage'
import type { ManagementConfig, PageProps } from '../../../components/ManagementPage'

const config: ManagementConfig = {
  edit: 'editRole', keyword: 'roleNameOrCode', summary: 'rolesInTotal', empty: 'noMatchingRoles',
  saved: 'roleSaved', deleted: 'roleDeleted',
  confirmDelete: 'deleteRoleItsCodeWillRemainReservedAndCannotBeReused',
  "title": "roleManagement",
  "subtitle": "usersCanHaveMultipleRolesAssignAccessThroughMenusAndButtons",
  "tableTitle": "roleList",
  "add": "addRole",
  "endpoint": "/system/roles",
  "permission": "role",
  hint: 'roleChangesHint',
  deleteBlocked: (row) => Boolean(row.userCount),
  "paged": true,
  "filters": true,
  "fields": [
    {
      "name": "code",
      "label": "roleCode", requiredMessage: "enterARoleCode", placeholder: "forExampleOperator",
      "required": true, "maxLength": 64, "pattern": /^[a-zA-Z][a-zA-Z0-9:_-]{0,63}$/, "patternMessage": "roleCodeRule"
    },
    {
      "name": "name",
      "label": "roleName", requiredMessage: "enterARoleName",
      "required": true, "maxLength": 100
    },
    {
      "name": "description",
      "label": "description", multiline: true, "maxLength": 255
    },
    {
      "name": "sortOrder",
      "label": "sortOrder",
      "kind": "number",
      "initial": 0, "min": 0, "max": 4294967295
    },
    {
      "name": "status",
      "label": "status",
      "kind": "select",
      "initial": 1
    }
  ],
  "columns": [
    {
      "name": "name",
      "label": "roleName"
    },
    {
      "name": "code",
      "label": "roleCode"
    },
    {
      "name": "description",
      "label": "description"
    },
    {
      "name": "sortOrder",
      "label": "sortOrder"
    },
    {
      "name": "userCount",
      "label": "linkedUsers"
    },
    {
      "name": "status",
      "label": "status"
    }
  ]
}

export default function RolePage(props: PageProps) {
  const { t } = useTranslation()
  const [role, setRole] = useState<ManagementRow>()
  return <>
    <ManagementPage {...props} config={config} rowAction={can(props.user, 'system:role:grant')
      ? (row, _reload, _createChild, busy) => <Button type="link" disabled={busy} onClick={() => setRole(row)}>{t('permissions')}</Button>
      : undefined} />
    {role && <RoleGrant {...props} key={role.id} role={role} onClose={() => setRole(undefined)} />}
  </>
}
