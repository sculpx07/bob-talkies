import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, FileText, Plus, Split } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, EmptyState, ErrorState, FILTER_LOOK, Pagination, SearchInput, Select, Skeleton, SortPills, Tabs } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useLandingPages } from '../api'
import { PhoneNumbersTab } from '../components/PhoneNumbersTab'
import type { LandingPage, LandingStatus } from '../types'

const STATUS_OPTIONS = [{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }]

function LandingPagesTab() {
  const navigate = useNavigate()
  const [filters, setFilters, resetFilters] = useUrlFilters({ page: 1, search: '', status: '', sort: '-updatedAt' })
  const query = useLandingPages({
    page: filters.page,
    limit: 25,
    sort: filters.sort,
    search: filters.search || undefined,
    status: (filters.status || undefined) as LandingStatus | undefined,
  })
  const hasFilters = Boolean(filters.search || filters.status)

  const renderPage = (p: LandingPage) => {
    const active = p.variants.filter((v) => v.isActive && v.weight > 0)
    const live = p.status === 'published'
    return (
      <div
        key={p.id}
        role="link"
        tabIndex={0}
        onClick={() => navigate(`/campaigns/pages/${p.id}`)}
        onKeyDown={(e) => e.key === 'Enter' && navigate(`/campaigns/pages/${p.id}`)}
        className="focus-ring group flex h-full cursor-pointer flex-col gap-5 rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none sm:flex-row sm:items-stretch"
      >
        {/* a little browser window showing the page's headline */}
        <div className="relative flex shrink-0 flex-col overflow-hidden rounded-[18px] bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-4 dark:from-violet-500/10 dark:via-transparent dark:to-fuchsia-500/10 sm:w-56">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-300" /><span className="h-2 w-2 rounded-full bg-amber-300" /><span className="h-2 w-2 rounded-full bg-emerald-300" />
            <span className="ml-2 truncate rounded-full bg-white/80 px-3 py-0.5 font-mono text-[10px] text-slate-400 dark:bg-white/10">/lp/{p.slug}</span>
          </div>
          <p className="mt-4 line-clamp-3 min-h-[3rem] text-base font-bold leading-snug text-slate-800 dark:text-slate-100">{p.variants[0]?.headline || p.name}</p>
          <span className="mt-auto inline-block h-6 w-24 rounded-full bg-violet-200/80 dark:bg-violet-400/30" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-2 pr-3 sm:pl-1">
          <div>
            <div className="flex items-start justify-between gap-3">
              <p className="truncate font-display text-lg font-semibold text-slate-900 dark:text-white">{p.name}</p>
              <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', live ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-zinc-100 text-slate-600 dark:bg-white/10 dark:text-slate-300')}>
                <span className={cn('h-1.5 w-1.5 rounded-full', live ? 'bg-emerald-500' : 'bg-slate-400')} />{live ? 'Published' : 'Draft'}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {active.length > 1
                ? <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200"><Split className="h-3 w-3" />A/B test · {active.map((v) => v.key).join(' / ')}</span>
                : <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">One version</span>}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>Updated {formatDateTime(p.updatedAt)}</span>
            {live && (
              <a href={`/lp/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="focus-ring inline-flex items-center gap-1 rounded-full bg-violet-50 px-3.5 py-1.5 font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/25">
                View <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={cn('flex flex-wrap items-center gap-3', FILTER_LOOK)}>
        <SearchInput value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Name, address or headline" />
        <div className="w-44"><Select aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        <div className="ml-auto">
          <Can permission={PERMISSIONS.OFFERS_CREATE}><Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/campaigns/pages/new')}>New landing page</Button></Can>
        </div>
      </div>
      <SortPills sorts={[{ field: 'updatedAt', label: 'Updated' }, { field: 'name', label: 'Name' }]} sort={filters.sort} onChange={(sort) => setFilters({ sort })} />

      <div className="mt-5">
        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
          <div className="grid gap-5 xl:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 !rounded-[24px]" />)}</div>
        ) : !query.data?.pages.length ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title={hasFilters ? 'No pages match' : 'No landing pages yet'}
            description={hasFilters ? undefined : 'Make a page for a campaign: your own headline, picture, offer and button, without a website release.'}
            action={hasFilters ? <Button variant="secondary" onClick={resetFilters}>Clear filters</Button> : undefined}
          />
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">{query.data.pages.map(renderPage)}</div>
        )}
      </div>
      <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
    </>
  )
}

/** Campaign tools: landing pages (with A/B versions) and the phone numbers shown per campaign. */
export default function CampaignsPage() {
  const [tab, setTab] = useState('pages')
  return (
    <>
      <PageHeader title="Campaigns" description="Landing pages for your ads, and a phone number per campaign." />
      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'pages', label: 'Landing pages', content: <LandingPagesTab /> },
          { value: 'numbers', label: 'Phone numbers', content: <PhoneNumbersTab /> },
        ]}
      />
    </>
  )
}
