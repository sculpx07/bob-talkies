import { useState } from 'react'
import { ExternalLink, Image as ImageIcon, PartyPopper, Plus } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, ConfirmDialog, EmptyState, Tabs, useToast } from '@/admin/components/ui'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { PERMISSIONS } from '@/admin/types/permissions'
import { celebrationApi, reelApi } from '../api'
import { CelebrationFormModal } from '../components/CelebrationFormModal'
import { OrderedList } from '../components/OrderedList'
import { ReelFormModal } from '../components/ReelFormModal'
import type { Celebration, InstagramReel } from '../types'

type Editing<T> = T | 'new' | null

/** Website content: the Celebrations menu (with each celebration's page) and the Instagram reels strip. */
export default function ContentPage() {
  const [f, setFilters] = useUrlFilters({ tab: 'celebrations' })
  const celebrations = celebrationApi.useList()
  const reels = reelApi.useList()

  return (
    <>
      <PageHeader title="Website content" description="The Celebrations menu and pages, and the Instagram reels on the home page." />
      <Tabs
        value={f.tab}
        onValueChange={(tab) => setFilters({ tab })}
        items={[
          { value: 'celebrations', label: 'Celebrations', count: celebrations.data?.length, content: <CelebrationsTab query={celebrations} /> },
          { value: 'reels', label: 'Instagram reels', count: reels.data?.length, content: <ReelsTab query={reels} /> },
        ]}
      />
    </>
  )
}

/** Turns a mutation's result into a toast. */
function useNotify() {
  const toast = useToast()
  return (ok: string) => ({ onSuccess: () => toast.success(ok), onError: (err: unknown) => toast.error(errorMessage(err)) })
}

// ---------------------------------------------------------------- celebrations

function CelebrationsTab({ query }: { query: ReturnType<typeof celebrationApi.useList> }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = celebrationApi.useSetActive()
  const reorder = celebrationApi.useReorder()
  const remove = celebrationApi.useDelete()
  const [editing, setEditing] = useState<Editing<Celebration>>(null)
  const [deleting, setDeleting] = useState<Celebration | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <p className="text-sm text-slate-600">Shown in this order in the header menu, on the Celebrations page and as booking occasions.</p>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add celebration</Button>}
      </div>
      <OrderedList
        items={query.data}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        canEdit={canEdit}
        canDelete={can(PERMISSIONS.CONTENT_DELETE)}
        busy={reorder.isPending}
        onEdit={setEditing}
        onDelete={setDeleting}
        onToggle={(c) => setActive.mutate({ id: c.id, isActive: !c.isActive }, notify(c.isActive ? `${c.label} hidden from the website` : `${c.label} is on the website`))}
        onMove={(items) => reorder.mutate(items, notify('Order saved'))}
        empty={<EmptyState icon={<PartyPopper className="h-5 w-5" />} title="No celebrations yet" description="The website menu is empty until you add some, or run npm run seed:content in bob-admin." />}
        renderItem={(c) => (
          <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-lg">{c.emoji || '🎉'}</span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{c.label}</span>
              <span className="block truncate text-xs text-slate-500">/celebrations/{c.slug}{c.showInMenu ? '' : ' · not in menu'}</span>
            </span>
          </>
        )}
      />

      <CelebrationFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} celebration={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.label ?? 'this celebration'}?`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Celebration deleted'), onSettled: () => setDeleting(null) })}
      >
        <p className="text-sm text-slate-600">Its page and menu item go away. Past bookings keep their occasion. To keep it for later, hide it instead.</p>
      </ConfirmDialog>
    </Card>
  )
}

// ---------------------------------------------------------------- Instagram reels

function ReelsTab({ query }: { query: ReturnType<typeof reelApi.useList> }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = reelApi.useSetActive()
  const reorder = reelApi.useReorder()
  const remove = reelApi.useDelete()
  const [editing, setEditing] = useState<Editing<InstagramReel>>(null)
  const [deleting, setDeleting] = useState<InstagramReel | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <p className="text-sm text-slate-600">Cards in the home page's “Watch Our Reels” strip, in this order. With none shown, the strip is hidden.</p>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add reel</Button>}
      </div>
      <OrderedList
        items={query.data}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        canEdit={canEdit}
        canDelete={can(PERMISSIONS.CONTENT_DELETE)}
        busy={reorder.isPending}
        onEdit={setEditing}
        onDelete={setDeleting}
        onToggle={(r) => setActive.mutate({ id: r.id, isActive: !r.isActive }, notify(r.isActive ? 'Reel hidden' : 'Reel shown'))}
        onMove={(items) => reorder.mutate(items, notify('Order saved'))}
        empty={<EmptyState icon={<ImageIcon className="h-5 w-5" />} title="No reels yet" description="Add a cover picture and the reel's Instagram link, or run npm run seed:content in bob-admin." />}
        renderItem={(r) => (
          <>
            <img src={r.image} alt="" className="h-14 w-11 shrink-0 rounded-md border border-slate-200 object-cover" />
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{r.title}</span>
              <span className="flex items-center gap-1 truncate text-xs text-slate-500">
                <ExternalLink className="h-3 w-3 shrink-0" />{r.url || 'Reels page of @bob_talkies'}
              </span>
            </span>
          </>
        )}
      />

      <ReelFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} reel={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this reel?"
        description={deleting?.title}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Reel deleted'), onSettled: () => setDeleting(null) })}
      />
    </Card>
  )
}
