import { UserOutlined } from '@ant-design/icons'
import { Alert, Avatar, Button, Card, Form, Input, Modal, Space, Tabs, Tag } from 'antd'
import { useEffect, useMemo, useState } from 'react'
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

interface Details { displayName: string; email?: string; mobile?: string; avatar?: string; bio?: string }

export default function Profile({ user, token, onExpired }: PageProps) {
  const { t } = useTranslation()
  const { i18n } = useTranslation()
  const { update } = usePreferences()
  const [form] = Form.useForm<Details>()
  const key = `npora-react-profile:${user.id}`
  const defaults = useMemo<Details>(() => ({ displayName: user.displayName || user.username }), [user.displayName, user.username])
  const [profileCache, setProfileCache] = useState<{ key: string; details: Details }>(() => {
    try { return { key, details: { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? '{}') } } }
    catch { return { key, details: defaults } }
  })
  const saved = profileCache.key === key ? profileCache.details : defaults
  const [noticeState, setNoticeState] = useState<{ key: string; message: string; type: 'error' | 'status' }>()
  const notice = noticeState?.key === key ? noticeState.message : ''
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    try {
      const next = { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? '{}') }
      form.setFieldsValue(next)
    } catch {
      form.setFieldsValue(defaults)
    }
  }, [key, defaults, form])

  function resetLocalProfile() {
    Modal.confirm({
      title: t('profile:resetLocal'),
      content: t('profile:resetConfirm'),
      okText: t('profile:resetLocal'),
      cancelText: t('cancel'),
      onOk: () => {
        try {
          localStorage.removeItem(key)
          setProfileCache({ key, details: defaults })
          form.setFieldsValue({ ...defaults, email: '', mobile: '', avatar: '', bio: '' })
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
          <Avatar size={78} src={user.avatar} icon={<UserOutlined />} />
          <h2>{user.displayName || user.username}</h2>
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
          <Tabs items={[
            { key: 'details', label: t('profile:details'), children: <>
              <Alert className="profile-notice" type="info" showIcon title={t('profile:localNotice')} />
              <Form form={form} layout="vertical" requiredMark={false} initialValues={saved} disabled={saving} onFinish={async (details) => {
                setSaving(true)
                try {
                  localStorage.setItem(key, JSON.stringify(details))
                  setProfileCache({ key, details })
                  setNoticeState({ key, message: t('profile:saved'), type: 'status' })
                } catch {
                  setNoticeState({ key, message: t('tryAgain'), type: 'error' })
                } finally {
                  setSaving(false)
                }
              }}>
                <Form.Item name="displayName" label={t('displayName')} rules={[{required:true,whitespace:true,max:100}]}><Input maxLength={100} /></Form.Item>
                <div className="profile-fields">
                <Form.Item name="email" label={t('email')} rules={[{type:'email'}]}><Input maxLength={255} /></Form.Item>
                <Form.Item name="mobile" label={t('mobile')}><Input maxLength={32} /></Form.Item>
                </div>
                <Form.Item name="avatar" label={t('avatarURL')} rules={[{pattern:/^https?:\/\//}]}><Input placeholder="https://" maxLength={500} /></Form.Item>
                <Form.Item name="bio" label={t('profile:bio')}><Input.TextArea maxLength={400} rows={4} showCount /></Form.Item>
                <Space wrap>
                  <Button type="primary" htmlType="submit" loading={saving}>{t('profile:saveLocal')}</Button>
                  <Button disabled={saving} onClick={() => { form.resetFields(); form.setFieldsValue(saved) }}>{t('profile:discard')}</Button>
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
