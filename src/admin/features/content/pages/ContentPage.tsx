import { useState, type ReactNode } from 'react'
import { Camera, Clapperboard, ExternalLink, Film, FolderOpen, Gift, Image as ImageIcon, Images, LayoutGrid, PartyPopper, Plus } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, ConfirmDialog, EmptyState, SegmentedControl, Select, Tabs, useToast } from '@/admin/components/ui'
import { PILL_BUTTON } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { PERMISSIONS } from '@/admin/types/permissions'
import { iconFor } from '@/lib/experienceIcons'
import { celebrationApi, experienceCategoryApi, galleryApi, galleryTabApi, momentPhotoApi, reelApi, surpriseIdeaApi } from '../api'
import { CelebrationFormModal } from '../components/CelebrationFormModal'
import { ExperienceCategoryFormModal } from '../components/ExperienceCategoryFormModal'
import { GalleryPhotoFormModal } from '../components/GalleryPhotoFormModal'
import { GalleryTabFormModal } from '../components/GalleryTabFormModal'
import { HomeTextForm } from '../components/HomeTextForm'
import { LandingTextForm } from '../components/LandingTextForm'
import { SeoTab } from '../components/SeoTab'
import { MomentPhotoFormModal } from '../components/MomentPhotoFormModal'
import { OrderedList } from '../components/OrderedList'
import { ReelFormModal } from '../components/ReelFormModal'
import { SurpriseIdeaFormModal } from '../components/SurpriseIdeaFormModal'
import {
  type Celebration, type ExperienceCategory, type GalleryPhoto, type GalleryTab, type InstagramReel, type MomentPhoto, type OccasionKind, type SurpriseIdea,
} from '../types'

type Editing<T> = T | 'new' | null

/** Website content: the Celebrations menu (with each celebration's page), the Instagram reels strip and the Gallery page (tabs and photos). */
export default function ContentPage() {
  const [f, setFilters] = useUrlFilters({ tab: 'celebrations', view: '' })
  const celebrations = celebrationApi.useList()
  const reels = reelApi.useList()
  const gallery = galleryApi.useList()
  const galleryTabs = galleryTabApi.useList()
  const categories = experienceCategoryApi.useList()
  const ideas = surpriseIdeaApi.useList()
  const moments = momentPhotoApi.useList()
  const { can } = useAuth()
  const countOf = (kind: OccasionKind) => celebrations.data?.filter((c) => (c.kind ?? 'celebration') === kind).length
  const countText = (n?: number) => (n === undefined ? '' : ` (${n})`)

  // links from before the merge (?tab=experience-tabs / gallery-tabs) open the same list in its new place
  const legacy = { 'experience-tabs': ['entertainment', 'home-tabs'], 'gallery-tabs': ['gallery', 'tabs'] } as Record<string, [string, string]>
  const [tab, view] = legacy[f.tab] ?? [f.tab, f.view]
  const open = (nextView: string) => setFilters({ tab, view: nextView })

  return (
    <>
      <PageHeader title="Website content" description="The Celebrations and Entertainment menus and pages, the home page's sections, the Instagram reels, the Gallery page, and how every page appears in Google (SEO)." />
      <Tabs
        className="[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&_[role=tab]]:mb-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)] [&>[role=tabpanel]]:pt-6 [&>[role=tablist]]:overflow-x-auto [&>[role=tablist]]:[scrollbar-width:none] [&>[role=tablist]::-webkit-scrollbar]:hidden"
        value={tab}
        onValueChange={(next) => setFilters({ tab: next, view: '' })}
        items={[
          { value: 'celebrations', label: 'Celebrations', count: countOf('celebration'), content: <CelebrationsTab query={celebrations} kind="celebration" /> },
          {
            value: 'entertainment',
            label: 'Entertainment',
            count: countOf('entertainment'),
            content: (
              <SubViews
                label="Entertainment"
                value={view === 'home-tabs' ? 'home-tabs' : 'items'}
                onChange={open}
                options={[
                  { value: 'items', label: `Items${countText(countOf('entertainment'))}`, content: <CelebrationsTab query={celebrations} kind="entertainment" /> },
                  { value: 'home-tabs', label: `Home page tabs${countText(categories.data?.length)}`, content: <ExperienceTabsTab query={categories} celebrations={celebrations.data} /> },
                ]}
              />
            ),
          },
          { value: 'surprises', label: 'Surprise ideas', count: ideas.data?.length, content: <SurpriseIdeasTab query={ideas} /> },
          { value: 'moments', label: 'Recent celebrations', count: moments.data?.length, content: <MomentPhotosTab query={moments} /> },
          { value: 'home-text', label: 'Home section text', content: <HomeTextForm readOnly={!can(PERMISSIONS.CONTENT_EDIT)} /> },
          { value: 'landing', label: 'Landing page', content: <LandingTextForm readOnly={!can(PERMISSIONS.CONTENT_EDIT)} /> },
          { value: 'seo', label: 'SEO', content: <SeoTab /> },
          { value: 'reels', label: 'Instagram reels', count: reels.data?.length, content: <ReelsTab query={reels} /> },
          {
            value: 'gallery',
            label: 'Gallery',
            count: gallery.data?.length,
            content: (
              <SubViews
                label="Gallery"
                value={view === 'tabs' ? 'tabs' : 'photos'}
                onChange={open}
                options={[
                  { value: 'photos', label: `Photos${countText(gallery.data?.length)}`, content: <GalleryPhotosTab query={gallery} tabs={galleryTabs.data} /> },
                  { value: 'tabs', label: `Tabs${countText(galleryTabs.data?.length)}`, content: <GalleryTabsTab query={galleryTabs} photos={gallery.data} /> },
                ]}
              />
            ),
          },
        ]}
      />
    </>
  )
}

