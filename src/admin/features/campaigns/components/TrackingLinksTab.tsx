import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Copy, Download, Link2, MoreHorizontal, Pencil, Plus, QrCode, Trash2 } from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, FormField, IconButton, Input, LoadingBlock, Menu, Modal, Select, useToast, type Column,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, ROW_CARDS, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatPaise } from '@/admin/lib/utils/money'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { useDeleteTrackingLink, useLinkQr, useSaveTrackingLink, useTrackingLinks } from '../api'
import {
  LINK_FORM_FIELDS, LINK_KIND_DEFAULTS, formToLinkInput, linkFieldMap, linkFormSchema, linkToForm, suggestUtmValue, type LinkFormValues,
} from '../schema'
import type { LinkKind, TrackingLink } from '../types'

const KIND_OPTIONS: Array<{ value: LinkKind; label: string }> = [
  { value: 'influencer', label: 'Influencer' },
  { value: 'location', label: 'Location' },
  { value: 'poster', label: 'Offline poster' },
  { value: 'partner', label: 'Partner' },
  { value: 'other', label: 'Other' },
]
const kindLabel = (kind: LinkKind) => KIND_OPTIONS.find((k) => k.value === kind)?.label ?? kind

function useCopy() {
  const toast = useToast()
  return async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied')
    } catch {
      toast.info('Could not copy', url)
    }
  }
}

