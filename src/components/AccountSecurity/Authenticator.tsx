import { useUnsavedChanges } from '../../layout/unsaved'
import { Alert, App, Button, Form, Input, Spin, Tag, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, request } from '../../api/client'
import { useAccountRequest } from './useAccountRequest'

interface Status { available: boolean; enabled: boolean }
interface Setup { secret: string; uri: string }
type Values = { password: string; code: string }

export default function Authenticator({ token, endpoint, administrator = false, account, onExpired, onChanged }: {
  token: string
  endpoint: string
  administrator?: boolean
  account?: string
  onExpired: () => void
  onChanged: () => void
}) {
  const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty, 'security')
  const { t } = useTranslation()
  const { message } = App.useApp()
  const identity = `${endpoint}:${token}`
  const [statusState,setStatusState]=useState<{key:string; value:Status}>()
  const [loadFailure,setLoadFailure]=useState('')
  const [setupState,setSetupState]=useState<{key:string; value:Setup}>()
  const [form]=Form.useForm<Values>()
  const [attempt,setAttempt]=useState(0)
  const requestKey = `${identity}:${attempt}`
  const status = statusState?.key === identity ? statusState.value : undefined
  const setup = setupState?.key === identity ? setupState.value : undefined
  const loadError = loadFailure === requestKey
  const { busy, error, run } = useAccountRequest(token,onExpired)
  useEffect(()=>{
    const controller=new AbortController()
    form.resetFields()
    request<Status>(endpoint,{token,signal:controller.signal}).then(value=>{
      if(!controller.signal.aborted)setStatusState({key:identity,value})
    }).catch((error:unknown)=>{
      if(controller.signal.aborted)return
      if(error instanceof ApiError&&(error.status===401||String(error.code)==='10002'))onExpired()
      else setLoadFailure(requestKey)
    })
    return ()=>controller.abort()
  },[endpoint,token,onExpired,attempt,form,identity,requestKey])
  if(loadError)return <Alert type="error" title={t('tryAgain')} action={<Button onClick={()=>setAttempt(value=>value+1)}>{t('tryAgain')}</Button>} />
  if(!status)return <Spin />
  if(!status.available&&!status.enabled)return <Alert type="info" title={t('authenticatorUnavailable')} />

  function submit({password,code}:Values){
    if(status?.enabled){
      void run(endpoint+'/disable',{json:{password,code}},()=>{
        setStatusState({key:identity,value:{available:true,enabled:false}})
        form.resetFields()
        void message.success(t(administrator ? 'userAuthenticatorChanged' : 'authenticatorChanged'))
        onChanged()
      })
    }else if(setup){
      void run(endpoint+'/enable',{json:{password,code}},()=>{
        setSetupState(undefined)
        setStatusState({key:identity,value:{available:true,enabled:true}})
        form.resetFields()
        void message.success(t(administrator ? 'userAuthenticatorChanged' : 'authenticatorChanged'))
        onChanged()
      })
    }else{
      void run<Setup>(endpoint+'/setup',{json:{password}},value=>{
        setSetupState({key:identity,value})
        if (administrator) {
          setDirty(false)
          form.resetFields()
          setStatusState({key:identity,value:{available:true,enabled:true}})
          void message.success(t('userAuthenticatorCreated'))
        } else {
          form.resetFields(['code'])
        }
      })
    }
  }

  return <>
    <p>{administrator ? t('userAuthenticatorDescription', { account }) : t('authenticatorDescription')}</p>
    <Tag color={status.enabled?'green':'default'}>{t(status.enabled?'authenticatorBound':'authenticatorUnbound')}</Tag>
    {setup && <Alert type="info" title={t('authenticatorSecret')}
      description={<><p>{administrator ? t('userAuthenticatorSetupHint', { account }) : t('authenticatorSetupHint')}</p><Typography.Text copyable code>{setup.secret}</Typography.Text></>} />}
    {setup && administrator ? <Button onClick={()=>{setSetupState(undefined);onChanged()}}>{t('authenticatorSaved')}</Button> :
    <Form form={form} onValuesChange={(_, values) => setDirty(Object.values(values).some(Boolean))} layout="vertical" disabled={busy} onFinish={submit}>
      <Form.Item name="password" label={t(administrator?'administratorPassword':'password')} rules={[{required:true}]}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      {(status.enabled||setup)&&<Form.Item name="code" label={t('authenticatorCode')} rules={[{required:true,pattern:/^[0-9]{6}$/}]}>
        <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
      </Form.Item>}
      {error&&<Alert type="error" title={error} />}
      {setup && !administrator && <Button disabled={busy} onClick={() => {
        setSetupState(undefined)
        setDirty(false)
        form.resetFields()
      }}>{t('cancel')}</Button>}
      <Button type="primary" htmlType="submit"  loading={busy}>{t(status.enabled?'authenticatorDisable':setup?'authenticatorEnable':administrator?'createAndActivateAuthenticator':'authenticatorStart')}</Button>
    </Form>}
  </>
}
