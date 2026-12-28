import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, FileText, Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, DataTable, EmptyState, Pagination, SearchInput, Select, Tabs, type Column } from '@/admin/components/ui'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT, ROW_CARDS } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useLandingPages } from '../api'
import { PhoneNumbersTab } from '../components/PhoneNumbersTab'
import { CalendarTab } from '../components/CalendarTab'
import { TrackingLinksTab } from '../components/TrackingLinksTab'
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

  const columns: Column<LandingPage>[] = [
    {
      key: 'name',
      header: 'Page',
      sortable: true,
      cell: (p) => (
        <div className="min-w-0">
          <Link to={`/campaigns/pages/${p.id}`} className="font-medium text-slate-900 hover:text-violet-700" onClick={(e) => e.stopPropagation()}>{p.name}</Link>
          <p className="truncate font-mono text-xs text-slate-500">/lp/{p.slug}</p>
        </div>
      ),
    },
    { key: 'headline', header: 'Headline', hideOnMobile: true, cell: (p) => <span className="line-clamp-1 text-slate-700">{p.variants[0]?.headline}</span> },
    {
      key: 'versions',
      header: 'Versions',
      cell: (p) => {
        const active = p.variants.filter((v) => v.isActive && v.weight > 0)
        return active.length > 1 ? <Badge tone="brand">A/B test · {active.map((v) => v.key).join(' / ')}</Badge> : <span className="text-slate-500">One version</span>
      },
    },
    { key: 'status', header: 'Status', cell: (p) => <Badge tone={p.status === 'published' ? 'success' : 'neutral'} dot>{p.status === 'published' ? 'Published' : 'Draft'}</Badge> },
    { key: 'updatedAt', header: 'Updated', sortable: true, hideOnMobile: true, cell: (p) => <span className="text-slate-500">{formatDateTime(p.updatedAt)}</span> },
    {
      key: 'open',
      header: '',
      align: 'right',
      cell: (p) => p.status === 'published' && (
        <a href={`/lp/${p.slug}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline">
          View <ExternalLink className="h-3 w-3" />
        </a>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput className={PILL_SEARCH} value={filters.search} onChange={(search) => setFilters({ search })} placeholder="Name, address or headline" />
        <div className="w-40"><Select className={PILL_SELECT} aria-label="Status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={resetFilters}>Clear filters</Button>}
        <div className="ml-auto">
          <Can permission={PERMISSIONS.CAMPAIGNS_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/campaigns/pages/new')}>New landing page</Button></Can>
        </div>
      </div>
      <Card className="border-0 bg-transparent shadow-none">
        <div className={ROW_CARDS}>
        <DataTable
          columns={columns}
          rows={query.data?.pages}
          rowKey={(p) => p.id}
          loading={query.isLoading}
          error={query.error}
          onRetry={() => query.refetch()}
          sort={filters.sort}
          onSortChange={(sort) => setFilters({ sort })}
          onRowClick={(p) => navigate(`/campaigns/pages/${p.id}`)}
          empty={
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title={hasFilters ? 'No pages match' : 'No landing pages yet'}
              description={hasFilters ? undefined : 'Make a page for a campaign: your own headline, picture, offer and button, without a website release.'}
              action={hasFilters ? <Button variant="secondary" onClick={resetFilters}>Clear filters</Button> : undefined}
            />
          }
        />
        </div>
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>
    </>
  )
}

/** Campaign tools: landing pages (with A/B versions), tracking links with QR codes, the phone numbers shown per campaign and the calendar. */
export default function CampaignsPage() {
  const [tab, setTab] = useState('pages')
  return (
    <>
      <PageHeader title="Campaigns" description="Landing pages for your ads, links and QR codes, a phone number per campaign, and the campaign calendar." />
      <Tabs
        className="[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&_[role=tab]]:mb-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)] [&>[role=tabpanel]]:pt-6"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'pages', label: 'Landing pages', content: <LandingPagesTab /> },
          { value: 'links', label: 'Links & QR codes', content: <TrackingLinksTab /> },
          { value: 'numbers', label: 'Phone numbers', content: <PhoneNumbersTab /> },
          { value: 'calendar', label: 'Calendar', content: <CalendarTab /> },
        ]}
      />
    </>
  )
}