function LinkModal({ open, onOpenChange, link }: { open: boolean; onOpenChange: (o: boolean) => void; link?: TrackingLink }) {
  const toast = useToast()
  const save = useSaveTrackingLink()
  const [formError, setFormError] = useState('')
  const { register, handleSubmit, reset, setError, setValue, getValues, formState: { errors, isSubmitting, dirtyFields } } = useForm<LinkFormValues>({
    resolver: zodResolver(linkFormSchema),
    defaultValues: linkToForm(link),
  })
  useEffect(() => { if (open) { reset(linkToForm(link)); setFormError('') } }, [open, link, reset])

  const submit = handleSubmit(async (values) => {
    setFormError('')
    try {
      await save.mutateAsync({ id: link?.id, ...formToLinkInput(values) })
      toast.success(link ? 'Link updated' : 'Link created')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, LINK_FORM_FIELDS, linkFieldMap).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={link ? `Edit ${link.name}` : 'New link and QR code'}
      description="One link for each influencer, place, poster or partner, so their results stay apart."
      footer={<><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{link ? 'Save' : 'Create link'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={`space-y-5 ${SOFT_MODAL}`}>
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" required hint="e.g. Foodie Hyd, or KPHB mall standee" error={errors.name?.message}>
            {(f) => (
              <Input
                {...f}
                {...register('name', {
                  // a new link takes its content tag from the name until it is typed by hand
                  onChange: (e) => { if (!link && !dirtyFields.content) setValue('content', suggestUtmValue(e.target.value)) },
                })}
              />
            )}
          </FormField>
          <FormField label="Kind" error={errors.kind?.message}>
            {(f) => (
              <Select
                {...f}
                options={KIND_OPTIONS}
                {...register('kind', {
                  onChange: (e) => {
                    if (link) return
                    const defaults = LINK_KIND_DEFAULTS[e.target.value as LinkKind]
                    if (!dirtyFields.source) setValue('source', defaults.source)
                    if (!dirtyFields.medium) setValue('medium', defaults.medium)
                    if (!dirtyFields.content) setValue('content', suggestUtmValue(getValues('name')))
                  },
                })}
              />
            )}
          </FormField>
        </div>
        <FormField label="Page it opens" hint="A page of the website: / for the home page, or e.g. /offers or /lp/diwali-offer" error={errors.destination?.message}>
          {(f) => <Input {...f} className="font-mono" {...register('destination')} />}
        </FormField>
        <fieldset className="rounded-xl border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-700">Tags that tell its results apart</legend>
          <p className="mb-3 text-xs text-slate-500">
            {link ? 'Changing a tag splits the results: earlier enquiries and bookings keep the old tags and are no longer counted here.' : 'Lowercase, no spaces. No two links can have the same four tags.'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Source" required hint="e.g. instagram, offline" error={errors.source?.message}>{(f) => <Input {...f} {...register('source')} />}</FormField>
            <FormField label="Medium" required hint="e.g. influencer, qr, affiliate" error={errors.medium?.message}>{(f) => <Input {...f} {...register('medium')} />}</FormField>
            <FormField label="Campaign" required hint="e.g. birthday_dec_2026" error={errors.campaign?.message}>{(f) => <Input {...f} {...register('campaign')} />}</FormField>
            <FormField label="Content" required hint="The handle, place or partner" error={errors.content?.message}>{(f) => <Input {...f} {...register('content')} />}</FormField>
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}

function QrModal({ link, onClose }: { link: TrackingLink | null; onClose: () => void }) {
  const copy = useCopy()
  const query = useLinkQr(link?.id ?? '')
  const qr = query.data
  const file = `qr-${link?.utm.content ?? 'link'}`
  const download = 'inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'

  return (
    <Modal open={Boolean(link)} onOpenChange={(o) => !o && onClose()} title={link ? `QR code: ${link.name}` : 'QR code'} description="Scan the printed code with a phone before handing it out.">
      {query.isLoading && <LoadingBlock />}
      {query.error && <ErrorState error={query.error} retry={() => query.refetch()} title="Could not make the QR code" />}
      {qr && (
        <div className="space-y-4 text-center">
          <img src={qr.png} alt={`QR code for ${qr.url}`} className="mx-auto h-64 w-64" />
          <p className="break-all font-mono text-xs text-slate-600">{qr.url}</p>
          {/\/\/(localhost|127\.0\.0\.1)/.test(qr.url) && (
            <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">This code points to a test address. Set WEBSITE_URL on the server before printing it.</p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" className={PILL_SECONDARY} leftIcon={<Copy className="h-4 w-4" />} onClick={() => copy(qr.url)}>Copy link</Button>
            <a className={download} href={qr.png} download={`${file}.png`}><Download className="h-4 w-4" /> PNG</a>
            <a className={download} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.svg)}`} download={`${file}.svg`}><Download className="h-4 w-4" /> SVG for print</a>
          </div>
        </div>
      )}
    </Modal>
  )
}

/** Links and QR codes per influencer, place, poster or partner, with what each brought in. */
export function TrackingLinksTab() {
  const toast = useToast()
  const copy = useCopy()
  const { can } = useAuth()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const query = useTrackingLinks(from, to)
  const remove = useDeleteTrackingLink()
  const [editing, setEditing] = useState<TrackingLink | 'new' | null>(null)
  const [deleting, setDeleting] = useState<TrackingLink | null>(null)
  const [showingQr, setShowingQr] = useState<TrackingLink | null>(null)

  const columns: Column<TrackingLink>[] = [
    {
      key: 'name',
      header: 'Link',
      cell: (l) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2"><span className="font-medium text-slate-900">{l.name}</span><Badge tone="neutral">{kindLabel(l.kind)}</Badge></div>
          <p className="truncate font-mono text-xs text-slate-500">/q/{l.code} → {l.destination}</p>
          <p className="truncate text-xs text-slate-400">{l.utm.source} · {l.utm.medium} · {l.utm.campaign} · {l.utm.content}</p>
        </div>
      ),
    },
    { key: 'scans', header: 'Scans', align: 'right', cell: (l) => l.results.scans },
    { key: 'sessions', header: 'Sessions', align: 'right', hideOnMobile: true, cell: (l) => l.results.sessions },
    { key: 'enquiries', header: 'Enquiries', align: 'right', cell: (l) => l.results.enquiries },
    { key: 'bookings', header: 'Bookings', align: 'right', cell: (l) => <span className="font-medium">{l.results.bookings}{l.results.bookings > 0 && <span className="block whitespace-nowrap text-xs font-normal text-slate-500">{onlineOffline(l.results.onlineBookings, l.results.bookings)}</span>}</span> },
    { key: 'revenue', header: 'Booking value', align: 'right', hideOnMobile: true, cell: (l) => formatPaise(l.results.revenuePaise) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (l) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton label={`Copy the link of ${l.name}`} onClick={() => copy(l.url)}><Copy className="h-4 w-4" /></IconButton>
          <IconButton label={`QR code of ${l.name}`} onClick={() => setShowingQr(l)}><QrCode className="h-4 w-4" /></IconButton>
          <Can permission={[PERMISSIONS.CAMPAIGNS_EDIT, PERMISSIONS.CAMPAIGNS_DELETE]}>
            <Menu
              trigger={<IconButton label={`Actions for ${l.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>}
              items={[
                ...(can(PERMISSIONS.CAMPAIGNS_EDIT) ? [{ label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(l) }] : []),
                ...(can(PERMISSIONS.CAMPAIGNS_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setDeleting(l) }] : []),
              ]}
            />
          </Can>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="From" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="w-36" />
          <span className="text-sm text-slate-400">to</span>
          <Input type="date" aria-label="To" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="w-36" />
        </div>
        <Can permission={PERMISSIONS.CAMPAIGNS_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>New link</Button></Can>
      </div>
      <p className="mb-4 max-w-3xl text-sm text-slate-600">
        A scan is one opening of the link or its QR code, including your own tests. Sessions, enquiries and bookings are those whose latest source is the link's tags; visitors who declined cookies are not counted in sessions.
      </p>
      <Card className="border-0 bg-transparent shadow-none">
        <div className={ROW_CARDS}>
        <DataTable
          columns={columns}
          rows={query.data}
          rowKey={(l) => l.id}
          loading={query.isLoading}
          error={query.error}
          onRetry={() => query.refetch()}
          empty={<EmptyState icon={<Link2 className="h-5 w-5" />} title="No links yet" description="Make a link and QR code for each influencer, poster or partner." />}
        />
        </div>
      </Card>

      <LinkModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} link={editing && editing !== 'new' ? editing : undefined} />
      <QrModal link={showingQr} onClose={() => setShowingQr(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'link'}?`}
        description="Printed codes and shared links will then open the home page without tags, and scans stop being counted. Past enquiries and bookings keep their tags."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { toast.success('Link deleted'); setDeleting(null) },
          onError: (err) => toast.error(errorMessage(err)),
        })}
      />
    </>
  )
}
