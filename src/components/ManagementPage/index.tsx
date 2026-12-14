import { useUnsavedChanges, useConfirmDiscard } from '../../layout/unsaved'
import { fieldsChanged } from '../../utils/fields-changed'
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { Alert, App, Button, Form, Input, InputNumber, Modal, Result, Select, Space, Switch, Table, Tag } from 'antd'
import type { ReactElement, ReactNode } from 'react'
import type { FormInstance } from 'antd'
import type { Rule } from 'antd/es/form'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, request } from '../../api/client'
import { can } from '../../auth/permissions'
import type { Session } from '../../auth/types'

import { branchIds, managementPayload, parseQuery, requiredRules, type ManagementRow, type Value } from './model'
export type { ManagementRow } from './model'

export interface PageProps {
  user: Session['user']
  token: string
  onExpired: () => void
}
export interface Field {
  name: string
  label: string
  kind?: 'number' | 'switch' | 'select'
  options?: { value: string | number; label: string }[]
  required?: boolean
  requiredMessage?: string
  hint?: string
  placeholder?: string
  immutable?: boolean
  multiline?: boolean
  initial?: Value
  json?: boolean
  maxLength?: number
  min?: number
  max?: number
  email?: boolean
  pattern?: RegExp
  patternMessage?: string
  visible?: (values: Partial<Record<string, Value>>) => boolean
  requiredWhen?: (values: Partial<Record<string, Value>>) => boolean
}
export interface ManagementConfig {
  title: string
  subtitle: string
  tableTitle: string
  add: string
  edit: string
  saved: string
  deleted: string
  confirmDelete: string
  empty: string
  keyword?: string
  eyebrow?: string
  endpoint: string
  permission: string
  paged?: boolean
  filters?: boolean
  fields: Field[]
  columns: { name: string; label: string }[]
  deleteBlocked?: (row: ManagementRow) => boolean
  onValuesChange?: (changed: Partial<Record<string, Value>>, all: Partial<Record<string, Value>>) => Partial<Record<string, Value>> | void
  hint?: string
  summary?: string
  rowCount?: (rows: ManagementRow[]) => number
}
type Row = ManagementRow

const statuses = [{ value: 1, label: 'enabled' }, { value: 0, label: 'disabled' }]

