import { NavLink } from 'react-router-dom'
import { useAuth } from '@/admin/auth/AuthProvider'
import { cn } from '@/admin/lib/utils/cn'
import { BRAND, NAV_SECTIONS } from './nav'
import { useLeadCrmState } from '@/admin/features/leads/api'
import { PERMISSIONS } from '@/admin/types/permissions'

/** Navigation list; used fixed on desktop and inside a drawer on mobile. */
export function Sidebar({ onNavigate, collapsed = false }: { onNavigate?: () => void; /** desktop only: icons without labels */ collapsed?: boolean }) {
  const { can } = useAuth()
  // Leads are worked on in Sculpx CRM while the CRM sync is on
  const crmManaged = useLeadCrmState(can(PERMISSIONS.LEADS_VIEW)).data ?? false

  return (
    <nav className="flex h-full flex-col bg-white dark:bg-[#0e1222]" aria-label="Main">
      <div className={cn('flex h-16 shrink-0 items-center justify-between gap-2.5', collapsed ? 'justify-center px-2' : 'px-5')}>
        <div className="flex items-center gap-3">
          <img src={BRAND.logo} alt={BRAND.name} className={cn('h-9 w-auto object-contain', collapsed ? 'max-w-[2.75rem]' : 'max-w-[4.75rem]')} />
          {!collapsed && <span aria-hidden="true" className="h-5 w-px bg-zinc-200 dark:bg-white/10" />}
          {!collapsed && <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1 text-[11px] font-semibold tracking-wide text-white shadow-[0_6px_16px_-6px_rgba(99,102,241,0.7)]">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            {BRAND.product}
          </span>}
        </div>
      </div>

      <div className={cn('no-scrollbar flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-3', collapsed && 'flex flex-col items-center')}>
        {NAV_SECTIONS.map((section, i) => {
          const items = section.items.filter((item) => can(item.permission) && !(item.hideWhenCrmManaged && crmManaged))
          if (!items.length) return null
          const sectionTitle = section.title ?? (i === 0 ? 'Menu' : undefined)
          return (
            <div key={section.title ?? i}>
              {sectionTitle && collapsed && <span aria-hidden="true" className="mx-3 mb-2 block h-px bg-zinc-200/80 dark:bg-white/10" />}
              {sectionTitle && !collapsed && (
                <p className="mb-2 px-3.5 text-[12px] font-semibold uppercase tracking-wider text-zinc-400">
                  {sectionTitle}
                </p>
              )}
              <ul className="space-y-0.5">
                {items.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <NavLink
                      to={path}
                      end={path === '/'}
                      onClick={onNavigate}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) => cn(
                        'focus-ring group relative flex h-9 items-center rounded-[18px] text-[13px] font-normal transition-colors',
                        isActive
                          ? 'text-white'
                          : 'text-[#334155] dark:text-slate-300',
                      )}
                    >
                      {({ isActive }) => (
                        <>
                          {/* hover (inactive): solid icon circle + label fading out to the right */}
                          <span
                            className={cn(
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-[18px] transition-all duration-200',
                              collapsed
                                ? (isActive
                                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200'
                                  : 'text-[#64748b] group-hover:bg-zinc-100 group-hover:text-violet-700 dark:text-slate-400 dark:group-hover:bg-white/10 dark:group-hover:text-white')
                                : cn(
                                  isActive
                                    ? 'bg-indigo-600 text-white shadow-[0_4px_12px_-2px_rgba(79,70,229,0.45)] dark:bg-indigo-500'
                                    : 'text-[#64748b] dark:text-slate-400',
                                  'group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-[0_4px_12px_-2px_rgba(79,70,229,0.45)] dark:group-hover:bg-indigo-500 dark:group-hover:text-white',
                                ),
                            )}
                          >
                            <Icon className="h-[15px] w-[15px]" strokeWidth={1.75} aria-hidden="true" />
                          </span>
                          {!collapsed && <span
                            className={cn(
                              'flex h-9 min-w-0 flex-1 items-center rounded-l-[18px] pl-3 pr-3 transition-all duration-200',
                              isActive && 'bg-gradient-to-r from-indigo-600 via-indigo-500/80 to-transparent text-white dark:from-indigo-500/80 dark:via-indigo-500/35',
                              'group-hover:bg-gradient-to-r group-hover:from-indigo-600 group-hover:via-indigo-500/80 group-hover:to-transparent group-hover:text-white dark:group-hover:from-indigo-500/80 dark:group-hover:via-indigo-500/35 dark:group-hover:text-white',
                            )}
                          >
                            <span className="truncate">{label}</span>
                          </span>}
                          {isActive && collapsed && (
                            <span aria-hidden="true" className="absolute -left-[1.7rem] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 rounded-[4px] bg-violet-600 dark:bg-violet-400" />
                          )}
                          {isActive && !collapsed && (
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
