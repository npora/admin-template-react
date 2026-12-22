import { DictProvider } from '../app/DictProvider'
import { useLocalProfile } from '../views/profile/useLocalProfile'
import { appTitle } from '../config/app'
import { clearScreenLock } from '../layout/screen-lock'
import { finishStartup } from '../startup'
import { lazyPage } from '../startup/lazyPage'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { App, Button, Modal } from 'antd'
import { useTranslation } from 'react-i18next'
import { api, ApiError, isUnauthorizedError } from '../api/client'
import { saveCredential, storedCredential } from '../auth/credential'
import { can } from '../auth/permissions'
import type { Session } from '../auth/types'
import Login from '../views/login'
import { loginDestination, collectPages, collectRedirects, routePathMatches } from './menu'
import { getSystemPage, systemPages } from './system-pages'

const ErrorPage = lazyPage(() => import('../views/error'))
const Layout = lazyPage(() => import('../layout'))
const Dashboard = lazyPage(() => import('../views/dashboard'))
const Profile = lazyPage(() => import('../views/profile'))
const PasswordRecovery = lazyPage(() => import('../views/forgot-password'))

function RouteError({ forbidden }: { forbidden: boolean }) {
  const { t } = useTranslation()
  return (
    <Suspense fallback={<main className="login" role="status">{t('loadingPage')}</main>}>
      <ErrorPage forbidden={forbidden} />
    </Suspense>
  )
}

