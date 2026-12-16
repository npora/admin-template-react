import { getMenuIcon } from '../icons/menu'
import {
  CloseOutlined, MoreOutlined, ApartmentOutlined, AuditOutlined, BookOutlined, DownOutlined, FileTextOutlined, RightOutlined,
  FolderOpenOutlined, FullscreenExitOutlined, FullscreenOutlined, HomeOutlined, LockOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined, MoonOutlined, SearchOutlined, SettingOutlined, SunOutlined,
  UserOutlined
} from '@ant-design/icons'
import { Avatar, Breadcrumb, Button, Dropdown, Input, Modal, Watermark } from 'antd'
import { Activity, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { Link, useBlocker, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { appTitle, demoEnabled } from '../config/app'
import Brand from '../components/Brand'
import LanguageSwitch from '../components/LanguageSwitch'
import { menuAddress } from '../router/menu'
import type { MenuPage } from '../router/menu'
import { usePreferences } from '../settings/preferences'
import PageContent from './components/PageContent'
import AppSettings from './components/AppSettings'
import ScreenLock from './components/ScreenLock'
import { readScreenLock } from './screen-lock'
import { cacheOrder, pageCacheLimit } from './page-cache'
import { DirtyForms, useConfirmDiscard, type DirtyRegistry } from './unsaved'
import { storedCredential } from '../auth/credential'

const cacheLimit = pageCacheLimit(import.meta.env.VITE_PAGE_CACHE_LIMIT)

interface LayoutProps {
  home: boolean
  current?: MenuPage
  visiblePages: MenuPage[]
  displayName: string
  avatar?: string
  logoutError: boolean
  loggingOut: boolean
  onLogout: (dirty: boolean) => void
  onRelogin: () => void
  refreshing: boolean
  onRefresh: () => void
  renderPage: (path: string) => ReactNode
}

const icons = {
  'system/user/index': UserOutlined,
  'system/department/index': ApartmentOutlined,
  'system/role/index': LockOutlined,
  'system/menu/index': SettingOutlined,
  'system/dict/index': BookOutlined,
  'system/audit-log/index': AuditOutlined
}

export default function Layout({
  home, current, visiblePages, displayName, avatar, logoutError, loggingOut, onLogout, onRelogin, refreshing, onRefresh, renderPage
}: LayoutProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { preferences, update, dark } = usePreferences()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 767px)').matches)
  const [mobileOpen, setMobileOpen] = useState(false)
  const sidebar = useRef<HTMLElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!mobileOpen || !mobile) return
    const trigger = menuTrigger.current
    sidebar.current?.querySelector<HTMLElement>('a, button')?.focus()
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('keydown', close)
      trigger?.focus({ preventScroll: true })
    }
  }, [mobile, mobileOpen])
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [activeSearchResult, setActiveSearchResult] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement))
  const [fullscreenError, setFullscreenError] = useState(false)
  const [lockOpen, setLockOpen] = useState(false)
  const [locked, setLocked] = useState(() => Boolean(readScreenLock()))
  const [closedGroups, setClosedGroups] = useState<string[]>([])
  const path = location.pathname
  const address = path + location.search + location.hash
  const [forms] = useState<DirtyRegistry>(() => new Map())
  const confirmDiscard = useConfirmDiscard()
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    forms.size > 0 && (nextLocation.pathname !== '/login' || Boolean(storedCredential())) &&
    (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search))
  const [recent, setRecent] = useState<string[]>([])
  const [trackedAddress, setTrackedAddress] = useState('')
  const [visited, setVisited] = useState<Record<string, string>>({})
  const [versions, setVersions] = useState<Record<string, number>>({})
  const eligible = new Set(visiblePages.filter(page => page.keepAlive && page.path in visited).map(page => page.path))
  const retained = recent.filter(item => item !== path && eligible.has(item))
  if (trackedAddress !== address) {
    setRecent(cacheOrder(recent, path, eligible, cacheLimit))
    setTrackedAddress(address)
    setVisited(previous => ({ ...previous, [path]: address }))
  } else if (recent.some(item => item !== path && !eligible.has(item))) {
    // Permission changes and closed tabs must also release their hidden trees.
    setRecent(recent.filter(item => item === path || eligible.has(item)))
  }
  function discardCurrent() {
    forms.clear()
    setRecent(previous => previous.filter(item => item !== path))
  }
  function guardTabChange(targets: string[], action: () => void) {
    if (!targets.includes(path) || !forms.size) return action()
    confirmDiscard(() => {
      discardCurrent()
      action()
    }, true)
  }
  const mode = mobile ? 'sidebar' : preferences.layout

  useEffect(() => {
    const viewport = matchMedia('(max-width: 767px)')
    const resize = () => {
      setMobileOpen(false)
      setMobile(viewport.matches)
    }
    const change = () => setFullscreen(Boolean(document.fullscreenElement))
    viewport.addEventListener('change', resize)
    document.addEventListener('fullscreenchange', change)
    return () => {
      viewport.removeEventListener('change', resize)
      document.removeEventListener('fullscreenchange', change)
    }
  }, [])

  const menuGroups = new Map<string, MenuPage[]>()
  for (const page of [...visiblePages].sort((a,b) => (a.order ?? Infinity) - (b.order ?? Infinity))) {
    const section = page.section ?? ''
    const group = menuGroups.get(section) ?? []
    group.push(page)
    menuGroups.set(section, group)
  }
  const entries = [...menuGroups].flatMap(([name, pages]) => name ? [{ name, pages }] :
    pages.map((page) => ({ name: '', pages: [page] })))
  const activeGroup = entries.find(({ pages }) => pages.some((page) => page.path === current?.path))
  const showSidebar = mode === 'sidebar' || (mode === 'mixed' && Boolean(activeGroup?.name))
  const desktopCollapsed = !mobile && sidebarCollapsed

  function pageLink(page: MenuPage) {
    const Icon = getMenuIcon(page.icon) ?? icons[page.component as keyof typeof icons] ?? FileTextOutlined
    return <Link key={page.path} to={menuAddress(page)} title={page.title}
      onClick={() => setMobileOpen(false)} aria-current={(current?.activeMenu ?? current?.path) === page.path ? 'page' : undefined}>
      <Icon /><span>{page.title}</span>
    </Link>
  }
  async function toggleFullscreen() {
    setFullscreenError(false)
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { setFullscreenError(true) }
  }
  function closeSearch() { setMenuSearch(''); setActiveSearchResult(0); setSearchOpen(false) }
  const normalizedTerms = menuSearch.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const searchPages: MenuPage[] = searchOpen ? [
    { path: '/dashboard', title: t('routes:Dashboard'), component: 'dashboard/index', hidden: false, name: 'Dashboard' },
    ...visiblePages
  ] : []
  const searchResults: MenuPage[] = []
  for (const page of searchPages) {
    if (searchResults.length === 12) break
    if (!normalizedTerms.length) {
      searchResults.push(page)
      continue
    }
    const source = page.name ? i18n.getFixedT('zh-CN', 'routes')(page.name) : ''
    const english = page.name ? i18n.getFixedT('en-US', 'routes')(page.name) : ''
    const known = page.title === source || page.title === english
    const searchable = [page.title, page.path, page.section, ...(known ? [source, english] : [])]
      .filter(Boolean).join(' ').normalize('NFKC').toLowerCase()
    if (normalizedTerms.every((term) => searchable.includes(term))) searchResults.push(page)
  }
  function openSearchResult(target: MenuPage) { setMobileOpen(false); closeSearch(); navigate(menuAddress(target)) }
  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !searchResults.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveSearchResult(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + searchResults.length) % searchResults.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      openSearchResult(searchResults[activeSearchResult] ?? searchResults[0])
    }
  }
  useEffect(() => {
    if (!searchOpen || !searchResults.length) return
    document.getElementById(`workspace-menu-search-result-${activeSearchResult}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeSearchResult, searchOpen, searchResults.length])
  const homeLink = <Link to="/dashboard" title={t('routes:Dashboard')} aria-current={home ? 'page' : undefined}
    onClick={() => setMobileOpen(false)}><HomeOutlined /><span>{t('routes:Dashboard')}</span></Link>

  const opened = new Map(Object.keys(visited).map((key, index) => [key, index]))
  const tabPages: MenuPage[] = [...visiblePages, { path: '/profile', title: t('profile:title'), component: 'profile/index', hidden: false }]
  const tabs = tabPages.filter(page => page.fixedTab || page.path in visited)
    .sort((a,b) => Number(Boolean(b.fixedTab)) - Number(Boolean(a.fixedTab)) ||
      (opened.get(a.path) ?? -1) - (opened.get(b.path) ?? -1))
  const fixedTabs = new Set(tabs.filter(page => page.fixedTab).map(page => page.path))
  const closable = (target: string) => target !== '/dashboard' && !fixedTabs.has(target)
  function closeTabs(targets: string[], keep?: string) {
    guardTabChange(targets, () => removeTabs(targets, keep))
  }
  function removeTabs(targets: string[], keep?: string) {
    const removed = new Set(targets)
    const currentIndex = tabs.findIndex(page => page.path === path)
    setVisited(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!removed.has(key))))
    setVersions(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!removed.has(key))))
    if (keep && removed.has(path)) {
      navigate(visited[keep] ?? keep, { replace: true })
    } else if (removed.has(path)) {
      const remaining = tabs.filter(page => !removed.has(page.path))
      const next = remaining[currentIndex] ?? remaining[currentIndex - 1]
      navigate(next ? visited[next.path] ?? menuAddress(next) : '/dashboard', { replace: true })
    }
  }
  function tabMenu(target: string) {
    return {
      items: [
        { key: 'refresh', label: t('refreshTab') },
        { key: 'current', label: t('closeCurrentTab'), disabled: !closable(target) },
        { key: 'others', label: t('closeOtherTabs') },
        { key: 'all', label: t('closeAllTabs') }
      ],
      onClick: ({ key }: { key: string }) => {
        if (key === 'refresh') {
          guardTabChange([path], () => {
            setVersions(previous => ({ ...previous, [target]: (previous[target] ?? 0) + 1 }))
            if (target !== path) navigate(visited[target] ?? target)
            else setRecent(previous => cacheOrder(previous, path, eligible, cacheLimit))
          })
        } else if (key === 'current' && closable(target)) {
          closeTabs([target])
        } else if (key === 'others' || key === 'all') {
          const keep = key === 'all' ? '/dashboard' : target
          closeTabs(Object.keys(visited).filter(item => closable(item) && item !== keep), keep)
        }
      }
    }
  }

  return (
    <div className={`shell shell--${mode}${showSidebar ? ' shell--with-sidebar' : ''}${desktopCollapsed ? ' shell--collapsed' : ''}${mobileOpen ? ' shell--mobile-open' : ''}`}>
      {showSidebar && <aside ref={sidebar} id="app-sidebar" className="shell__sidebar">
        {preferences.logo && <Brand />}
        <nav aria-label={t(mode === 'mixed' ? 'secondaryNavigation' : 'primaryNavigation')}>
          {mode === 'sidebar' && homeLink}
          {(mode === 'mixed' ? (activeGroup ? [activeGroup] : []) : entries).map(({ name, pages }) => {
            if (!name) return pageLink(pages[0])
            const open = !closedGroups.includes(name)
            const GroupIcon = pages.some(page => page.component.startsWith('system/')) ? SettingOutlined : FolderOpenOutlined
            if (desktopCollapsed) return <Dropdown key={name} trigger={['click','hover']} placement="bottomLeft" menu={{
              selectedKeys: current ? [current.path] : [], items: pages.map(page => ({key:menuAddress(page),label:page.title})),
              onClick: ({key}) => navigate(key)
            }}><button className="shell__menu-title" type="button" aria-label={name} title={name}><GroupIcon /></button></Dropdown>
            return <div className="shell__menu-group" key={name}>
              <button className="shell__menu-title" type="button" aria-expanded={open}
                onClick={() => setClosedGroups(open ? closedGroups.filter(n => n !== name).concat(name) : closedGroups.filter(n => n !== name))}>
                <GroupIcon /><span>{name}</span><DownOutlined className={open ? 'shell__menu-arrow is-open' : 'shell__menu-arrow'} />
              </button>
              {open && <div className="shell__submenu">{pages.map(pageLink)}</div>}
            </div>
          })}
        </nav>
      </aside>}
      {mobile && mobileOpen && <button className="shell__mask" type="button" aria-label={t('closeMenu')} onClick={() => setMobileOpen(false)} />}
      <div className="workspace" inert={mobile && mobileOpen}>
        <header>
          <div className="workspace__location">
            {showSidebar && <Button ref={menuTrigger} aria-controls="app-sidebar" type="text" shape="circle" icon={desktopCollapsed || (mobile && !mobileOpen) ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              aria-label={t(mobile ? mobileOpen ? 'closeMenu' : 'openMenu' : desktopCollapsed ? 'expandSidebar' : 'collapseSidebar')}
              aria-expanded={mobile ? mobileOpen : !desktopCollapsed}
              onClick={() => mobile ? setMobileOpen(!mobileOpen) : setSidebarCollapsed(!sidebarCollapsed)} />}
            {mode !== 'sidebar' ? <nav className="workspace__top-nav" aria-label={t('primaryNavigation')}>
              {preferences.logo && <Brand />}{homeLink}
              {entries.map(({name,pages}) => name ? (
                <Dropdown key={name} menu={{ items: pages.map(page => ({key:menuAddress(page),label:page.title})), onClick:({key})=>navigate(key) }}>
                  <Button type="text" onClick={() => mode === 'mixed' && navigate(menuAddress(pages[0]))}>{name}<DownOutlined /></Button>
                </Dropdown>
              ) : pageLink(pages[0]))}
            </nav> : preferences.breadcrumbs && !mobile && <Breadcrumb items={home ? [{title:t('routes:Dashboard')}] : [
              ...(current?.section ? current.section.split(' / ').map(title => ({title})) : []),
              {title:current?.title ?? (location.pathname === '/profile' ? t('profile:title') : t('routes:Dashboard'))}
            ]} />}
          </div>
          <div className="workspace__actions">
            <Button type="text" shape="circle" icon={<SearchOutlined />} aria-label={t('menuSearch')} onClick={() => setSearchOpen(true)} />
            <LanguageSwitch compact />
            <Button type="text" shape="circle" icon={dark ? <SunOutlined /> : <MoonOutlined />}
              aria-label={t(dark ? 'switchToLightMode' : 'switchToDarkMode')} onClick={() => update({mode:dark?'light':'dark'})} />
            {document.fullscreenEnabled && <Button type="text" shape="circle" icon={fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
              aria-label={t(fullscreen ? 'exitFullscreen' : 'enterFullscreen')} onClick={() => void toggleFullscreen()} />}
            <Button type="text" shape="circle" icon={<LockOutlined />} aria-label={t('lockScreen')} onClick={() => setLockOpen(true)} />
            <span className="workspace__separator" />
            <Dropdown placement="bottom" arrow trigger={['click']} menu={{ items: [
              {key:'profile',label:t('profile:title')}, {key:'refresh',label:t(refreshing?'refreshingPermissions':'refreshPermissions'),disabled:refreshing},
              {key:'clear',label:t('clearCache')}, {key:'logout',label:t('signOut'),disabled:loggingOut}
            ], onClick: ({key}) => {
              if (key === 'profile') navigate('/profile')
              if (key === 'refresh') confirmDiscard(onRefresh, forms.size > 0)
              if (key === 'clear') Modal.confirm({
                title: t('clearCache'), content: t('clearCacheConfirm'), okText: t('clearCache'), cancelText: t('cancel'),
                onOk: () => window.location.reload()
              })
              if (key === 'logout') onLogout(forms.size > 0)
            } }}>
              <button type="button" className="workspace__account" aria-label={t('userMenu')}>
                <Avatar shape="square" size={30} src={avatar || undefined} icon={<UserOutlined />} />
                {!mobile && <><span>{displayName}</span><DownOutlined /></>}
              </button>
            </Dropdown>
            <Button type="text" shape="circle" icon={<SettingOutlined />} aria-label={t('appSettings')} onClick={() => setSettingsOpen(true)} />
          </div>
        </header>
        {demoEnabled && <div className="workspace__demo" role="note">{t('demoNotice')}</div>}
        {preferences.tabs && !mobile && <nav className={`workspace__tabs workspace__tabs--${preferences.tabStyle}`} aria-label={t('showTabs')}>
          <Dropdown trigger={['contextMenu']} menu={tabMenu('/dashboard')}>
            <Link to="/dashboard" aria-current={home ? 'page' : undefined}>{t('routes:Dashboard')}</Link>
          </Dropdown>
          {tabs.map(page => <Dropdown key={page.path} trigger={['contextMenu']} menu={tabMenu(page.path)}>
            <span className="workspace__tab">
            <Link to={visited[page.path] ?? menuAddress(page)} aria-current={page.path === path ? 'page' : undefined}>{page.title}</Link>
            {closable(page.path)&&<button type="button" aria-label={t('closeTab',{value:page.title})}
              onClick={()=>closeTabs([page.path])}><CloseOutlined /></button>}
          </span></Dropdown>)}
          <Dropdown trigger={['click']} menu={tabMenu(path)}><Button type="text" className="workspace__tabs-menu" aria-label={t('moreActions')} icon={<MoreOutlined />} /></Dropdown>
        </nav>}
        {[path,...retained].map(pagePath=><Activity key={pagePath} mode={pagePath === path ? 'visible' : 'hidden'}>
          <PageContent key={versions[pagePath] ?? 0} transition={preferences.transition}>
            {pagePath === path && logoutError && <p role="alert">{t('logoutFailed')}</p>}
            {pagePath === path && fullscreenError && <p role="alert">{t('yourBrowserDidNotAllowFullscreen')}</p>}
            <DirtyForms value={forms}>{renderPage(pagePath)}</DirtyForms>
          </PageContent>
        </Activity>)}
      </div>
      {preferences.watermark && <Watermark content={appTitle} className="workspace__watermark" />}
      <Modal centered className="workspace__menu-search" width="min(540px, calc(100vw - 32px))" title={t('menuSearch')} open={searchOpen} onCancel={closeSearch} footer={null} afterOpenChange={open => {
        if (open) document.getElementById('workspace-menu-search')?.focus()
      }}>
        <Input id="workspace-menu-search" role="combobox" aria-autocomplete="list" aria-expanded={searchResults.length > 0}
          aria-controls="workspace-menu-search-results"
          aria-activedescendant={searchResults.length ? `workspace-menu-search-result-${activeSearchResult}` : undefined}
          aria-label={t('menuSearch')} placeholder={t('menuSearchPlaceholder')} prefix={<SearchOutlined />}
          allowClear value={menuSearch} onChange={event => { setMenuSearch(event.target.value); setActiveSearchResult(0) }} onKeyDown={handleSearchKeyDown} />
        <div id="workspace-menu-search-results" className="workspace__menu-search-results" role="listbox" aria-label={t('menuSearch')}>
          {searchResults.map((page, index) => (
            <button id={`workspace-menu-search-result-${index}`} key={page.path} type="button" tabIndex={-1} className="workspace__menu-search-result" role="option"
              aria-selected={index === activeSearchResult} onMouseEnter={() => setActiveSearchResult(index)} onClick={() => openSearchResult(page)}>
              <span className="workspace__menu-search-name">{page.title}</span>
              {page.section && <span className="workspace__menu-search-trail">{page.section}</span>}
              <RightOutlined aria-hidden="true" />
            </button>
          ))}
        </div>
        {!searchResults.length && <p className="workspace__menu-search-empty" role="status">{t('menuSearchEmpty')}</p>}
        <div className="workspace__menu-search-hint">{t('menuSearchKeyboard')}</div>
      </Modal>
      {blocker.state === 'blocked' && <Modal open centered title={t('discardChangesConfirm')}
        okText={t('discardChanges')} okButtonProps={{ danger: true }} cancelText={t('cancel')}
        onCancel={blocker.reset} onOk={() => {
          discardCurrent()
          if (blocker.location.pathname === path) {
            setVersions(previous => ({ ...previous, [path]: (previous[path] ?? 0) + 1 }))
          }
          blocker.proceed()
        }} />}
      <AppSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ScreenLock open={lockOpen} locked={locked} onClose={() => setLockOpen(false)} onLock={setLocked} onLogout={() => confirmDiscard(onRelogin, forms.size > 0)} loggingOut={loggingOut} logoutError={logoutError} />
    </div>
  )
}
