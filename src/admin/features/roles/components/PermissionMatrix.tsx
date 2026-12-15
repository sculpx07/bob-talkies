import { Check, Lock, ShieldCheck } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import type { Permission } from '@/admin/types/permissions'
import type { PermissionGroup } from '../types'
import { toggleGroup, togglePermission } from '../utils'

/**
 * Permissions of a role, one card per module. `canGrant` greys out permissions the
 * signed-in person does not have themselves (the backend refuses to hand those out).
 */
export function PermissionMatrix({ groups, value, onChange, readOnly, canGrant, invalid }: {
  groups: PermissionGroup[]
  value: Permission[]
  onChange: (next: Permission[]) => void
  readOnly?: boolean
  canGrant: (key: Permission) => boolean
  invalid?: boolean
}) {
  const has = (key: Permission) => value.includes(key)

  return (
    <div className={cn('grid items-start gap-5 lg:grid-cols-2', invalid && 'rounded-3xl ring-2 ring-red-300 ring-offset-4')}>
      {groups.map((group) => {
        const on = group.permissions.filter((p) => has(p.key)).length
        const all = on === group.permissions.length
        const grantable = group.permissions.some((p) => canGrant(p.key))
        const groupId = `perm-group-${group.key}`
        return (
          <section key={group.key} className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none" role="group" aria-labelledby={groupId}>
            <div className="flex items-center gap-3">
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', on > 0 ? 'bg-violet-100 text-violet-600 dark:bg-violet-500/25 dark:text-violet-200' : 'bg-zinc-100 text-slate-400 dark:bg-white/10')}>
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 id={groupId} className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">{group.label}</h3>
                <p className="text-xs text-slate-500">{on} of {group.permissions.length} on</p>
              </div>
              {!readOnly && (
                <label className={cn('relative inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors', all ? 'bg-violet-600 text-white' : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200', grantable ? 'cursor-pointer' : 'cursor-not-allowed opacity-50')}>
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={all}
                    ref={(el) => { if (el) el.indeterminate = on > 0 && !all }}
                    disabled={!grantable}
                    onChange={(e) => onChange(toggleGroup(value, group, e.target.checked, canGrant))}
                    aria-label={`All ${group.label} permissions`}
                  />
                  <span className="peer-focus-visible:underline">{all ? 'Clear all' : 'Select all'}</span>
                </label>
              )}
            </div>
            <div className="mt-4 flex gap-1" aria-hidden="true">
              {group.permissions.map((p) => <span key={p.key} className={cn('h-1.5 flex-1 rounded-full', has(p.key) ? 'bg-violet-500' : 'bg-zinc-200/80 dark:bg-white/10')} />)}
            </div>
            <ul className="mt-4 space-y-2">
              {group.permissions.map((p) => {
                const locked = !readOnly && !canGrant(p.key) && !has(p.key)
                const checked = has(p.key)
                return (
                  <li key={p.key}>
                    <label
                      className={cn(
                        'flex items-start gap-3 rounded-2xl p-3.5 text-sm transition-colors',
                        readOnly || locked ? 'cursor-default' : 'cursor-pointer',
                        checked ? 'bg-violet-50 dark:bg-violet-500/15' : 'bg-zinc-50 dark:bg-white/[0.04]',
                        !readOnly && !locked && !checked && 'hover:bg-zinc-100 dark:hover:bg-white/[0.07]',
                        locked && 'opacity-60',
                      )}
                      title={locked ? 'You do not have this permission, so you cannot give it' : undefined}
                    >
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={checked}
                        disabled={readOnly || locked}
                        onChange={(e) => onChange(togglePermission(value, group, p.key, e.target.checked))}
                        aria-label={`${group.label}: ${p.label}`}
                      />
                      <span aria-hidden="true" className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500', checked ? 'bg-violet-600 text-white' : 'bg-white ring-1 ring-zinc-300 dark:bg-transparent dark:ring-white/20')}>
                        {checked && <Check className="h-3 w-3" strokeWidth={3.5} />}
                      </span>
                      <span className="min-w-0">
                        <span className={cn('flex items-center gap-1.5 font-medium', checked ? 'text-violet-900 dark:text-white' : 'text-slate-700 dark:text-slate-200')}>
                          {p.label}
                          {locked && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                        </span>
                        {p.description && <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{p.description}</span>}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
