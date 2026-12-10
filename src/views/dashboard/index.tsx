import { ApartmentOutlined, ArrowRightOutlined, LockOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { appTitle } from '../../config/app'
import { menuAddress } from '../../router/menu'
import type { MenuPage } from '../../router/menu'
import { getDashboardEntries } from './entries'

const icons = {
  'system/user/index': UserOutlined,
  'system/department/index': ApartmentOutlined,
  'system/role/index': LockOutlined,
  'system/menu/index': SettingOutlined
} as const

export default function Dashboard({ displayName, pages }: { displayName: string; pages: MenuPage[] }) {
  const { t } = useTranslation()
  const entries = getDashboardEntries(pages)

  return (
    <section className="dashboard">
      <div className="dashboard__welcome">
        <span>{appTitle}</span>
        <h1>{t('welcomeBack')} · {displayName}</h1>
        <p>{t('reactStarterTagline')}</p>
      </div>
      {entries.length > 0 && (
        <div className="dashboard__entries">
          {entries.map(({ page, component, title, description }) => {
            const Icon = icons[component as keyof typeof icons]
            return (
            <Link className="dashboard__entry" key={page.path} to={menuAddress(page)}>
              <span>
                <strong><Icon /> {t(title, { defaultValue: page.title })}</strong>
                <small>{t(description)}</small>
              </span>
              <ArrowRightOutlined aria-hidden="true" />
            </Link>
          )})}
        </div>
      )}
    </section>
  )
}
