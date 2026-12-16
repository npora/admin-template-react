import { useEffect } from 'react'
import { Alert, Button } from 'antd'
import { useTranslation } from 'react-i18next'
import { finishStartup } from './index'

export default function PageLoadFailure() {
  const { t } = useTranslation()
  useEffect(finishStartup, [])
  return (
    <Alert type="warning" showIcon title={t('pageLoadErrorTitle')}
      description={t(navigator.onLine === false ? 'pageLoadOffline' : 'pageLoadFailed')}
      action={<Button type="primary" onClick={() => window.location.reload()}>{t('appUpdateRefresh')}</Button>}
    />
  )
}
