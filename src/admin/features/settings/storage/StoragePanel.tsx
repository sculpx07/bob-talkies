import { CRM_SKIN, PILL_BUTTON } from '@/admin/components/ui/pillStyles'
import { useEffect, useState } from 'react'
import { CheckCircle2, Lock, Send, XCircle } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, FormField, Input, LoadingBlock, SegmentedControl, Switch, useToast } from '@/admin/components/ui'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useStorageSettings, useTestStorage, useUpdateStorageSettings } from './api'
import type { StorageSettings, StorageSettingsPatch, StorageTestResult } from './types'

/** Regions offered as suggestions (any region can be typed). */
const REGIONS = ['ap-south-1', 'ap-south-2', 'ap-southeast-1', 'us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1']

type Form = Omit<StorageSettings['s3'], 'hasSecret' | 'secretLast4'> & { driver: StorageSettings['driver']; secretAccessKey: string }

const toForm = (s: StorageSettings): Form => ({
  driver: s.driver,
  bucket: s.s3.bucket,
  region: s.s3.region,
  accessKeyId: s.s3.accessKeyId,
  secretAccessKey: '',
  publicUrl: s.s3.publicUrl,
  keyPrefix: s.s3.keyPrefix,
  endpoint: s.s3.endpoint,
  forcePathStyle: s.s3.forcePathStyle,
})

const S3_FIELDS = ['bucket', 'region', 'accessKeyId', 'publicUrl', 'keyPrefix', 'endpoint', 'forcePathStyle'] as const

/** Only what changed (the secret only when typed). */
function patchOf(saved: StorageSettings, form: Form): StorageSettingsPatch {
  const base = toForm(saved)
  const s3: NonNullable<StorageSettingsPatch['s3']> = {}
  for (const key of S3_FIELDS) if (form[key] !== base[key]) Object.assign(s3, { [key]: form[key] })
  if (form.secretAccessKey.trim()) s3.secretAccessKey = form.secretAccessKey.trim()
  return {
    ...(form.driver !== base.driver && { driver: form.driver }),
    ...(Object.keys(s3).length > 0 && { s3 }),
  }
}

const FIELD_LABELS: Record<string, string> = {
  's3.bucket': 'Bucket', 's3.region': 'Region', 's3.accessKeyId': 'Access key ID', 's3.secretAccessKey': 'Secret access key',
  's3.publicUrl': 'Public URL', 's3.keyPrefix': 'Folder', 's3.endpoint': 'Endpoint', driver: 'Storage',
}

