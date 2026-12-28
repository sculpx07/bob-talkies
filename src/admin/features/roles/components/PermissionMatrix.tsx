import { Lock } from 'lucide-react'
import { Badge, Card } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import type { Permission } from '@/admin/types/permissions'
import type { PermissionGroup } from '../types'
import { bySection, toggleGroup, togglePermission } from '../utils'

interface Shared {
  value: Permission[]
  onChange: (next: Permission[]) => void
  readOnly?: boolean
  canGrant: (key: Permission) => boolean
}

/**
 * Permissions of a role: one card per admin page, under section headings. `canGrant` greys out
 * permissions the signed-in person does not have themselves (the backend refuses to hand those out).
 */
export function PermissionMatrix({ groups, invalid, ...shared }: Shared & { groups: PermissionGroup[]; invalid?: boolean }) {
  return (
    <div className={cn('space-y-10', invalid && 'rounded-xl ring-2 ring-red-300 ring-offset-4')}>
      {bySection(groups).map(({ section, groups: cards }) => (
        <section key={section} aria-label={section}>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{section}</h3>
          <div className="grid gap-6 lg:grid-cols-2">{cards.map((g) => <PermissionCard key={g.key} group={g} {...shared} />)}</div>
        </section>
      ))}
    </div>
  )
}

/** One admin page: what each permission of it lets the person do. */
function PermissionCard({ group, value, onChange, readOnly, canGrant }: Shared & { group: PermissionGroup }) {
  const has = (key: Permission) => value.includes(key)
  const on = group.permissions.filter((p) => has(p.key)).length
  const all = on === group.permissions.length
  const grantable = group.permissions.some((p) => canGrant(p.key))
  const groupId = `perm-group-${group.key}`
  return (
    <Card className="rounded-[28px] !border-0 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]" role="group" aria-labelledby={groupId}>
      <div className="flex items-center justify-between gap-2">
        <h4 id={groupId} className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          {group.label}
          {on > 0 && <Badge tone={all ? 'success' : 'brand'}>{all ? 'All' : `${on} of ${group.permissions.length}`}</Badge>}
        </h4>
        {!readOnly && (
          <label className={cn('flex items-center gap-1.5 text-xs font-medium text-slate-600', grantable ? 'cursor-pointer' : 'cursor-not-allowed opacity-50')}>
            <input
              type="checkbox"
              className="focus-ring h-4 w-4 rounded border-slate-300 accent-violet-600"
              checked={all}
              ref={(el) => { if (el) el.indeterminate = on > 0 && !all }}
              disabled={!grantable}
              onChange={(e) => onChange(toggleGroup(value, group, e.target.checked, canGrant))}
              aria-label={`All ${group.label} permissions`}
            />
            All
          </label>
        )}
      </div>
      {group.description && <p className="mt-1 text-xs text-slate-500">{group.description}</p>}
      <ul className="mt-4 space-y-3">
        {group.permissions.map((p) => {
          const locked = !readOnly && !canGrant(p.key) && !has(p.key)
          return (
            <li key={p.key}>
              <label className={cn('flex items-start gap-2.5 text-sm', readOnly || locked ? 'cursor-default' : 'cursor-pointer')} title={locked ? 'You do not have this permission, so you cannot give it' : undefined}>
                <input
                  type="checkbox"
                  className="focus-ring mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-violet-600"
                  checked={has(p.key)}
                  disabled={readOnly || locked}
                  onChange={(e) => onChange(togglePermission(value, group, p.key, e.target.checked))}
                  aria-label={`${group.label}: ${p.label}`}
                />
                <span className="min-w-0">
                  <span className={cn('flex items-center gap-1 font-medium', has(p.key) ? 'text-slate-900' : 'text-slate-600')}>
                    {p.label}
                    {locked && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                  </span>
                  {p.description && <span className="block text-xs text-slate-500">{p.description}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
