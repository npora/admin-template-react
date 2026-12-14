import { useEffect } from 'react'
import { Button, Result } from 'antd'
import { useTranslation } from 'react-i18next'
import { finishStartup } from './index'

export default function PageLoadFailure() {
  const { t } = useTranslation()
  useEffect(finishStartup, [])
  return (
    <Result status="warning" title={t('pageLoadErrorTitle')}
      subTitle={t(navigator.onLine === false ? 'pageLoadOffline' : 'pageLoadFailed')}
      extra={<Button type="primary" onClick={() => window.location.reload()}>{t('appUpdateRefresh')}</Button>}
    />
  )
}
