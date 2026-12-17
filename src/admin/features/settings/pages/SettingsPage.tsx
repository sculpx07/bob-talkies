import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { ErrorState, LoadingBlock, Tabs } from '@/admin/components/ui'
import { SETTINGS_SKIN } from '@/admin/components/ui/pillStyles'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useSettings } from '../api'
import { HistoryTab } from '../components/HistoryTab'
import { SettingsForm } from '../components/SettingsForm'
import { WebsiteSettingsForm } from '../components/WebsiteSettingsForm'
import { InvoiceSettingsForm } from '../components/InvoiceSettingsForm'
import { PaymentSettingsPanel } from '../payments/PaymentSettingsPanel'
import { CrmSettingsPanel } from '../crm/CrmSettingsPanel'
import { NotificationsPanel } from '../notifications/NotificationsPanel'
import { StoragePanel } from '../storage/StoragePanel'
import { AutomationsPanel } from '../automations/AutomationsPanel'

export default function SettingsPage() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const settings = useSettings()
  const tab = params.get('tab') ?? 'settings'

  const s = settings.data
  return (
    <>
      <PageHeader
        title="Settings"
        description={s ? `Last changed ${formatDateTime(s.updatedAt)}${s.updatedBy ? ` by ${s.updatedBy.name}` : ''}` : 'Pricing, booking rules and contact details.'}
      />
      {settings.isLoading ? (
        <LoadingBlock />
      ) : settings.error || !s ? (
        <ErrorState error={settings.error} retry={() => settings.refetch()} />
      ) : (
        <Tabs
          className={SETTINGS_SKIN}
          value={tab}
          onValueChange={(value) => setParams(value === 'settings' ? {} : { tab: value }, { replace: true })}
          items={[
            { value: 'settings', label: 'Settings', content: <SettingsForm settings={s} canEdit={can(PERMISSIONS.SETTINGS_EDIT)} /> },
            { value: 'website', label: 'Website', content: <WebsiteSettingsForm settings={s} canEdit={can(PERMISSIONS.SETTINGS_EDIT)} /> },
            { value: 'invoice', label: 'Invoice', content: <InvoiceSettingsForm settings={s} canEdit={can(PERMISSIONS.SETTINGS_EDIT)} /> },
            { value: 'payments', label: 'Payments', content: <PaymentSettingsPanel canEdit={can(PERMISSIONS.SETTINGS_PAYMENTS)} /> },
            // the CRM connection holds a secret, so it has its own permission
            ...(can(PERMISSIONS.SETTINGS_INTEGRATIONS) ? [{ value: 'crm', label: 'CRM', content: <CrmSettingsPanel canEdit /> }] : []),
            // email / SMS / WhatsApp accounts hold passwords and tokens: same permission as the CRM
            ...(can(PERMISSIONS.SETTINGS_INTEGRATIONS) ? [{ value: 'notifications', label: 'Notifications', content: <NotificationsPanel canEdit /> }] : []),
            // extra WhatsApp messages sent through the CRM: same permission
            ...(can(PERMISSIONS.SETTINGS_INTEGRATIONS) ? [{ value: 'automations', label: 'WhatsApp automations', content: <AutomationsPanel canEdit /> }] : []),
            // S3 keys are secrets too: same permission
            ...(can(PERMISSIONS.SETTINGS_INTEGRATIONS) ? [{ value: 'storage', label: 'Storage', content: <StoragePanel canEdit /> }] : []),
            { value: 'history', label: 'Change history', content: <HistoryTab /> },
          ]}
        />
      )}
    </>
  )
}