/** Two lists that belong together under one tab (e.g. Entertainment items and the home page tabs they fill), switched at the top. */
function SubViews({ label, value, onChange, options }: {
  label: string
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string; label: string; content: ReactNode }>
}) {
  const current = options.find((o) => o.value === value) ?? options[0]
  return (
    <div className="space-y-4">
      <SegmentedControl label={label} value={current.value} onChange={onChange} options={options.map(({ value: v, label: l }) => ({ value: v, label: l }))} />
      {current.content}
    </div>
  )
}

/** Turns a mutation's result into a toast. */
function useNotify() {
  const toast = useToast()
  return (ok: string) => ({ onSuccess: () => toast.success(ok), onError: (err: unknown) => toast.error(errorMessage(err)) })
}

// ---------------------------------------------------------------- celebrations

/** The celebrations or the entertainment items: one list on the server, shown apart. */
function CelebrationsTab({ query, kind }: { query: ReturnType<typeof celebrationApi.useList>; kind: OccasionKind }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = celebrationApi.useSetActive()
  const reorder = celebrationApi.useReorder()
  const remove = celebrationApi.useDelete()
  const [editing, setEditing] = useState<Editing<Celebration>>(null)
  const [deleting, setDeleting] = useState<Celebration | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)
  const fun = kind === 'entertainment'
  const ofKind = (c: Celebration) => (c.kind ?? 'celebration') === kind
  const all = query.data
  const shown = all?.filter(ofKind)
  const section = fun ? 'entertainment' : 'celebrations'

  /** Moving within this tab keeps the other tab's items where they are. */
  const move = (items: Celebration[]) => {
    if (!all) return
    const queue = [...items]
    reorder.mutate(all.map((c) => (ofKind(c) ? queue.shift()! : c)), notify('Order saved'))
  }

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-slate-600">
            {fun
              ? 'Shown in this order in the header’s Entertainment menu, on the Entertainment page and as booking occasions.'
              : 'Shown in this order in the header’s Celebrations menu, on the Celebrations page and as booking occasions.'}
          </p>
          <p className="text-xs text-slate-500">To move an item to the other menu, open it and change its Type.</p>
        </div>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>{fun ? 'Add entertainment' : 'Add celebration'}</Button>}
      </div>
      <OrderedList
        items={shown}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        canEdit={canEdit}
        canDelete={can(PERMISSIONS.CONTENT_DELETE)}
        busy={reorder.isPending}
        onEdit={setEditing}
        onDelete={setDeleting}
        onToggle={(c) => setActive.mutate({ id: c.id, isActive: !c.isActive }, notify(c.isActive ? `${c.label} hidden from the website` : `${c.label} is on the website`))}
        onMove={move}
        empty={fun
          ? <EmptyState icon={<Clapperboard className="h-5 w-5" />} title="No entertainment yet" description="Add one, or open a celebration and change its Type to Entertainment. npm run setup:entertainment in bob-admin files the usual ones." />
          : <EmptyState icon={<PartyPopper className="h-5 w-5" />} title="No celebrations yet" description="The website menu is empty until you add some, or run npm run seed:content in bob-admin." />}
        renderItem={(c) => (
          <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-lg">{c.emoji || (fun ? '🎬' : '🎉')}</span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{c.label}</span>
              <span className="block truncate text-xs text-slate-500">
                /{section}/{c.slug}{c.showInMenu ? '' : ' · not in menu'}{c.experienceCategory ? ` · home card in ${c.experienceCategory.label}` : ''}
              </span>
            </span>
          </>
        )}
      />

      <CelebrationFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} celebration={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} kind={kind} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.label ?? 'this item'}?`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify(fun ? 'Deleted' : 'Celebration deleted'), onSettled: () => setDeleting(null) })}
      >
        <p className="text-sm text-slate-600">Its page and menu item go away. Past bookings keep their occasion. To keep it for later, hide it instead.</p>
      </ConfirmDialog>
    </Card>
  )
}

// ---------------------------------------------------------------- home page: "Real Moments" photos

function MomentPhotosTab({ query }: { query: ReturnType<typeof momentPhotoApi.useList> }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = momentPhotoApi.useSetActive()
  const reorder = momentPhotoApi.useReorder()
  const remove = momentPhotoApi.useDelete()
  const [editing, setEditing] = useState<Editing<MomentPhoto>>(null)
  const [deleting, setDeleting] = useState<MomentPhoto | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-slate-600">Photos in the home page's “Real Moments, Real Memories” strip, in this order. With none shown, the strip is hidden.</p>
          <p className="text-xs text-slate-500">Its headings are under Home section text.</p>
        </div>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add photo</Button>}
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
        onToggle={(p) => setActive.mutate({ id: p.id, isActive: !p.isActive }, notify(p.isActive ? 'Photo hidden' : 'Photo shown'))}
        onMove={(items) => reorder.mutate(items, notify('Order saved'))}
        empty={<EmptyState icon={<Camera className="h-5 w-5" />} title="No photos yet" description="Add photos from your celebrations, or run npm run setup:home-moments in bob-admin." />}
        renderItem={(p) => (
          <>
            <img src={p.image} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-md border border-slate-200 object-cover" />
            <span className="min-w-0 truncate font-medium text-slate-900">{p.caption}</span>
          </>
        )}
      />

      <MomentPhotoFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} photo={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this photo?"
        description={deleting?.caption}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Photo deleted'), onSettled: () => setDeleting(null) })}
      />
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
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <p className="text-sm text-slate-600">Cards in the home page's “Watch Our Reels” strip, in this order. With none shown, the strip is hidden.</p>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add reel</Button>}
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

// ---------------------------------------------------------------- gallery photos

function GalleryPhotosTab({ query, tabs }: { query: ReturnType<typeof galleryApi.useList>; tabs?: GalleryTab[] }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = galleryApi.useSetActive()
  const reorder = galleryApi.useReorder()
  const remove = galleryApi.useDelete()
  const [tab, setTab] = useState('') // tab id; '' = all
  const [editing, setEditing] = useState<Editing<GalleryPhoto>>(null)
  const [deleting, setDeleting] = useState<GalleryPhoto | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)

  const all = query.data
  const shown = tab && all ? all.filter((p) => p.tab === tab) : all
  const countOf = (id: string) => all?.filter((p) => p.tab === id && p.isActive).length ?? 0
  const tabName = (id: string) => tabs?.find((t) => t.id === id)?.label ?? 'No tab'

  /** Moving within one tab keeps every other photo where it is. */
  const move = (items: GalleryPhoto[]) => {
    if (!all) return
    if (!tab) return reorder.mutate(items, notify('Order saved'))
    const queue = [...items]
    reorder.mutate(all.map((p) => (p.tab === tab ? queue.shift()! : p)), notify('Order saved'))
  }

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-slate-600">Photos on the website's Gallery page, in this order within each tab. The first 9 of a tab make its mosaic; more are shown below it.</p>
          <p className="text-xs text-slate-500">Replace the stock photos with real ones: add your photos, then hide or delete the stock ones.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Tab"
            className="w-48"
            value={tab}
            onChange={(e) => setTab(e.target.value)}
            options={[{ value: '', label: 'All tabs' }, ...(tabs ?? []).map((t) => ({ value: t.id, label: `${t.label} (${countOf(t.id)} shown${t.isActive ? '' : ', tab hidden'})` }))]}
          />
          {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add photo</Button>}
        </div>
      </div>
      <OrderedList
        items={shown}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        canEdit={canEdit}
        canDelete={can(PERMISSIONS.CONTENT_DELETE)}
        busy={reorder.isPending}
        onEdit={setEditing}
        onDelete={setDeleting}
        onToggle={(p) => setActive.mutate({ id: p.id, isActive: !p.isActive }, notify(p.isActive ? 'Photo hidden' : 'Photo shown'))}
        onMove={move}
        empty={<EmptyState icon={<Images className="h-5 w-5" />} title={tab ? `No photos in ${tabName(tab)} yet` : 'No photos yet'} description="Add photos from your celebrations, or run npm run seed:content in bob-admin." />}
        renderItem={(p) => (
          <>
            <img src={p.image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-md border border-slate-200 object-cover" />
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{p.alt}</span>
              <span className="block truncate text-xs text-slate-500">{tabName(p.tab)}{/pexels\.com|unsplash\.com/i.test(p.image) ? ' · stock photo' : ''}</span>
            </span>
          </>
        )}
      />

      <GalleryPhotoFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} photo={editing && editing !== 'new' ? editing : undefined} tab={tab || undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this photo?"
        description={deleting?.alt}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Photo deleted'), onSettled: () => setDeleting(null) })}
      />
    </Card>
  )
}

// ---------------------------------------------------------------- gallery tabs

function GalleryTabsTab({ query, photos }: { query: ReturnType<typeof galleryTabApi.useList>; photos?: GalleryPhoto[] }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = galleryTabApi.useSetActive()
  const reorder = galleryTabApi.useReorder()
  const remove = galleryTabApi.useDelete()
  const [editing, setEditing] = useState<Editing<GalleryTab>>(null)
  const [deleting, setDeleting] = useState<GalleryTab | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)
  const photosIn = (id: string) => photos?.filter((p) => p.tab === id) ?? []

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-slate-600">Tabs of the website's Gallery page, in this order. A tab with no shown photo is left out.</p>
          <p className="text-xs text-slate-500">Renaming a tab keeps its photos. To put a photo in a tab, open it under Photos.</p>
        </div>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add tab</Button>}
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
        onToggle={(t) => setActive.mutate({ id: t.id, isActive: !t.isActive }, notify(t.isActive ? `${t.label} hidden from the website` : `${t.label} is on the website`))}
        onMove={(items) => reorder.mutate(items, notify('Order saved'))}
        empty={<EmptyState icon={<FolderOpen className="h-5 w-5" />} title="No tabs yet" description="Add a tab, or run npm run setup:gallery-tabs in bob-admin to create the usual ones." />}
        renderItem={(t) => {
          const all = photosIn(t.id)
          const shown = all.filter((p) => p.isActive).length
          return (
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{t.label}</span>
              <span className="block truncate text-xs text-slate-500">
                {all.length ? `${all.length} photo${all.length > 1 ? 's' : ''}, ${shown} shown` : 'No photos yet: not shown on the website'}
              </span>
            </span>
          )
        }}
      />

      <GalleryTabFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} tab={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete the ${deleting?.label ?? ''} tab?`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Tab deleted'), onSettled: () => setDeleting(null) })}
      >
        <p className="text-sm text-slate-600">
          {deleting && photosIn(deleting.id).length
            ? 'It still has photos, so it cannot be deleted: move them to another tab or delete them first. To take it off the website and keep its photos, hide it instead.'
            : 'It has no photos. To keep it for later, hide it instead.'}
        </p>
      </ConfirmDialog>
    </Card>
  )
}