export default function AppRouter() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const [credential, setCredential] = useState(storedCredential)
  const [session, setSession] = useState<Session>()
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { message } = App.useApp()
  const localProfile = useLocalProfile(session?.user)
  const path = location.pathname
  const login = routePathMatches(path, '/login')
  const recovery = routePathMatches(path, '/forgot-password')
  const missing = routePathMatches(path, '/404')
  const menus = collectPages(session?.routes ?? [], '', [], false, (node) =>
    node.name && i18n.getFixedT('zh-CN', 'routes')(node.name) === node.title
      ? t('routes:' + node.name, { defaultValue: node.title })
      : node.title
  )
  const pageTitle = missing ? '404' : recovery ? t('routes:ForgotPassword') : login ? t('routes:Login')
    : routePathMatches(path, '/profile') ? t('routes:Profile')
    : menus.find(page => routePathMatches(page.path, path))?.title ?? t('routes:Dashboard')
  useEffect(() => { document.title = pageTitle + ' - ' + appTitle }, [pageTitle])
  const [logoutDirty, setLogoutDirty] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [logoutError, setLogoutError] = useState(false)
  const refreshController = useRef<AbortController | null>(null)
  useEffect(() => () => refreshController.current?.abort(), [credential?.token])
  const [refreshing, setRefreshing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [expire] = useState(() => () => {
    clearScreenLock()
    saveCredential(null)
    setCredential(null)
    setSession(undefined)
    setLogoutConfirmOpen(false)
    setLogoutError(false)
    setLoadError(false)
  })

  useEffect(() => {
    if (!credential || session) return
    const controller = new AbortController()
    api
      .session(credential.token, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSession(data)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isUnauthorizedError(error))
          expire()
        else setLoadError(true)
      })
    return () => controller.abort()
  }, [credential, session, attempt, expire])

  async function refreshAuthorization(token: string) {
    if (refreshController.current || storedCredential()?.token !== token) return
    const controller = new AbortController()
    refreshController.current = controller
    setRefreshing(true)
    try {
      const data = await api.session(token, controller.signal)
      if (controller.signal.aborted || storedCredential()?.token !== token) return
      void message.success(t('permissionsUpdated'))
      setSession((previous) => previous === session ? data : previous)
    } catch (error) {
      if (controller.signal.aborted || storedCredential()?.token !== token) return
      if (isUnauthorizedError(error)) expire()
      else void message.error(error instanceof ApiError ? error.message : t('sessionLoadFailed'))
    } finally {
      refreshController.current = null
      setRefreshing(false)
    }
  }

  async function logout(token: string) {
    if (loggingOut || storedCredential()?.token !== token) return
    setLoggingOut(true)
    setLogoutError(false)
    try {
      await api.logout(token)
      if (storedCredential()?.token !== token) return
      expire()
      void navigate('/login', { replace: true })
    } catch (error) {
      if (storedCredential()?.token !== token) return
      if (isUnauthorizedError(error)) {
        expire()
        void navigate('/login', { replace: true })
      } else setLogoutError(true)
    } finally {
      setLoggingOut(false)
    }
  }

  useEffect(() => {
    if (!credential || loadError || routePathMatches(location.pathname, '/forgot-password') || routePathMatches(location.pathname, '/404')) finishStartup()
  }, [credential, loadError, location.pathname])

  if (routePathMatches(location.pathname, '/404')) return <RouteError forbidden={false} />

  if (routePathMatches(location.pathname, '/forgot-password'))
    return (
      <Suspense fallback={<main className="login" role="status">{t('loadingPage')}</main>}>
        <PasswordRecovery onReset={expire} />
      </Suspense>
    )

  if (!credential && !login) {
    const destination = (path === '/' ? '/dashboard' : path) + location.search + location.hash
    return <Navigate replace to={'/login?redirect=' + encodeURIComponent(destination)} />
  }
  if (!credential)
    return (
      <Login
        onLogin={(next, data, remember) => {
          saveCredential(next, remember)
          setLoadError(false)
          setSession(data)
          setCredential(next)
        }}
      />
    )

  if (!session)
    return (
      <main className="login">
        {loadError ? (
          <div className="panel">
            <p role="alert">{t('sessionLoadFailed')}</p>
            <Button
              onClick={() => {
                setLoadError(false)
                setAttempt((value) => value + 1)
              }}
            >
              {t('tryAgain')}
            </Button>
          </div>
        ) : (
          <p role="status">{t('restoringSession')}</p>
        )}
      </main>
    )

  if (login) return <Navigate replace to={loginDestination(location.search)} />
  const pages = menus.flatMap((menu) => {
    const definition = getSystemPage(menu.component)
    return definition ? [{ ...menu, definition }] : []
  })
  const visiblePages = pages.filter(
    (page) => !page.hidden && (!page.definition.permission || can(session.user, page.definition.permission))
  )
  const current = pages.find((page) => routePathMatches(page.path, location.pathname))
  const CurrentPage = routePathMatches(location.pathname, '/profile') ? Profile
    : current && (!current.definition.permission || can(session.user, current.definition.permission))
      ? current.definition.page
      : undefined
  const routeRedirect = collectRedirects(session.routes).find((item) =>
    routePathMatches(item.path, location.pathname)
  )
  if (routeRedirect) {
    const target = new URL(routeRedirect.to, window.location.origin)
    if (!target.search && location.search) target.search = location.search
    if (!target.hash && location.hash) target.hash = location.hash
    return <Navigate replace to={target.pathname + target.search + target.hash} />
  }
  if (routePathMatches(location.pathname, '/')) return <Navigate replace to={'/dashboard' + location.search + location.hash} />
  const home = routePathMatches(location.pathname, '/dashboard')
  const denied = Boolean(current) || Object.values(systemPages).some(
    ({ path }) => routePathMatches(path, location.pathname)
  )

  if (!home && !CurrentPage) return <RouteError forbidden={denied} />

  const { displayName, avatar } = localProfile
  const token = credential.token
  const account = session.user
  function renderPage(path: string) {
    if (routePathMatches(path, '/dashboard')) return <Dashboard displayName={displayName} pages={visiblePages} />
    if (routePathMatches(path, '/profile')) return <Profile token={token} user={account} onExpired={expire} />
    const available = pages.find((page) => routePathMatches(page.path, path) && (!page.definition.permission || can(account, page.definition.permission)))
    const Page = available?.definition.page
    return Page ? <Page token={token} user={account} onExpired={expire} /> : null
  }
  return (
    <Suspense fallback={<main className="login" role="status">{t('loadingPage')}</main>}>
      <DictProvider key={account.id} token={token} session={session} onExpired={expire}>
        <Layout
          home={home}
          current={current}
          visiblePages={visiblePages}
          displayName={displayName}
          avatar={avatar}
          logoutError={logoutError}
          loggingOut={loggingOut}
          refreshing={refreshing}
          onRefresh={() => void refreshAuthorization(credential.token)}
          onLogout={dirty => { setLogoutDirty(dirty); setLogoutConfirmOpen(true) }}
          onRelogin={() => void logout(credential.token)}
          renderPage={renderPage}
        />
        <Modal
          title={t('signOut')}
          open={logoutConfirmOpen}
          centered
          mask={{ closable: false }}
          okText={t('signOut')}
          cancelText={t('cancel')}
          onCancel={() => setLogoutConfirmOpen(false)}
          onOk={() => {
            setLogoutConfirmOpen(false)
            void logout(credential.token)
          }}
        >
          <p>{t('signOutConfirm')}</p>
          {logoutDirty && <p>{t('discardChangesConfirm')}</p>}
        </Modal>
      </DictProvider>
    </Suspense>
  )
}
