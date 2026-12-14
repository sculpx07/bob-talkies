import { NavLink } from 'react-router-dom'
import { useAuth } from '@/admin/auth/AuthProvider'
import { cn } from '@/admin/lib/utils/cn'
import { BRAND, NAV_SECTIONS } from './nav'
import { useLeadCrmState } from '@/admin/features/leads/api'
import { PERMISSIONS } from '@/admin/types/permissions'

/** Navigation list; used fixed on desktop and inside a drawer on mobile. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useAuth()
  // Leads are worked on in Sculpx CRM while the CRM sync is on
  const crmManaged = useLeadCrmState(can(PERMISSIONS.LEADS_VIEW)).data ?? false

  return (
    <nav className="flex h-full flex-col bg-white dark:bg-[#0e1222]" aria-label="Main">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2.5 px-5">
        <div className="flex items-center gap-2.5">
          <img src={BRAND.logo} alt={BRAND.name} className="h-8 w-auto max-w-[4.5rem] object-contain" />
          <span className="inline-flex items-center rounded-md border border-violet-200/80 bg-violet-50/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
            {BRAND.product}
          </span>
        </div>
      </div>

      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto py-4 pl-3 pr-3">
        {NAV_SECTIONS.map((section, i) => {
          const items = section.items.filter((item) => can(item.permission) && !(item.hideWhenCrmManaged && crmManaged))
          if (!items.length) return null
          const sectionTitle = section.title ?? (i === 0 ? 'Menu' : undefined)
          return (
            <div key={section.title ?? i}>
              {sectionTitle && (
                <p className="mb-2 px-3.5 text-[12px] font-semibold uppercase tracking-wider text-zinc-400">
                  {sectionTitle}
                </p>
              )}
              <ul className="space-y-1.5">
                {items.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <NavLink
                      to={path}
                      end={path === '/'}
                      onClick={onNavigate}
                      className={({ isActive }) => cn(
                        'focus-ring group relative flex h-11 items-center rounded-full pl-0.5 text-[15px] font-medium transition-colors',
                        isActive
                          ? 'font-semibold text-white'
                          : 'text-[#334155] dark:text-slate-300',
                      )}
                    >
                      {({ isActive }) => (
                        <>
                          {/* hover (inactive): solid icon circle + label fading out to the right */}
                          <span
                            className={cn(
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200',
                              isActive
                                ? 'bg-indigo-600 text-white shadow-[0_4px_12px_-2px_rgba(79,70,229,0.45)] dark:bg-indigo-500'
                                : 'text-[#64748b] dark:text-slate-400',
                              'group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-[0_4px_12px_-2px_rgba(79,70,229,0.45)] dark:group-hover:bg-indigo-500 dark:group-hover:text-white',
                            )}
                          >
                            <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                          </span>
                          <span
                            className={cn(
                              'flex h-10 min-w-0 flex-1 items-center rounded-l-full pl-3 pr-4 transition-all duration-200',
                              isActive && 'bg-gradient-to-r from-indigo-600 via-indigo-500/80 to-transparent text-white dark:from-indigo-500/80 dark:via-indigo-500/35',
                              'group-hover:bg-gradient-to-r group-hover:from-indigo-600 group-hover:via-indigo-500/80 group-hover:to-transparent group-hover:text-white dark:group-hover:from-indigo-500/80 dark:group-hover:via-indigo-500/35 dark:group-hover:text-white',
                            )}
                          >
                            <span className="truncate">{label}</span>
                          </span>
                          {isActive && (
                            <span aria-hidden="true" className="absolute -right-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-l-full bg-indigo-600 dark:bg-indigo-400" />
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </nav>
  )
}
