import { useUnsavedChanges, useConfirmDiscard } from '../../layout/unsaved'
import { fieldsChanged } from '../../utils/fields-changed'
import { UserOutlined } from '@ant-design/icons'
import { Alert, Avatar, Button, Card, Form, Input, Modal, Space, Tabs, Tag } from 'antd'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SettingsFields } from '../../layout/components/AppSettings'
import { defaults as preferenceDefaults, usePreferences } from '../../settings/preferences'
import { i18nConfig } from '../../config/i18n'
import PasswordForm from '../../components/AccountSecurity/PasswordForm'
import Authenticator from '../../components/AccountSecurity/Authenticator'
import SessionList from '../../components/SessionList'
import { authenticatorEnabled } from '../../config/app'
import type { PageProps } from '../../components/ManagementPage'

import './index.scss'

import { normalizeDetails, validAvatar, type Details } from './model'
import { notifyProfileChanged, useLocalProfile } from './useLocalProfile'

export default function Profile({ user, token, onExpired }: PageProps) {
  const { t } = useTranslation()
  const { i18n } = useTranslation()
  const { update } = usePreferences()
  const [form] = Form.useForm<Details>()
  const { key, saved, displayName, avatar } = useLocalProfile(user)
  const [noticeState, setNoticeState] = useState<{ key: string; message: string; type: 'error' | 'status' }>()
  const notice = noticeState?.key === key ? noticeState.message : ''
  const [saving, setSaving] = useState(false)

  const [tab, setTab] = useState('details')
  const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty)
  const confirmDiscard = useConfirmDiscard()

  useEffect(() => {
    if (!dirty) form.setFieldsValue(saved)
  }, [saved, form, dirty])

  function resetLocalProfile() {
    Modal.confirm({
      title: t('profile:resetLocal'),
      content: t('profile:resetConfirm'),
      okText: t('profile:resetLocal'),
      cancelText: t('cancel'),
      onOk: () => {
        try {
          localStorage.removeItem(key)
          notifyProfileChanged()
          setDirty(false)
          form.resetFields()
          setNoticeState({ key, message: t('profile:restored'), type: 'status' })
        } catch {
          setNoticeState({ key, message: t('tryAgain'), type: 'error' })
        }
      }
    })
  }

  function resetPreferences() {
    update(preferenceDefaults)
    if (i18nConfig.enabled) void i18n.changeLanguage(i18nConfig.defaultLocale)
  }
  return (
    <section className="management profile-page">
      <div className="management__heading"><div><small>{t('profile:eyebrow')}</small><h1>{t('profile:title')}</h1><p>{t('profile:description')}</p></div></div>
      <div className="profile-grid">
        <Card className="profile-summary">
          <Avatar size={78} src={avatar} icon={<UserOutlined />} />
          <h2>{displayName}</h2>
          <p>{user.username}</p>
          <div className="profile-summary__roles">
            {user.isSuperAdmin && <Tag color="blue">{t('superAdministrator')}</Tag>}
            {user.roles?.map((role) => <Tag key={role} title={role}>{role}</Tag>)}
          </div>
          <dl>
            <div><dt>{t('profile:account')}</dt><dd>{user.username}</dd></div>
            <div><dt>{t('profile:permissions')}</dt><dd>{user.isSuperAdmin || user.permissions.includes('*') ? t('profile:allPermissions') : user.permissions.length}</dd></div>
          </dl>
          <p className="profile-summary__note">{t('profile:accountReadOnly')}</p>
        </Card>
        <Card className="profile-content">
          <Tabs activeKey={tab} onChange={next => confirmDiscard(() => setTab(next), 'security')} items={[
            { key: 'details', label: t('profile:details'), children: <>
              <Alert className="profile-notice" type="info" showIcon title={t('profile:localNotice')} />
              <Form form={form} layout="vertical" requiredMark={false} initialValues={saved} onValuesChange={(_, values) => setDirty(fieldsChanged(saved, values))} disabled={saving} onFinish={(values) => {
                const details = normalizeDetails(values)
                setSaving(true)
                try {
                  localStorage.setItem(key, JSON.stringify(details))
                  setDirty(false)
                  notifyProfileChanged()
                  form.setFieldsValue(details)
                  setNoticeState({ key, message: t('profile:saved'), type: 'status' })
                } catch {
                  setNoticeState({ key, message: t('tryAgain'), type: 'error' })
                } finally {
                  setSaving(false)
                }
              }}>
                <Form.Item name="displayName" label={t('displayName')} rules={[{required:true,whitespace:true,max:100,message:t('profile:nameRule')}]}><Input maxLength={100} /></Form.Item>
                <div className="profile-fields">
                <Form.Item name="email" label={t('email')} rules={[{type:'email', max:255, message:t('profile:emailRule')}]}><Input maxLength={255} /></Form.Item>
                <Form.Item name="mobile" label={t('mobile')}><Input maxLength={32} /></Form.Item>
                </div>
                <Form.Item name="avatar" label={t('avatarURL')} rules={[{validator: (_, value) => validAvatar(value) ? Promise.resolve() : Promise.reject(new Error(t('profile:avatarRule')))}]}><Input placeholder="https://" maxLength={500} /></Form.Item>
                <Form.Item name="bio" label={t('profile:bio')}><Input.TextArea maxLength={400} rows={4} showCount /></Form.Item>
                <Space wrap>
                  <Button type="primary" htmlType="submit" loading={saving}>{t('profile:saveLocal')}</Button>
                  <Button disabled={saving} onClick={() => confirmDiscard(() => { setDirty(false); form.resetFields(); form.setFieldsValue(saved); setNoticeState(undefined) }, dirty)}>{t('profile:discard')}</Button>
                  <Button type="text" danger disabled={saving} onClick={resetLocalProfile}>{t('profile:resetLocal')}</Button>
                </Space>
              </Form>
              {notice && <p role={noticeState?.type === 'error' ? 'alert' : 'status'}>{notice}</p>}
            </> },
            { key: 'preferences', label: t('profile:preferences'), children: <>
              <SettingsFields />
              <Button onClick={resetPreferences}>{t('restoreDefaults')}</Button>
            </> },
            { key: 'password', destroyOnHidden: true, label: t('changePassword'), children: <PasswordForm endpoint="/auth/password/change"
              token={token} onExpired={onExpired} onSaved={onExpired} showTotp={authenticatorEnabled} /> },
            { key: 'sessions', destroyOnHidden: true, label: t('profile:sessions'), children: <SessionList endpoint="/auth/sessions"
              token={token} onExpired={onExpired} own revoke /> },
            ...(authenticatorEnabled ? [{ key: 'totp', destroyOnHidden: true, label: t('authenticator'), children: <Authenticator endpoint="/auth/totp"
              token={token} onExpired={onExpired} onChanged={onExpired} /> }] : [])
          ]} />
        </Card>
      </div>
    </section>
  )
}