function StorageForm({ s, canEdit }: { s: StorageSettings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateStorageSettings()
  const test = useTestStorage()
  const [form, setForm] = useState<Form>(() => toForm(s))
  const [error, setError] = useState('')
  const [result, setResult] = useState<StorageTestResult | null>(null)
  useEffect(() => setForm(toForm(s)), [s])

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))
  const patch = patchOf(s, form)
  const dirty = Object.keys(patch).length > 0
  const s3 = form.driver === 's3'

  const save = () => {
    setError('')
    update.mutate(patch, {
      onSuccess: (saved) => {
        toast.success('Storage settings saved', saved.driver === 's3' ? 'New uploads now go to S3. Use "Test connection" to check the bucket.' : 'New uploads are kept on this server.')
      },
      onError: (err) => setError(err instanceof ApiError && Object.keys(err.fieldErrors).length
        ? Object.entries(err.fieldErrors).map(([k, v]) => `${FIELD_LABELS[k] ?? k}: ${v}`).join(' · ')
        : errorMessage(err)),
    })
  }

  const runTest = () => {
    setResult(null)
    test.mutate(undefined, {
      onSuccess: (r) => { setResult(r); r.ok ? toast.success('Storage works', r.message) : toast.error('Storage test failed', r.message) },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  return (
    <div className={`space-y-6 ${CRM_SKIN}`}>
      <Card>
        <CardHeader
          title="Storage"
          description="Where uploaded images and videos are kept. Changing it affects new uploads only: files uploaded before keep working where they are."
          actions={<Badge tone={s.driver === 's3' ? 'success' : 'neutral'}>{s.driver === 's3' ? 'Amazon S3' : 'This server'}{s.source === 'env' ? ' (from server settings)' : ''}</Badge>}
        />
        <CardBody className="space-y-5">
          {!canEdit && <p className="flex items-center gap-2 text-sm text-slate-600"><Lock className="h-4 w-4" /> Your role can view these settings but not change them.</p>}
          {!s.canStoreSecrets && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the S3 secret key cannot be saved.</p>}

          <fieldset disabled={!canEdit} className="space-y-6 [&_[role=radiogroup]]:!rounded-full [&_[role=radiogroup]]:!bg-slate-100/80 [&_[role=radiogroup]]:!p-1.5 [&_[role=radio]]:!px-6 [&_[role=radio]]:!py-2.5 [&_[role=radio][aria-checked=true]]:!text-violet-700 [&_[role=radio][aria-checked=true]]:!shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)]">
            <SegmentedControl
              label="Keep new uploads"
              value={form.driver}
              onChange={(v) => set('driver', v as Form['driver'])}
              options={[{ value: 'local', label: 'On this server' }, { value: 's3', label: 'In Amazon S3' }]}
            />

            {s3 && (
              <>
                <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                  <FormField label="Bucket" required hint="e.g. bob-talkies-media">
                    {(f) => <Input {...f} value={form.bucket} onChange={(e) => set('bucket', e.target.value)} autoComplete="off" />}
                  </FormField>
                  <FormField label="Region" required hint="Where the bucket is, e.g. ap-south-1 (Mumbai)">
                    {(f) => <Input {...f} list="s3-regions" value={form.region} onChange={(e) => set('region', e.target.value)} autoComplete="off" />}
                  </FormField>
                  <datalist id="s3-regions">{REGIONS.map((r) => <option key={r} value={r} />)}</datalist>
                  <FormField label="Access key ID" required>
                    {(f) => <Input {...f} value={form.accessKeyId} onChange={(e) => set('accessKeyId', e.target.value)} autoComplete="off" />}
                  </FormField>
                  <FormField label="Secret access key" required hint={s.s3.hasSecret ? `Saved${s.s3.secretLast4 ? `, ends in …${s.s3.secretLast4}` : ''}. Leave empty to keep it.` : 'Stored encrypted; never shown again'}>
                    {(f) => <Input {...f} type="password" value={form.secretAccessKey} onChange={(e) => set('secretAccessKey', e.target.value)} placeholder={s.s3.hasSecret ? '••••••••' : ''} autoComplete="new-password" />}
                  </FormField>
                  <FormField label="Public URL" hint="Optional: CloudFront / CDN address, e.g. https://media.bobtalkies.com. Empty = the bucket's own address.">
                    {(f) => <Input {...f} type="url" value={form.publicUrl} onChange={(e) => set('publicUrl', e.target.value)} placeholder="https://…" />}
                  </FormField>
                  <FormField label="Folder in the bucket" hint="Optional, e.g. bob-talkies">
                    {(f) => <Input {...f} value={form.keyPrefix} onChange={(e) => set('keyPrefix', e.target.value)} />}
                  </FormField>
                </div>

                <details className="rounded-2xl bg-slate-50/70 p-5">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">S3-compatible service (Cloudflare R2, DigitalOcean Spaces …)</summary>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <FormField label="Endpoint" hint="Only for a service other than Amazon S3">
                      {(f) => <Input {...f} type="url" value={form.endpoint} onChange={(e) => set('endpoint', e.target.value)} placeholder="https://…" />}
                    </FormField>
                    <div className="flex items-end pb-2">
                      <Switch id="s3PathStyle" checked={form.forcePathStyle} onChange={(v) => set('forcePathStyle', v)} label="Path-style addresses" description="If the service needs bucket names in the path" />
                    </div>
                  </div>
                </details>

                <p className="rounded-2xl bg-slate-50/70 px-5 py-4 text-xs leading-relaxed text-slate-500">
                  The bucket must let visitors open its files: add a public-read bucket policy, or put CloudFront in front and enter its address above.
                  The access key needs permission to upload (s3:PutObject) and delete (s3:DeleteObject) in this bucket.
                </p>
              </>
            )}
          </fieldset>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <Button className={PILL_BUTTON} onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
              <Button variant="secondary" leftIcon={<Send className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={dirty || !s.s3.bucket || !s.s3.hasSecret}>
                Test connection
              </Button>
              {dirty && <span className="text-xs text-slate-500">Save first, then test.</span>}
            </div>
          )}
        </CardBody>
      </Card>

      {(result || s.lastCheck) && (
        <Card>
          <CardHeader
            title="Connection test"
            description={result ? 'Just now' : s.lastCheck ? `Last run ${formatDateTime(s.lastCheck.at)}` : undefined}
          />
          <CardBody>
            {result ? (
              <ul className="space-y-3 text-sm">
                {result.steps.map((st) => (
                  <li key={st.step} className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${st.ok ? 'bg-emerald-50/70' : 'bg-red-50/70'}`}>
                    {st.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
                    <span className={st.ok ? 'text-slate-700' : 'text-red-700'}>{st.message}</span>
                  </li>
                ))}
              </ul>
            ) : s.lastCheck && (
              <p className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${s.lastCheck.ok ? 'bg-emerald-50/70 text-emerald-700' : 'bg-red-50/70 text-red-700'}`}>
                {s.lastCheck.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{s.lastCheck.message}
              </p>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}

/** Admin → Settings → Storage (shown with the "Integrations" permission: it holds a secret key). */
export function StoragePanel({ canEdit }: { canEdit: boolean }) {
  const query = useStorageSettings()
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  return <StorageForm s={query.data} canEdit={canEdit} />
}