export default function ManagementPage({ config, user, token, onExpired, rowAction, renderField, renderCell, onChanged }: PageProps & {
  config: ManagementConfig
  rowAction?: (row: ManagementRow, reload: () => void, createChild: (parentId: number) => void, busy: boolean) => ReactNode
  renderField?: (field: Field, rows: ManagementRow[], editing: ManagementRow | null, context: { values: Partial<Record<string, Value>>; form: FormInstance }) => ReactElement | undefined
  renderCell?: (name: string, row: ManagementRow) => ReactNode | undefined
  onChanged?: () => void
}) {
  const { t } = useTranslation()
  const { message, modal } = App.useApp()
  const [collapsed, setCollapsed] = useState<number[]>([])
  const [filterForm] = Form.useForm<{ keyword?: string; status?: number }>()
  const [editor] = Form.useForm<Record<string, Value>>()
  const [query, setQuery] = useState<{ page: number; pageSize: number; keyword?: string; status?: number }>({ page: 1, pageSize: 10 })
  const [treeFilter, setTreeFilter] = useState<{ keyword?: string; status?: number }>({})
  const [data, setData] = useState<{ list: Row[]; total: number }>({ list: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Row | null>()
  const [error, setError] = useState('')
  const initial = useRef<object>({})
  const [dirty, setDirty] = useState(false)
  const confirmDiscard = useConfirmDiscard()
  useUnsavedChanges(editing !== undefined && dirty)
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formRevision, setFormRevision] = useState(0)
  const write = useRef<AbortController>(undefined)
  const allowed = (action: string) => can(user, `system:${config.permission}:${action}`)
  const canList = allowed('list')

  useEffect(() => () => write.current?.abort(), [token])
  useEffect(() => {
    if (!canList) {
      return
    }
    const controller = new AbortController()
    request<Row[] | { list: Row[]; total: number }>(config.endpoint, {
      token, signal: controller.signal, query: config.paged ? query : undefined
    }).then((result) => {
      if (controller.signal.aborted) return
      const nextData = Array.isArray(result) ? { list: result, total: result.length } : result
      if (config.paged && query.page > Math.max(1, Math.ceil(nextData.total / query.pageSize))) {
        setQuery({ ...query, page: Math.max(1, Math.ceil(nextData.total / query.pageSize)) })
        return
      }
      setData(nextData)
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && (error.status === 401 || String(error.code) === '10002')) onExpired()
      else { setData({ list: [], total: 0 }); setError(error instanceof Error ? error.message : t('tryAgain')) }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [canList, config, token, query, onExpired, t])

  function load(next = { ...query }) {
    setError('')
    setLoading(true)
    if (typeof next.keyword === 'string') next.keyword = next.keyword.trim() || undefined
    setQuery(next)
  }
  function open(row: Row | null, parentId?: number) {
    if (write.current || !allowed(row ? 'update' : 'create')) return
    setEditError('')
    setEditing(row)
    editor.setFieldsValue(Object.fromEntries(config.fields.map((field) => [
      field.name, field.json && row?.[field.name] != null ? JSON.stringify(row[field.name]) : row?.[field.name] as Value ?? field.initial ?? null
    ])))
    if (parentId !== undefined) editor.setFieldValue('parentId', parentId)
    initial.current = editor.getFieldsValue(true)
    setDirty(false)
  }
  async function change(method: 'POST' | 'PUT' | 'DELETE', row: Row | null, json?: object) {
    if (!allowed(method === 'DELETE' ? 'delete' : row ? 'update' : 'create')) return
    if (write.current || (method === 'DELETE' && row && config.deleteBlocked?.(row))) return
    const controller = new AbortController()
    write.current = controller
    setSaving(true)
    setEditError('')
    try {
      await request(row ? `${config.endpoint}/${row.id}` : config.endpoint, { token, method, json, signal: controller.signal })
      if (controller.signal.aborted) return
      setEditing(undefined)
      void message.success(t(method === 'DELETE' ? config.deleted : config.saved))
      load()
      onChanged?.()
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && (error.status === 401 || String(error.code) === '10002')) onExpired()
      else (method === 'DELETE' ? setError : setEditError)(error instanceof Error ? error.message : t('tryAgain'))
    } finally {
      write.current = undefined
      if (!controller.signal.aborted) setSaving(false)
    }
  }
  function confirmDelete(row: Row) {
    const name = String(row.title ?? row.name ?? row.label ?? '')
    modal.confirm({
      title: t('confirmDeletion'),
      content: t(config.confirmDelete, { name, value: name }),
      okText: t('delete'), okButtonProps: { danger: true }, cancelText: t('cancel'),
      onOk: () => change('DELETE', row)
    })
  }

  function save() {
    const row = editing ?? null
    // Ant Design omits unmounted fields from onFinish, but menu switches are required for all node types.
    const payload = managementPayload(config.fields, editor.getFieldsValue(true))
    if (row && Object.entries(payload).every(([key, value]) => JSON.stringify(row[key] ?? null) === JSON.stringify(value))) setEditing(undefined)
    else void change(row ? 'PUT' : 'POST', row, payload)
  }
  const filterRows = (rows: Row[]): Row[] => rows.flatMap((row) => {
    const children = row.children ? filterRows(row.children) : undefined
    const keyword = treeFilter.keyword?.trim().toLowerCase()
    const matches = (!keyword || [row.name, row.code].some((field) => String(field ?? '').toLowerCase().includes(keyword)))
      && (treeFilter.status === undefined || row.status === treeFilter.status)
    return matches || children?.length ? [{ ...row, children }] : []
  })
  const rows = config.filters && !config.paged ? filterRows(data.list) : data.list
  void formRevision
  const values = editor.getFieldsValue(true)
  const branches = config.paged ? [] : branchIds(data.list)

  return (
    !canList ? <Result status="403" title={t('forbiddenTitle')} subTitle={t('forbiddenDescription')} /> :
    <section className="management">
      <div className="management__heading">
        <div><small>{t(config.eyebrow ?? 'organizationAndAccess')}</small><h1>{t(config.title)}</h1><p>{t(config.subtitle)}</p></div>
        {allowed('create') && <Button type="primary" icon={<PlusOutlined />} disabled={saving} onClick={() => open(null)}>{t(config.add)}</Button>}
      </div>
      {config.filters && <Form disabled={saving} form={filterForm} layout="vertical" className="management__filters" onFinish={(filters) => config.paged ? load({ ...query, ...filters, keyword: filters.keyword?.trim() || undefined, page: 1 }) : setTreeFilter(filters)}>
        <Form.Item name="keyword" label={t('keyword')}><Input allowClear placeholder={config.keyword && t(config.keyword)} prefix={<SearchOutlined />} /></Form.Item>
        <Form.Item name="status" label={t('status')}><Select allowClear placeholder={t('allStatuses')} options={statuses.map(({value,label})=>({value,label:t(label)}))} /></Form.Item>
        <Space><Button type="primary" htmlType="submit">{t('search')}</Button><Button onClick={() => { filterForm.resetFields(); if (config.paged) load({ page: 1, pageSize: query.pageSize }); else setTreeFilter({}) }}>{t('reset')}</Button></Space>
      </Form>}
      {config.hint && <Alert type="info" title={t(config.hint)} />}
      <div className="management__card">
        <div className="management__toolbar"><Space><h2>{t(config.tableTitle)}</h2>{config.summary && <Tag>{t(config.summary, { value: config.rowCount ? config.rowCount(data.list) : data.total })}</Tag>}</Space><Button icon={<ReloadOutlined />} loading={loading} disabled={saving} onClick={() => load()}>{t('refresh')}</Button></div>
        {error && <Alert type="error" title={error} />}
        <Table<Row> rowKey="id" size="middle" bordered loading={loading} dataSource={rows} scroll={{ x: 'max-content' }}
          locale={{ emptyText: t(config.empty) }}
          expandable={config.paged ? undefined : {
            expandedRowKeys: branches.filter(id => !collapsed.includes(id)),
            onExpand: (expanded, row) => setCollapsed(ids => expanded ? ids.filter(id => id !== row.id) : [...ids, row.id])
          }}
          pagination={config.paged ? { current: query.page, pageSize: query.pageSize, total: data.total, disabled: saving, showSizeChanger: true, pageSizeOptions: [10, 20, 50], placement: ['bottomCenter'],
            onChange: (page, pageSize) => load({ ...query, page: query.pageSize === pageSize ? page : 1, pageSize }) } : false}
          columns={[
            ...config.columns.map(({ name, label }) => ({ key: name, title: t(label), render: (_: unknown, row: Row) => {
              const custom = renderCell?.(name, row)
              if (custom !== undefined) return custom
              if (name === 'status') return <Tag color={row.status === 1 ? 'green' : 'default'}>{t(row.status === 1 ? 'enabled' : 'disabled')}</Tag>
              return String(row[name] ?? '—')
            } })),
            ...(rowAction || allowed('update') || allowed('delete') ? [{ key: 'actions', title: t('actions'), render: (_: unknown, row: Row) => (
              <Space size={0}>
                {allowed('update') && <Button type="link" disabled={saving} onClick={() => open(row)}>{t('edit')}</Button>}
                {rowAction?.(row, () => load(), (parentId) => open(null, parentId), saving)}
                {allowed('delete') && <Button danger type="link"
                  disabled={saving || Boolean(config.deleteBlocked?.(row)) || branches.includes(row.id)}
                  onClick={() => confirmDelete(row)}>{t('delete')}</Button>}
              </Space>
            ) }] : [])
          ]} />
      </div>
      <Modal open={editing !== undefined} title={t(editing ? config.edit : config.add)}
        okText={t('save')} cancelText={t('cancel')} cancelButtonProps={{ disabled: saving }} onCancel={() => { if (!saving) confirmDiscard(() => setEditing(undefined), dirty) }} onOk={() => editor.submit()} confirmLoading={saving}>
        <Form form={editor} layout="vertical" onFinish={save} disabled={saving} onValuesChange={(changed, all) => {
          const reset = config.onValuesChange?.(changed, all)
          if (reset) editor.setFieldsValue(reset)
          setDirty(fieldsChanged(initial.current, editor.getFieldsValue(true)))
          setFormRevision((value) => value + 1)
        }}>
          {editError && <Alert type="error" title={editError} />}
          {config.fields.filter((field) => field.visible?.(values) ?? true).map((field) => {
            const required = field.requiredWhen?.(values) ?? field.required
            const rules: Rule[] = requiredRules(field.kind, required, field.requiredMessage ? t(field.requiredMessage) : undefined)
            if (field.email) rules.push({ type: 'email', message: t('enterAValidEmailAddress') })
            if (field.kind === 'number' && field.name === 'sortOrder') rules.push({ type: 'integer', min: field.min, max: field.max })
            if (field.pattern) rules.push({ pattern: field.pattern, message: field.patternMessage ? t(field.patternMessage) : undefined })
            if (field.maxLength) rules.push({ max: field.maxLength })
            if (field.json) rules.push({ validator: (_: unknown, value: string | null) => {
              if (!value?.trim()) return Promise.resolve()
              try {
                parseQuery(value)
                return Promise.resolve()
              } catch {
                return Promise.reject(new Error(t('defaultQueryMustBeAValidJSONObjectWithStringNumberOr')))
              }
            } })
            return <Form.Item key={field.name} name={field.name} label={t(field.label)} rules={rules} extra={field.hint && t(field.hint)}
              valuePropName={field.kind === 'switch' ? 'checked' : 'value'}>
              {renderField?.(field, data.list, editing ?? null, { values, form: editor }) ?? (field.kind === 'switch' ? <Switch /> : field.kind === 'number' ? <InputNumber precision={0} min={field.min} max={field.max} style={{ width: '100%' }} />
                : field.kind === 'select' ? <Select options={(field.options ?? statuses).map(({ value, label }) => ({ value, label: t(label) }))} />
                : field.json || field.multiline ? <Input.TextArea rows={3} maxLength={field.maxLength} showCount={Boolean(field.maxLength)} placeholder={field.placeholder && t(field.placeholder)} />
                : <Input disabled={saving || Boolean(editing && field.immutable)} maxLength={field.maxLength} placeholder={field.placeholder && t(field.placeholder)} />)}
            </Form.Item>
          })}
        </Form>
      </Modal>
    </section>
  )
}
