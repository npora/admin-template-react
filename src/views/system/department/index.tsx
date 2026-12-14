import ManagementPage from '../../../components/ManagementPage'
import type { ManagementConfig, PageProps } from '../../../components/ManagementPage'
import { Button, TreeSelect } from 'antd'
import { useTranslation } from 'react-i18next'
import { can } from '../../../auth/permissions'
import type { ManagementRow } from '../../../components/ManagementPage'

const config: ManagementConfig = {
  edit: 'editDepartment', keyword: 'searchByDepartmentNameOrCode', empty: 'noMatchingDepartments',
  saved: 'departmentSaved', deleted: 'departmentDeleted',
  confirmDelete: 'deleteDepartmentItsDepartmentCodeWillRemainReserved',
  "title": "departmentManagement",
  "subtitle": "aClearHierarchyForOrganizedTeamwork",
  "tableTitle": "organizationStructure",
  "add": "addDepartment",
  "endpoint": "/system/departments",
  "permission": "department",
  hint: 'departmentDeletionHint',
  summary: 'departmentCount',
  rowCount: (rows) => {
    const count = (items: ManagementRow[]): number => items.reduce((total, row) => total + 1 + count(row.children ?? []), 0)
    return count(rows)
  },
  deleteBlocked: (row) => Boolean(row.userCount || row.children?.length),
  "paged": false,
  "filters": true,
  "fields": [
    {
      "name": "parentId", "initial": 0,
      "label": "parentDepartment",
      "kind": "number"
    },
    {
      "name": "name",
      "label": "departmentName", requiredMessage: "enterADepartmentName", placeholder: "forExampleProductEngineering",
      "required": true, "maxLength": 100
    },
    {
      "name": "code",
      "label": "departmentCode", "maxLength": 64
    },
    {
      "name": "leader",
      "label": "departmentLead", "maxLength": 100
    },
    {
      "name": "phone",
      "label": "phone", "maxLength": 32
    },
    {
      "name": "email",
      "label": "contactEmail", "maxLength": 255, "email": true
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
      "label": "departmentName"
    },
    {
      "name": "code",
      "label": "departmentCode"
    },
    {
      "name": "leader",
      "label": "departmentLead"
    },
    {
      "name": "phone",
      "label": "phone"
    },
    {
      "name": "userCount",
      "label": "directUsers"
    },
    {
      "name": "sortOrder",
      "label": "sortOrder"
    },
    {
      "name": "status",
      "label": "status"
    }
  ]
}

export default function DepartmentPage(props: PageProps) {
  const { t } = useTranslation()
  return <ManagementPage {...props} config={config} renderField={(field, rows, editing) => {
    if (field.name !== 'parentId') return undefined
    const blocked = new Set<number>()
    const collectDescendants = (row: ManagementRow) => {
      blocked.add(row.id)
      row.children?.forEach(collectDescendants)
    }
    const findCurrent = (items: ManagementRow[]): ManagementRow | undefined => {
      for (const row of items) {
        if (row.id === editing?.id) return row
        const nested = row.children && findCurrent(row.children)
        if (nested) return nested
      }
    }
    if (editing) findCurrent(rows)?.children?.forEach(collectDescendants)
    const map = (items: ManagementRow[]): Record<string, unknown>[] => items.map((row) => ({
      id: row.id, value: row.id, title: String(row.name ?? '') + (row.status === 0 ? t('disabledSuffix') : ''), disabled: row.id === editing?.id || blocked.has(row.id),
      children: row.children ? map(row.children) : undefined
    }))
    return <TreeSelect style={{ width: '100%' }} allowClear treeData={[{ id: 0, value: 0, title: t('rootDepartment'), children: map(rows) }]} placeholder={t('parentDepartment')} />
  }} rowAction={(row, _reload, createChild, busy) => can(props.user, 'system:department:create')
    ? <Button type="link" disabled={busy} onClick={() => createChild(row.id)}>{t('addChildDepartment')}</Button>
    : null} />
}
