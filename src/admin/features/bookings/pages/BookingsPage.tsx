import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Tabs } from '@/admin/components/ui'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'
import { BookingsTable } from '../components/BookingsTable'
import { BookingCalendar } from '../calendar/BookingCalendar'

/** Bookings: the calendar (default) and the full list. The tab lives in the URL. */
export default function BookingsPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'calendar'
  // switching tabs drops the other tab's filters
  const setView = (v: string) => setParams(v === 'calendar' ? {} : { view: v }, { replace: true })

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Every booking and every slot someone tried to book, by month, week or day. Click a card for its details."
        actions={<Can permission={PERMISSIONS.BOOKINGS_CREATE}><Link to="/bookings/new"><Button className="h-11 rounded-full bg-gradient-to-r from-violet-600 to-violet-500 px-6 font-semibold shadow-[0_10px_24px_-10px_rgba(124,58,237,0.65)] transition-all hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_14px_28px_-10px_rgba(124,58,237,0.7)]" leftIcon={<Plus className="h-4 w-4" />}>New booking</Button></Link></Can>}
      />
      <Tabs
        className="[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&_[role=tab]]:mb-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)] [&>[role=tabpanel]]:pt-6"
        value={view}
        onValueChange={setView}
        items={[
          { value: 'calendar', label: 'Calendar', content: <BookingCalendar /> },
          { value: 'list', label: 'All bookings', content: <BookingsTable /> },
        ]}
      />
    </>
  )
}
