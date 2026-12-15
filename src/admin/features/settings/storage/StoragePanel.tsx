import { useEffect, useState } from 'react'
import { Check, CheckCircle2, Cloud, HardDrive, Lock, Send, ShieldCheck, XCircle } from 'lucide-react'
import { SplitCard } from '../payments/shared'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { cn } from '@/admin/lib/utils/cn'
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, FormField, Input, LoadingBlock, Switch, useToast } from '@/admin/components/ui'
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
    <div className="space-y-7">
      <SplitCard
        icon={<Cloud />}
        title="Storage"
        description="Where uploaded images and videos are kept. Changing it affects new uploads only: files uploaded before keep working where they are."
        badge={<Badge tone={s.driver === 's3' ? 'success' : 'neutral'}>{s.driver === 's3' ? 'Amazon S3' : 'This server'}{s.source === 'env' ? ' (from server settings)' : ''}</Badge>}
        className={CARD_FIELDS}
      >
        <>
          {!canEdit && <p className="flex items-center gap-2 text-sm text-slate-600"><Lock className="h-4 w-4" /> Your role can view these settings but not change them.</p>}
          {!s.canStoreSecrets && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the S3 secret key cannot be saved.</p>}

          <fieldset disabled={!canEdit} className="space-y-6">
            <div role="radiogroup" aria-label="Keep new uploads" className="grid gap-3 sm:grid-cols-2">
              {([
                { value: 'local', label: 'On this server', hint: 'Simple: files stay with the website.', icon: HardDrive },
                { value: 's3', label: 'In Amazon S3', hint: 'Scalable: a bucket, optionally behind a CDN.', icon: Cloud },
              ] as const).map((o) => {
                const on = form.driver === o.value
                return (
                  <label key={o.value} className={cn('relative flex cursor-pointer items-center gap-4 rounded-2xl p-4 transition', on ? 'bg-violet-50 ring-2 ring-violet-500 dark:bg-violet-500/15' : 'bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04]')}>
                    <input type="radio" name="driver" className="sr-only" checked={on} onChange={() => set('driver', o.value)} />
                    <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', on ? 'bg-violet-600 text-white' : 'bg-white text-violet-600 dark:bg-white/10')}><o.icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-800 dark:text-white">{o.label}</span>
                      <span className="block text-xs text-slate-500">{o.hint}</span>
                    </span>
                    <span className={cn('flex h-5 w-5 items-center justify-center rounded-full', on ? 'bg-violet-600 text-white' : 'ring-1 ring-zinc-300 dark:ring-white/20')}>{on && <Check className="h-3 w-3" strokeWidth={3.5} />}</span>
                  </label>
                )
              })}
            </div>

            {s3 && (
              <>
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Bucket &amp; access</h3>
                  <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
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
                      {(f) => <Input {...f} type="password" value={form.secretAccessKey} onChange={(e) => set('secretAccessKey', e.target.value)} placeholder={s.s3.hasSecret ? '••••••••' : ''} autoComplete="new-password" leading={<Lock className="h-4 w-4" />} />}
                    </FormField>
                  </div>
                </section>

                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Where files are served from</h3>
                  <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                    <FormField label="Public URL" hint="Optional: CloudFront / CDN address, e.g. https://media.bobtalkies.com. Empty = the bucket's own address.">
                      {(f) => <Input {...f} type="url" value={form.publicUrl} onChange={(e) => set('publicUrl', e.target.value)} placeholder="https://…" />}
                    </FormField>
                    <FormField label="Folder in the bucket" hint="Optional, e.g. bob-talkies">
                      {(f) => <Input {...f} value={form.keyPrefix} onChange={(e) => set('keyPrefix', e.target.value)} />}
                    </FormField>
                  </div>
                </section>

                <details className="group rounded-2xl bg-zinc-50 p-5 dark:bg-white/[0.04] [&_.field]:!bg-white dark:[&_.field]:!bg-[#181e34]">
                  <summary className="cursor-pointer list-none text-sm font-medium text-slate-700 dark:text-slate-200">S3-compatible service (Cloudflare R2, DigitalOcean Spaces …)</summary>
                  <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                    <FormField label="Endpoint" hint="Only for a service other than Amazon S3">
                      {(f) => <Input {...f} type="url" value={form.endpoint} onChange={(e) => set('endpoint', e.target.value)} placeholder="https://…" />}
                    </FormField>
                    <div className="flex items-end pb-2">
                      <Switch id="s3PathStyle" checked={form.forcePathStyle} onChange={(v) => set('forcePathStyle', v)} label="Path-style addresses" description="If the service needs bucket names in the path" />
                    </div>
                  </div>
                </details>

                <p className="flex gap-3 rounded-2xl bg-violet-50/70 p-4 text-[13px] leading-relaxed text-slate-600 dark:bg-violet-500/10 dark:text-slate-300">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-500" />
                  <span>
                    The bucket must let visitors open its files: add a public-read bucket policy, or put CloudFront in front and enter its address above.
                    The access key needs permission to upload (s3:PutObject) and delete (s3:DeleteObject) in this bucket.
                  </span>
                </p>
              </>
            )}
          </fieldset>

          {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
              <Button variant="secondary" leftIcon={<Send className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={dirty || !s.s3.bucket || !s.s3.hasSecret}>
                Test connection
              </Button>
              {dirty && <span className="text-xs text-slate-500">Save first, then test.</span>}
            </div>
          )}
        </>
      </SplitCard>

      {(result || s.lastCheck) && (
        <Card>
          <CardHeader
            icon={<ShieldCheck />}
            title="Connection test"
            description={result ? 'Just now' : s.lastCheck ? `Last run ${formatDateTime(s.lastCheck.at)}` : undefined}
          />
          <CardBody>
            {result ? (
              <ul className="space-y-2 text-sm">
                {result.steps.map((st) => (
                  <li key={st.step} className={cn('flex items-start gap-3 rounded-2xl p-4', st.ok ? 'bg-emerald-50/70 dark:bg-emerald-500/10' : 'bg-red-50 dark:bg-red-500/10')}>
                    {st.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
                    <span className={st.ok ? 'text-slate-700' : 'text-red-700'}>{st.message}</span>
                  </li>
                ))}
              </ul>
            ) : s.lastCheck && (
              <p className={`flex items-center gap-2 text-sm ${s.lastCheck.ok ? 'text-emerald-700' : 'text-red-700'}`}>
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

