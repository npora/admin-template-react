import { useUnsavedChanges, useConfirmDiscard } from '../../../../layout/unsaved'
import { useState } from 'react'
import { fieldsChanged } from '../../../../utils/fields-changed'
import { Alert, Form, Input, Modal, Select, TreeSelect } from 'antd'
import { useTranslation } from 'react-i18next'
import type { DepartmentOption, ManagedUser, RoleOption, UserFields } from '../../../../api/modules/user'
import { mapDepartmentOptions } from './options'

export type UserFormFields = UserFields & { username: string; password: string }

export default function UserForm({ user, error, departments, roles, assignRoles, busy, onClose, onSave }: {
  user: ManagedUser | null
  departments: DepartmentOption[]
  roles: RoleOption[]
  assignRoles: boolean
  error: string
  busy: boolean
  onClose: () => void
  onSave: (value: UserFormFields) => void
}) {
  const { t } = useTranslation()
  const [form] = Form.useForm<UserFormFields>()
  const initial = user ?? { status: 1, roleIds: [] }
  const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty)
  const confirmDiscard = useConfirmDiscard()
  return (
    <Modal open title={t(user ? 'editUser' : 'addUser')} onCancel={() => { if (!busy) confirmDiscard(onClose, dirty) }}
      okText={t('save')} cancelText={t('cancel')} cancelButtonProps={{ disabled: busy }} onOk={() => form.submit()} confirmLoading={busy} mask={{ closable: !busy }}>
      <Form form={form} layout="vertical" disabled={busy}
        initialValues={initial} onValuesChange={(_, values) => setDirty(fieldsChanged(initial, values))} onFinish={onSave}>
        {error && <Alert type="error" title={error} />}
        <Form.Item name="username" label={t('username')} rules={[{ required: true, pattern: /^[a-zA-Z][a-zA-Z0-9_]{2,63}$/, message: t('usernameFormatHint') }]}>
          <Input disabled={Boolean(user)} maxLength={64} />
        </Form.Item>
        {!user && (
          <Form.Item name="password" label={t('initialPassword')} rules={[{ required: true, min: 12, max: 128, message: t('passwordMustContain12128Characters') }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        )}
        <Form.Item name="displayName" label={t('displayName')} rules={[{ required: true, whitespace: true, max: 100, message: t('enterADisplayName') }]}>
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item name="departmentId" label={t('assignedDepartment')}>
          <TreeSelect allowClear treeData={mapDepartmentOptions(departments)} fieldNames={{ label: 'name', value: 'id' }}
            treeNodeFilterProp="name" showSearch placeholder={t('departmentIsOptional')} />
        </Form.Item>
        <Form.Item name="email" label={t('email')} rules={[{ type: 'email' }, { max: 255 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="mobile" label={t('mobile')} rules={[{ max: 32 }]}><Input maxLength={32} /></Form.Item>
        <Form.Item name="avatar" label={t('avatarURL')}><Input maxLength={500} placeholder='https://' /></Form.Item>
        <Form.Item name="roleIds" label={t('roleLabel')} extra={t('disabledRolesRemainLinkedButGrantNoEffectivePermissions')}>
          <Select mode="multiple" optionFilterProp="label" disabled={busy || !assignRoles} options={roles.map((role) => ({
            value: role.id, label: role.name + (role.status === 0 ? t('disabledSuffix') : '')
          }))} />
        </Form.Item>
        <Form.Item name="status" label={t('status')}>
          <Select disabled={busy || user?.isSuperAdmin} options={[{ value: 1, label: t('enabled') }, { value: 0, label: t('inactive') }]} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
