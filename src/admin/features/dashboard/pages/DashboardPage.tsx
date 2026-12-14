import { MotionConfig, motion } from 'framer-motion'
import { AlarmClock, CalendarDays, IndianRupee, UserRound, Wallet } from 'lucide-react'
import { StatCard } from '@/admin/components/ui'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useReportOverview, useReportSummary } from '@/admin/features/reports/api'
import { presetRange } from '@/admin/features/reports/utils'
import { todayISO } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'
import { useLeadCrmState } from '@/admin/features/leads/api'
import { useBookingsOn, useLeadStats } from '../api'
import { DashboardHeader } from '../components/DashboardHeader'
import { Next7DaysCard } from '../components/Next7DaysCard'
import { RevenueOverviewCard } from '../components/RevenueOverviewCard'
import { TodayScheduleCard } from '../components/TodayScheduleCard'
import { UnpaidUpcomingCard } from '../components/UnpaidUpcomingCard'

const easeOutExpo = [0.22, 1, 0.36, 1] as const

export default function DashboardPage() {
  const user = useCurrentUser()
  const { can } = useAuth()
  const today = todayISO()
  // panels backed by other sections show only when the role has them
  const seesBookings = can(PERMISSIONS.BOOKINGS_VIEW)
  const seesReports = can(PERMISSIONS.REPORTS_VIEW)
  const bookings = useBookingsOn(today, seesBookings)
  // the leads card is left out while leads are worked on in Sculpx CRM
  const crmManaged = useLeadCrmState().data ?? false
  const leads = useLeadStats()
  const overview = useReportOverview()
  const last30 = useReportSummary(presetRange('last30'), seesReports)

  const o = overview.data
  const todays = bookings.data?.bookings ?? []
  const firstName = user.name.split(' ')[0]
  const collectedPct = o && o.today.revenuePaise > 0
    ? Math.min(100, Math.round((o.today.collectedPaise / o.today.revenuePaise) * 100))
    : 0

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: easeOutExpo }}
      >
        <DashboardHeader
          firstName={firstName}
          today={today}
          overview={o}
          overviewLoading={overview.isLoading}
          seesBookings={seesBookings}
          seesReports={seesReports}
        />
      </motion.div>

      <section aria-label="Key metrics">
        <div
          className={cn(
            'grid grid-cols-1 gap-4 sm:grid-cols-2',
            crmManaged ? 'lg:grid-cols-3' : 'xl:grid-cols-4',
          )}
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05, ease: easeOutExpo }}
          >
            <StatCard
              label="Bookings today"
              value={o?.today.bookings ?? 0}
              icon={<CalendarDays />}
              tone="brand"
              loading={overview.isLoading}
              to={seesBookings ? '/bookings' : undefined}
              ring={o ? { percent: o.today.occupancy, label: `${o.today.occupancy}%` } : undefined}
              hint={
                o &&
                `${o.today.occupancy}% of ${o.today.sellableSlots} slots · ${o.today.guests} guests${o.activeHolds ? ` · ${o.activeHolds} on hold` : ''}`
              }
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: easeOutExpo }}
          >
            <StatCard
              label="Collected today"
              value={formatPaise(o?.today.collectedPaise ?? 0)}
              icon={<Wallet />}
              tone="success"
              loading={overview.isLoading}
              ring={o ? { percent: collectedPct, label: `${collectedPct}%` } : undefined}
              hint={
                o && o.today.revenuePaise > 0
                  ? `${formatPaise(o.today.revenuePaise)} booked value today`
                  : 'Payments recorded today'
              }
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15, ease: easeOutExpo }}
          >
            <StatCard
              label="Still to collect"
              value={formatPaise(o?.unpaidUpcoming.amountPaise ?? 0)}
              icon={<IndianRupee />}
              tone={o?.unpaidUpcoming.count ? 'warning' : 'neutral'}
              loading={overview.isLoading}
              ring={o ? { percent: o.unpaidUpcoming.count > 0 ? 100 : 0, label: `${o.unpaidUpcoming.count} due` } : undefined}
              hint={o && `${o.unpaidUpcoming.count} upcoming booking${o.unpaidUpcoming.count === 1 ? '' : 's'} with a balance`}
            />
          </motion.div>

          {!crmManaged && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2, ease: easeOutExpo }}
            >
              <StatCard
                label="Open leads"
                value={leads.data?.open ?? 0}
                icon={leads.data?.dueFollowUps ? <AlarmClock /> : <UserRound />}
                tone={leads.data?.dueFollowUps ? 'warning' : 'neutral'}
                loading={leads.isLoading}
                to="/leads"
                ring={leads.data ? { percent: leads.data.conversionRate, label: `${leads.data.conversionRate}%` } : undefined}
                hint={
                  leads.data &&
                  `${leads.data.dueFollowUps} follow-up${leads.data.dueFollowUps === 1 ? '' : 's'} due · ${leads.data.unassignedOpen} not assigned`
                }
              />
            </motion.div>
          )}
        </div>
      </section>

      <section aria-label="Booking pace and revenue" className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2, ease: easeOutExpo }}
          className={seesReports ? 'xl:col-span-5' : 'xl:col-span-12'}
        >
          <Next7DaysCard days={o?.nextDays} className="h-full" />
        </motion.div>
        {seesReports && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.26, ease: easeOutExpo }}
            className="xl:col-span-7"
          >
            <RevenueOverviewCard summary={last30.data} className="h-full" />
          </motion.div>
        )}
      </section>

      <section aria-label="Schedules and pending collections" className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {seesBookings && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.45, ease: easeOutExpo }}
            className="xl:col-span-7"
          >
            <TodayScheduleCard
              rows={todays}
              loading={bookings.isLoading}
              error={bookings.error}
              onRetry={() => bookings.refetch()}
              className="h-full"
            />
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.45, delay: 0.06, ease: easeOutExpo }}
          className={seesBookings ? 'xl:col-span-5' : 'xl:col-span-12'}
        >
          <UnpaidUpcomingCard
            bookings={o?.unpaidUpcoming.bookings}
            totalCount={o?.unpaidUpcoming.count}
            totalAmountPaise={o?.unpaidUpcoming.amountPaise}
            loading={overview.isLoading}
            error={overview.error}
            onRetry={() => overview.refetch()}
            className="h-full"
          />
        </motion.div>
      </section>
    </MotionConfig>
  )
}
