import { Select, Space, Tag, TreeSelect } from 'antd'
import { useTranslation } from 'react-i18next'
import { antIcons } from '../../../icons/menu'
import { localIcons } from '../../../icons/local'
import { dynamicViewPaths } from '../../../router/system-pages'
import type { ManagementRow } from '../../../components/ManagementPage'
import ManagementPage from '../../../components/ManagementPage'
import type { ManagementConfig, PageProps } from '../../../components/ManagementPage'

const config: ManagementConfig = {
  edit: 'editNode', empty: 'noMenuNodes',
  saved: 'menuNodeSavedRefreshPermissionsToUpdateYourMenu', deleted: 'nodeDeleted',
  confirmDelete: 'deleteDeletedNodesNoLongerProvideRoutesOrPermissions',
  "title": "menusAndButtonPermissions",
  "subtitle": "clearNavigationWithExplicitAccessForEveryAction",
  "tableTitle": "nodeTree",
  "add": "addNode",
  "endpoint": "/system/menus",
  "permission": "menu",
  hint: 'menuVisibilityHint',
  deleteBlocked: (row) => Boolean(row.children?.length),
  onValuesChange: (changed, all) => {
    if (!('type' in changed)) return
    const type = Number(all.type)
    if (type === 3) return { parentId: null, name: null, path: null, component: null, redirect: null, routeQuery: null, activeMenu: null, icon: null, keepAlive: false, fixedTab: false, alwaysShow: false }
    if (type === 1) return { permission: null, name: null, component: null, keepAlive: false, fixedTab: false }
    return { permission: null, redirect: null }
  },
  "paged": false,
  "filters": false,
  "fields": [
    {
      "name": "type",
      "label": "nodeType",
      "kind": "select",
      "options": [{ "value": 1, "label": "directory" }, { "value": 2, "label": "page" }, { "value": 3, "label": "button" }],
      "initial": 2
    },
    {
      "name": "parentId", "initial": 0,
      "label": "parentNode", requiredWhen: values => values.type === 3,
      "kind": "number"
    },
    {
      "name": "title",
      "label": "name", requiredMessage: "enterAName",
      "required": true, "maxLength": 100
    },
    {
      "name": "path",
      "label": "routePath", requiredMessage: "enterAPath", placeholder: "forExampleSystemForARootOrUserForAChild", "maxLength": 255, "requiredWhen": (values) => values.type !== 3, "visible": (values) => values.type !== 3
    },
    {
      "name": "name",
      "label": "routeName", requiredMessage: "enterARouteName", placeholder: "forExampleSystemUserMustBeGloballyUnique",
      "maxLength": 100, "requiredWhen": (values) => values.type === 2, "visible": (values) => values.type === 2
    },
    {
      "name": "component",
      "label": "pageComponent", requiredMessage: "selectAPageComponent", "requiredWhen": (values) => values.type === 2, "visible": (values) => values.type === 2
    },
    {
      "name": "redirect",
      "label": "redirect", placeholder: "leaveEmptyForTheFirstChildPageOrEnterAnAbsoluteInternal", "maxLength": 255, "visible": (values) => values.type === 1
    },
    {
      "name": "permission",
      "label": "permissionCode", requiredMessage: "enterAButtonPermissionCode", placeholder: "forExampleSystemUserCreate", "maxLength": 150, "requiredWhen": (values) => values.type === 3, "visible": (values) => values.type === 3
    },
    {
      "name": "icon",
      "label": "iconName", "visible": (values) => values.type !== 3
    },
    {
      "name": "activeMenu",
      "label": "activeMenuPath", placeholder: "forHiddenDetailPagesForExampleSystemUser", "maxLength": 255, "visible": (values) => values.type !== 3
    },
    { "name": "routeQuery", "label": "defaultQueryJSON", "json": true, "visible": (values) => values.type !== 3 },
    {
      "name": "visible",
      "label": "showMenu", visible: values => values.type !== 3,
      "kind": "switch",
      "initial": true
    },
    {
      "name": "alwaysShow",
      "label": "alwaysShowParent", visible: values => values.type !== 3,
      "kind": "switch",
      "initial": false
    },
    {
      "name": "keepAlive",
      "label": "cachePage",
      "kind": "switch",
      "initial": false, "visible": (values) => values.type === 2
    },
    {
      "name": "fixedTab",
      "label": "pinTab",
      "kind": "switch",
      "initial": false, "visible": (values) => values.type === 2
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
      "name": "title",
      "label": "name"
    },
    {
      "name": "type",
      "label": "type"
    },
    {
      "name": "path",
      "label": "path"
    },
    {
      "name": "component",
      "label": "component"
    },
    {
      "name": "permission",
      "label": "permissionCode"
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

function componentOwners(rows: ManagementRow[], component: string, currentId?: number): string[] {
  return rows.flatMap(row => [
    ...(row.id !== currentId && row.type === 2 && row.component === component ? [String(row.title)] : []),
    ...componentOwners(row.children ?? [], component, currentId)
  ])
}

export default function MenuPage(props: PageProps) {
  const { t } = useTranslation()
  return <ManagementPage {...props} config={config} renderField={(field, rows, editing, { values }) => {
    const type = Number(values.type ?? editing?.type ?? 2)
    if (field.name === 'type') return <Select options={field.options?.map(({ value, label }) => ({ value, label: t(label) }))} disabled={Boolean(editing?.children?.length)} />
    if (field.name === 'parentId') {
      const map = (items: ManagementRow[]): Record<string, unknown>[] => items
        .filter((row) => row.id !== editing?.id && row.type !== 3)
        .map((row) => ({ id: row.id, value: row.id, title: String(row.title ?? ''), disabled: type === 3 ? row.type !== 2 : row.type !== 1,
          children: row.children ? map(row.children) : undefined }))
      return <TreeSelect style={{ width: '100%' }} treeData={[{ id: 0, value: 0, title: t('rootNode'), disabled: type === 3, children: map(rows) }]} />
    }
    if (field.name === 'icon') {
      const options = [antIcons, localIcons].map((group, index) => ({
        label: index ? t('localSvgIcons') : 'Ant Design',
        options: Object.entries(group).map(([value, Icon]) => ({
          value, label: <Space><Icon />{value}</Space>
        }))
      }))
      return <Select allowClear showSearch placeholder={t('selectMenuIcon')} options={options}
        optionFilterProp="value" />
    }
    if (field.name === 'component') {
      const current = typeof editing?.component === 'string' ? editing.component : undefined
      const allowed = current && !dynamicViewPaths.includes(current) ? [current, ...dynamicViewPaths] : dynamicViewPaths
      return <Select allowClear showSearch optionFilterProp="label"
        options={allowed.map(value => {
          const owners = componentOwners(rows, value, editing?.id)
          return { value, label: value, preview: <Space title={owners.join(', ')}>
            {value}
            {owners.length > 0 ? <Tag color="warning">{t('pageComponentInUse')}</Tag>
              : value === current ? <Tag>{t('pageComponentCurrent')}</Tag> : null}
          </Space> }
        })} optionRender={(option)=>option.data.preview} />
    }
    return undefined
  }} renderCell={(name, row) => name === 'type'
    ? <Tag color={row.type === 3 ? 'default' : 'blue'}>{t(({ 1: 'directory', 2: 'page', 3: 'button' } as Record<number, string>)[Number(row.type)] ?? 'type')}</Tag>
    : undefined} />
}
