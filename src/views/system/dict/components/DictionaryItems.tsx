import { useConfirmDiscard } from '../../../../layout/unsaved'
import { useState } from 'react'
import { Alert, Drawer, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import ManagementPage from '../../../../components/ManagementPage'
import type { ManagementConfig, ManagementRow, PageProps } from '../../../../components/ManagementPage'

const colors: Record<string, string> = { primary: 'blue', success: 'success', warning: 'warning', danger: 'error', info: 'default' }

export default function DictionaryItems({ dictionary, onClose, onChanged, ...props }: PageProps & {
  dictionary: ManagementRow
  onClose: () => void
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const confirmDiscard = useConfirmDiscard()
  const [config] = useStateConfig(dictionary.id)
  return <Drawer open title={`${t('dict:items')} · ${String(dictionary.name ?? '')}`} size={820} onClose={() => confirmDiscard(onClose)}>
    <Alert type="info" title={t('dict:itemsHint', { code: String(dictionary.code ?? '') })} />
    <ManagementPage {...props} config={config} onChanged={onChanged} renderCell={(name, row) => name === 'tagType'
      ? <Tag color={colors[String(row.tagType)]}>{String(row.label ?? '')}</Tag>
      : undefined} />
  </Drawer>
}

function useStateConfig(id: number) {
  return useState<ManagementConfig>(() => ({
    edit: 'dict:editItem', empty: 'dict:empty', confirmDelete: 'dict:confirmDeleteItem',
    keyword: 'dict:itemKeyword', summary: 'dict:total', eyebrow: 'dict:eyebrow',
    saved: 'dict:saved', deleted: 'dict:deleted',
    title: 'dict:items', subtitle: 'dict:description', tableTitle: 'dict:items', add: 'dict:addItem',
    endpoint: `/system/dict-types/${id}/items`, permission: 'dict-item', paged: true, filters: true,
    fields: [
      { name: 'label', label: 'dict:label', required: true, requiredMessage: 'dict:required', maxLength: 100 },
      { name: 'value', label: 'dict:value', required: true, requiredMessage: 'dict:required', maxLength: 100, hint: 'dict:valueHint' },
      { name: 'tagType', label: 'dict:tagType', kind: 'select', initial: 'primary',
        options: ['primary','success','warning','danger','info'].map(value => ({ value, label: 'dict:color_'+value })) },
      { name: 'sortOrder', label: 'sortOrder', kind: 'number', initial: 0, min: 0, max: 2147483647 },
      { name: 'status', label: 'status', kind: 'select', initial: 1 },
      { name: 'remark', label: 'dict:remark', maxLength: 255, multiline: true }
    ],
    columns: [
      { name: 'label', label: 'dict:label' }, { name: 'value', label: 'dict:value' },
      { name: 'tagType', label: 'dict:preview' }, { name: 'sortOrder', label: 'sortOrder' }, { name: 'status', label: 'status' },
      { name: 'remark', label: 'dict:remark' }
    ]
  }))
}
