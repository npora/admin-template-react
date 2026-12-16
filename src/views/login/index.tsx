import { useEffect, useRef, useState } from 'react'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { Link } from 'react-router'
import { Alert, App as AntApp, Button, Checkbox, Form, Input, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { api, ApiError, prefetchTransport } from '../../api/client'
import type { Session } from '../../auth/types'
import type { Credential } from '../../auth/credential'
import { appTitle, authenticatorEnabled, demoEnabled, tokenStorageMode } from '../../config/app'
import Brand from '../../components/Brand'
import LanguageSwitch from '../../components/LanguageSwitch'

interface LoginFields {
  username: string
  password: string
  totpCode?: string
  remember?: boolean
}

export default function Login({
  onLogin
}: {
  onLogin: (credential: Credential, session: Session, remember: boolean) => void
}) {
  const { t } = useTranslation()
  const { notification } = AntApp.useApp()
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const [pending, setPending] = useState(false)
  const [totp, setTotp] = useState(authenticatorEnabled)
  const [totpRequired, setTotpRequired] = useState(false)
  const [error, setError] = useState('')
  const [retryAt, setRetryAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const seconds = Math.max(0, Math.ceil((retryAt - now) / 1000))

  useEffect(() => {
    if (!retryAt) return
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= retryAt) setRetryAt(0)
    }, 250)
    return () => window.clearInterval(timer)
  }, [retryAt])

  async function submit(fields: LoginFields) {
    if (active.current || Date.now() < retryAt) return
    const controller = new AbortController()
    active.current = controller
    const remember = Boolean(fields.remember)
    setPending(true)
    setError('')
    try {
      const login = await api.login({
        username: fields.username.trim(),
        password: fields.password,
        rememberMe: remember,
        totpCode: totp ? fields.totpCode?.trim() || undefined : undefined
      }, controller.signal)
      try {
        const session = await api.session(login.accessToken, controller.signal)
        if (controller.signal.aborted) {
          void api.logout(login.accessToken).catch(() => {})
          return
        }
        notification.success({
          title: t('signedInSuccessfully'),
          description: t('signInWelcome', { name: session.user.displayName || session.user.username }),
          placement: 'topRight'
        })
        onLogin({ token: login.accessToken, expiresAt: login.expiresAt }, session, remember)
      } catch (error) {
        void api.logout(login.accessToken).catch(() => {})
        throw error
      }
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError) {
        if (String(error.code) === '10003') {
          setTotp(true)
          setTotpRequired(true)
        }
        if (error.status === 429 && Number.isSafeInteger(error.retryAt) && error.retryAt > Date.now()) {
          setNow(Date.now())
          setRetryAt(error.retryAt)
        }
        setError(error.message)
      } else setError(t('signInNetworkError'))
    } finally {
      active.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <main className="login login--split">
      <div className="login__language"><LanguageSwitch /></div>
      <section className="login__brand" aria-label={appTitle}>
        <div className="login__brand-copy">
          <span className="login__mark" aria-hidden="true">{appTitle.charAt(0).toUpperCase()}</span>
          <h1>{appTitle}</h1>
          <p>{t('reactStarterTagline')}</p>
        </div>
        <small>Powered by Npora</small>
      </section>
      <div className="login__content">
        <Form<LoginFields> className="login__card" onFocus={prefetchTransport} onFinish={submit} disabled={pending} requiredMark={false}>
          <div className="login__mobile-brand"><Brand /></div>
          <header>
            <h1>{t('welcomeBack')}</h1>
            <p>{t('enterYourCredentialsToAccessTheWorkspace')}</p>
          </header>
          <Form.Item name="username" rules={[{ required: true, whitespace: true, message: t('enterYourUsername') }]}>
            <Input prefix={<UserOutlined />} allowClear autoComplete="username" placeholder={t('username')} aria-label={t('username')} />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: t('enterYourPassword') }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" placeholder={t('password')} aria-label={t('password')} />
          </Form.Item>
          {totp && (
            <Form.Item name="totpCode" rules={[
              { required: totpRequired, message: t('enterAuthenticatorCode') },
              { pattern: /^[0-9]{6}$/, message: t('enterAuthenticatorCode') }
            ]}>
              <Input
                prefix={<LockOutlined />}
                aria-label={t('authenticatorCode')}
                placeholder={t(totpRequired ? 'enterAuthenticatorCode' : 'authenticatorCodeOptional')}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
              />
            </Form.Item>
          )}
          <div className="login__options">
            {tokenStorageMode !== 'memory' && (
              <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>{t('rememberLogin')}</Checkbox>
              </Form.Item>
            )}
            <Link to="/forgot-password">{t('forgotPassword')}</Link>
          </div>
          {error && <Alert type="error" showIcon title={error} />}
          {seconds > 0 && <p id="sign-in-retry" role="timer">{t('signInRetryAfter', { seconds })}</p>}
          <Button type="primary" htmlType="submit" loading={pending} disabled={seconds > 0}
            aria-describedby={seconds > 0 ? 'sign-in-retry' : undefined}>
            {t('signIn')}
          </Button>
          {demoEnabled && (
            <div role="note">
              <p className="login__demo">
                <Tag color="blue">{t('demo')}</Tag>
                <span>{t('demoCredentialsHint')}</span>
              </p>
              <p className="login__notice">{t('demoNotice')}</p>
            </div>
          )}
        </Form>
      </div>
    </main>
  )
}
