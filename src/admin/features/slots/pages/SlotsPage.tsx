import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clapperboard } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { EmptyState, LoadingBlock, Tabs } from '@/admin/components/ui'
import { useTheatreOptions } from '@/admin/features/theatres/api'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { todayISO } from '@/admin/lib/utils/date'
import { BookingCalendar } from '@/admin/features/bookings/calendar/BookingCalendar'
import { BlocksTab } from '../components/BlocksTab'
import { DayPreviewTab } from '../components/DayPreviewTab'
import { SlotsTab } from '../components/SlotsTab'
import { SpecialDatesTab } from '../components/SpecialDatesTab'

/** One page for everything that shapes a theatre's bookable calendar. Theatre, tab and date live in the URL. */
export default function SlotsPage() {
  const [params, setParams] = useSearchParams()
  const theatres = useTheatreOptions()
  const tab = params.get('tab') ?? 'calendar'
  const date = params.get('date') ?? todayISO()
  const theatreId = params.get('theatre') ?? ''

  const set = (changes: Record<string, string>) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      return next
    }, { replace: true })

  // default to the first theatre
  useEffect(() => {
    if (!theatreId && theatres.data?.length) set({ theatre: theatres.data[0].id })
  }, [theatreId, theatres.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const theatre = theatres.data?.find((t) => t.id === theatreId)

  return (
    <>
      <PageHeader
        title="Slots & calendar"
        description="Daily slots, blocked dates and special dates for each theatre."
        actions={tab === 'calendar' ? undefined : <div className="w-56"><TheatreSelect className={PILL_SELECT} value={theatreId} onChange={(id) => set({ theatre: id })} /></div>}
      />

      {theatres.isLoading ? (
        <LoadingBlock />
      ) : !theatres.data?.length ? (
        <EmptyState icon={<Clapperboard className="h-5 w-5" />} title="Add a theatre first" description="Slots belong to a theatre." />
      ) : !theatre ? (
        <LoadingBlock />
      ) : (
        <Tabs
          className="[&>[role=tablist]]:w-fit [&>[role=tablist]]:max-w-full [&>[role=tablist]]:gap-1 [&>[role=tablist]]:rounded-full [&>[role=tablist]]:border-0 [&>[role=tablist]]:bg-slate-100/80 [&>[role=tablist]]:p-1 [&_[role=tab]]:mb-0 [&_[role=tab]]:rounded-full [&_[role=tab]]:border-0 [&_[role=tab]]:px-5 [&_[role=tab]]:py-2 [&_[role=tab]]:text-[13px] [&_[role=tab]]:font-semibold [&_[role=tab]]:transition-all [&_[role=tab][data-state=active]]:bg-white [&_[role=tab][data-state=active]]:text-violet-700 [&_[role=tab][data-state=active]]:shadow-[0_2px_8px_-2px_rgba(15,23,42,0.18)] [&>[role=tabpanel]]:pt-6"
          value={tab}
          onValueChange={(value) => set({ tab: value === 'calendar' ? '' : value })}
          items={[
            { value: 'calendar', label: 'Calendar', content: <BookingCalendar /> },
            { value: 'slots', label: 'Daily slots', content: <SlotsTab theatre={theatre} /> },
            { value: 'preview', label: 'Day preview', content: <DayPreviewTab theatre={theatre} date={date} onDateChange={(d) => set({ date: d })} /> },
            { value: 'blocks', label: 'Blocked dates', content: <BlocksTab theatre={theatre} /> },
            { value: 'special', label: 'Special dates', content: <SpecialDatesTab theatre={theatre} /> },
          ]}
        />
      )}
    </>
  )
}
