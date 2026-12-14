import { useUnsavedChanges } from '../../layout/unsaved'
import { Alert, App, Button, Form, Input, Spin } from 'antd'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, request } from '../../api/client'
import { useAccountRequest } from './useAccountRequest'

type Values = { currentPassword: string; newPassword: string; confirmation: string; totpCode?: string }

export default function PasswordForm({ token, endpoint, administrator = false, showTotp, onExpired, onSaved }: {
  token: string
  endpoint: string
  administrator?: boolean
  showTotp?: boolean
  onExpired: () => void
  onSaved: () => void
}) {
  const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty, 'security')
  const { t } = useTranslation()
  const { message } = App.useApp()
  const [form] = Form.useForm<Values>()
  const { busy, error, run } = useAccountRequest(token, onExpired)
  const [statusResult, setStatusResult] = useState<{ token: string; attempt: number; enabled: boolean }>()
  const [statusFailure, setStatusFailure] = useState<{ token: string; attempt: number }>()
  const [statusAttempt, setStatusAttempt] = useState(0)
  const statusReady = !showTotp || (statusResult?.token === token && statusResult.attempt === statusAttempt)
  const statusError = statusFailure?.token === token && statusFailure.attempt === statusAttempt
  const totpRequired = Boolean(showTotp && statusReady && statusResult?.enabled)

  useEffect(() => {
    if (!showTotp) {
      return
    }
    const controller = new AbortController()
    request<{ available: boolean; enabled: boolean }>('/auth/totp', { token, signal: controller.signal })
      .then((status) => {
        if (controller.signal.aborted) return
        setStatusResult({ token, attempt: statusAttempt, enabled: status.enabled })
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && (reason.status === 401 || String(reason.code) === '10002')) onExpired()
        else setStatusFailure({ token, attempt: statusAttempt })
      })
    return () => controller.abort()
  }, [showTotp, token, statusAttempt, onExpired])

  return (
    <Spin spinning={Boolean(showTotp && !statusReady && !statusError)}>
      {!administrator && <p>{t('changePasswordDescription')}</p>}
      {statusError && (
        <Alert
          type="error"
          title={t('tryAgain')}
          action={<Button onClick={() => setStatusAttempt((value) => value + 1)}>{t('tryAgain')}</Button>}
        />
      )}
      {statusReady && (
        <Form
          form={form} onValuesChange={(_, values) => setDirty(Object.values(values).some(Boolean))}
          layout="vertical"
          disabled={busy}
          onFinish={({ currentPassword, newPassword, totpCode }: Values) => {
            void run(endpoint, { method: 'POST', json: { currentPassword, newPassword, totpCode: totpCode || undefined } }, () => {
              form.resetFields()
              if (!administrator) void message.success(t('passwordUpdated'))
              onSaved()
            })
          }}
        >
          <Form.Item name="currentPassword" label={t(administrator ? 'administratorPassword' : 'currentPasswordLabel')} rules={[{ required: true, max: 128 }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          {totpRequired && (
            <Form.Item name="totpCode" label={t('authenticatorCode')} rules={[
              { required: true, message: t('enterAuthenticatorCode') },
              { pattern: /^[0-9]{6}$/, message: t('enterAuthenticatorCode') }
            ]}>
              <Input autoComplete="one-time-code" inputMode="numeric" maxLength={6} />
            </Form.Item>
          )}
          <Form.Item name="newPassword" label={t('newPasswordLabel')} rules={[{ required: true, min: 6, max: 128 }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item name="confirmation" label={t('confirmNewPassword')} dependencies={['newPassword']} rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator: (_, value: string) => value === getFieldValue('newPassword')
                ? Promise.resolve()
                : Promise.reject(new Error(t('passwordMismatch')))
            })
          ]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          {error && <Alert type="error" title={error} />}
          <Button type="primary" htmlType="submit" loading={busy}>{t(administrator ? 'resetPassword' : 'changePassword')}</Button>
        </Form>
      )}
    </Spin>
  )
}
