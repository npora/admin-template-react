import { useDictCache } from '../../../hooks/useDict'
import { Button } from 'antd'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { can } from '../../../auth/permissions'
import DictionaryItems from './components/DictionaryItems'
import type { ManagementRow } from '../../../components/ManagementPage'
import ManagementPage from '../../../components/ManagementPage'
import type { ManagementConfig, PageProps } from '../../../components/ManagementPage'

const config: ManagementConfig = {
  edit: 'dict:editType', keyword: 'dict:keyword', summary: 'dict:total', empty: 'dict:empty',
  saved: 'dict:saved', deleted: 'dict:deleted', eyebrow: 'dict:eyebrow',
  confirmDelete: 'dict:confirmDeleteType',
  "title": "routes:SystemDict",
  "subtitle": "dict:description",
  "tableTitle": "dict:typeList",
  "add": "dict:addType",
  "endpoint": "/system/dict-types",
  "permission": "dict",
  deleteBlocked: (row) => Boolean(row.itemCount),
  "paged": true,
  "filters": true,
  "fields": [
    {
      "name": "name",
      "label": "dict:name", maxLength: 100, requiredMessage: "dict:required",
      "required": true
    },
    {
      "name": "code",
      "label": "dict:code", maxLength: 64, immutable: true,
      pattern: /^[a-z][a-z0-9_]{0,63}$/, patternMessage: 'dict:codeRule', requiredMessage: 'dict:codeRule',
      hint: 'dict:codeHint', placeholder: 'dict:codePlaceholder',
      "required": true
    },
    {
      "name": "sortOrder",
      "label": "sortOrder",
      "kind": "number",
      "initial": 0, min: 0, max: 2147483647
    },
    {
      "name": "status",
      "label": "status",
      "kind": "select",
      "initial": 1
    },
    {
      "name": "remark",
      "label": "dict:remark", maxLength: 255, multiline: true
    }
  ],
  "columns": [
    {
      "name": "name",
      "label": "dict:name"
    },
    {
      "name": "code",
      "label": "dict:code"
    },
    {
      "name": "itemCount",
      "label": "dict:itemCount"
    },
    {
      "name": "sortOrder",
      "label": "sortOrder"
    },
    {
      "name": "status",
      "label": "status"
    },
    {
      "name": "remark",
      "label": "dict:remark"
    }
  ]
}

export default function DictPage(props: PageProps) {
  const cache = useDictCache()
  const { t } = useTranslation()
  const [selected, setSelected] = useState<{ row: ManagementRow; reload: () => void }>()
  return <>
    <ManagementPage {...props} config={config} onChanged={cache.invalidate} rowAction={can(props.user, 'system:dict-item:list')
      ? (row, reload, _createChild, busy) => <Button type="link" disabled={busy} onClick={() => setSelected({ row, reload })}>{t('dict:items')}</Button>
      : undefined} />
    {selected && <DictionaryItems {...props} key={selected.row.id} dictionary={selected.row} onClose={() => setSelected(undefined)} onChanged={() => { cache.invalidate(); selected.reload() }} />}
  </>
}
