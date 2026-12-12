import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Tabs } from '@/admin/components/ui'
import { BookingsTable } from '../components/BookingsTable'
import { BoardView } from '../components/BoardView'
import { periodFromParams, periodToParams, type BoardPeriod } from '../boardPeriod'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

/** Bookings: the board (default; a day, week, month or custom range) and the full list. Tab and period live in the URL. */
export default function BookingsPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'board'
  const period = periodFromParams(params)

  // switching tabs drops the other tab's filters
  const setView = (v: string) => setParams(v === 'board' ? {} : { view: v }, { replace: true })
  const setPeriod = (p: BoardPeriod) => setParams(periodToParams(p), { replace: true })

  return (
    <>
      <PageHeader
        title="Bookings"
        description="The board for a day, week or month, every booking, and what is due. Click an open slot on the board to book it."
        actions={<Can permission={PERMISSIONS.BOOKINGS_CREATE}><Link to={`/bookings/new${view === 'board' && period.kind === 'day' ? `?date=${period.from}` : ''}`}><Button leftIcon={<Plus className="h-4 w-4" />}>New booking</Button></Link></Can>}
      />
      <Tabs
        value={view}
        onValueChange={setView}
        items={[
          { value: 'board', label: 'Board', content: <BoardView period={period} onPeriodChange={setPeriod} /> },
          { value: 'list', label: 'All bookings', content: <BookingsTable /> },
        ]}
      />
    </>
  )
}