// ---------------------------------------------------------------- home page: experience tabs

function ExperienceTabsTab({ query, celebrations }: { query: ReturnType<typeof experienceCategoryApi.useList>; celebrations?: Celebration[] }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = experienceCategoryApi.useSetActive()
  const reorder = experienceCategoryApi.useReorder()
  const remove = experienceCategoryApi.useDelete()
  const [editing, setEditing] = useState<Editing<ExperienceCategory>>(null)
  const [deleting, setDeleting] = useState<ExperienceCategory | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)
  // cards are Entertainment items only (the website shows no others)
  const cardsIn = (id: string) => celebrations?.filter((c) => c.kind === 'entertainment' && c.experienceCategory?.id === id) ?? []

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-slate-600">Tabs of the home page's “Every Experience” section, in this order. A tab with no shown item is left out.</p>
          <p className="text-xs text-slate-500">Cards are Entertainment items only: to put one in a tab, open it under Items and pick the tab under “Home page card”.</p>
        </div>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add tab</Button>}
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
        empty={<EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="No tabs yet" description="The website shows its built-in tabs until you add some, or run npm run setup:home-sections in bob-admin." />}
        renderItem={(c) => {
          const Icon = iconFor(c.icon)
          const cards = cardsIn(c.id)
          return (
            <>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white" style={{ background: c.color }}><Icon className="h-4 w-4" /></span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-slate-900">{c.label}</span>
                <span className="block truncate text-xs text-slate-500">
                  {cards.length ? `${cards.length} card${cards.length > 1 ? 's' : ''}: ${cards.map((x) => x.label).join(', ')}` : 'No cards yet: not shown on the website'}
                </span>
              </span>
            </>
          )
        }}
      />

      <ExperienceCategoryFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} category={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete the ${deleting?.label ?? ''} tab?`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Tab deleted'), onSettled: () => setDeleting(null) })}
      >
        <p className="text-sm text-slate-600">Its celebrations stay as they are, but lose their home page card until you pick another tab for them. To keep it for later, hide it instead.</p>
      </ConfirmDialog>
    </Card>
  )
}

// ---------------------------------------------------------------- home page + /personalise: surprise ideas

function SurpriseIdeasTab({ query }: { query: ReturnType<typeof surpriseIdeaApi.useList> }) {
  const { can } = useAuth()
  const notify = useNotify()
  const setActive = surpriseIdeaApi.useSetActive()
  const reorder = surpriseIdeaApi.useReorder()
  const remove = surpriseIdeaApi.useDelete()
  const [editing, setEditing] = useState<Editing<SurpriseIdea>>(null)
  const [deleting, setDeleting] = useState<SurpriseIdea | null>(null)
  const canEdit = can(PERMISSIONS.CONTENT_EDIT)
  const where = (s: SurpriseIdea) => [s.showOnHome && 'home page', s.showOnPage && '/personalise'].filter(Boolean).join(' + ')

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <p className="text-sm text-slate-600">The home page's “Personalise Your Surprise” carousel and the /personalise page, in this order.</p>
        {can(PERMISSIONS.CONTENT_CREATE) && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add idea</Button>}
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
        onToggle={(s) => setActive.mutate({ id: s.id, isActive: !s.isActive }, notify(s.isActive ? `${s.title} hidden` : `${s.title} shown`))}
        onMove={(items) => reorder.mutate(items, notify('Order saved'))}
        empty={<EmptyState icon={<Gift className="h-5 w-5" />} title="No surprise ideas yet" description="The website shows its built-in ideas until you add some, or run npm run setup:home-sections in bob-admin." />}
        renderItem={(s) => (
          <>
            <span className="relative shrink-0">
              <img src={s.image} alt="" className="h-14 w-11 rounded-md border border-slate-200 object-cover" />
              <span className="absolute left-1 top-1 h-4 w-1 rounded-full" style={{ background: s.color }} />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 truncate font-medium text-slate-900">{s.title}{s.video && <Film className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-label="has a video" />}</span>
              <span className="block truncate text-xs text-slate-500">{where(s) || 'not shown anywhere'} · /personalise#{s.slug}</span>
            </span>
          </>
        )}
      />

      <SurpriseIdeaFormModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} idea={editing && editing !== 'new' ? editing : undefined} readOnly={!canEdit && editing !== 'new'} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this surprise idea?"
        description={deleting?.title}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { ...notify('Surprise idea deleted'), onSettled: () => setDeleting(null) })}
      />
    </Card>
  )
}
