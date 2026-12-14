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
      <div className="flex h-16 shrink-0 items-center justify-between gap-2.5 border-b border-zinc-200/70 px-5 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <img src={BRAND.logo} alt={BRAND.name} className="h-8 w-auto max-w-[4.5rem] object-contain" />
          <span className="inline-flex items-center rounded-md border border-violet-200/80 bg-violet-50/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
            {BRAND.product}
          </span>
        </div>
      </div>

      <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto py-3 pl-4 pr-3">
        {NAV_SECTIONS.map((section, i) => {
          const items = section.items.filter((item) => can(item.permission) && !(item.hideWhenCrmManaged && crmManaged))
          if (!items.length) return null
          const sectionTitle = section.title ?? (i === 0 ? 'Menu' : undefined)
          return (
            <div key={section.title ?? i}>
              {sectionTitle && (
                <p className="mb-1.5 px-2 text-[14px] font-medium text-zinc-500">
                  {sectionTitle}
                </p>
              )}
              <ul className="space-y-1">
                {items.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <NavLink
                      to={path}
                      end={path === '/'}
                      onClick={onNavigate}
                      className={({ isActive }) => cn(
                        'focus-ring group flex items-center rounded-full text-[15px] font-medium transition-colors',
                        !isActive && 'gap-3.5 pr-3 hover:bg-zinc-100/75 dark:hover:bg-white/[0.05]',
                      )}
                    >
                      {({ isActive }) =>
                        isActive ? (
                          <>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-700 text-white shadow-[0_4px_12px_-2px_rgba(109,40,217,0.35)] dark:bg-violet-600 dark:shadow-[0_4px_14px_-2px_rgba(124,58,237,0.5)]">
                              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                            </span>
                            <span className="flex h-9 min-w-0 flex-1 items-center rounded-l-full bg-gradient-to-r from-violet-700 via-violet-600/85 via-70% to-transparent pl-3.5 pr-4 font-semibold text-white dark:from-violet-600/45 dark:via-violet-600/20 dark:to-transparent">
                              <span className="truncate">{label}</span>
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center text-[#0f172b]/70 transition-colors group-hover:text-violet-700 dark:text-slate-400 dark:group-hover:text-violet-300">
                              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                            </span>
                            <span className="truncate text-[#0f172b] transition-colors group-hover:text-violet-700 dark:text-slate-300 dark:group-hover:text-white">
                              {label}
                            </span>
                          </>
                        )
                      }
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
