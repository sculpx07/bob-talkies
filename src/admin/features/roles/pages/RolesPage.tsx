import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, ConfirmDialog, EmptyState, ErrorState, IconButton, LoadingBlock, Menu, useToast, type MenuItem } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeleteRole, usePermissionGroups, useRoles } from '../api'
import type { RoleRecord } from '../types'
import { summarize, totalPermissions } from '../utils'

/** Roles & permissions: every role, how many staff have it and what it can do. */
export default function RolesPage() {
  const me = useCurrentUser()
  const navigate = useNavigate()
  const { can } = useAuth()
  const toast = useToast()
  const roles = useRoles()
  const groups = usePermissionGroups()
  const remove = useDeleteRole()
  const [deleting, setDeleting] = useState<RoleRecord | null>(null)
  const canManage = can(PERMISSIONS.ROLES_MANAGE)
  const total = totalPermissions(groups.data)

  const doDelete = () => {
    if (!deleting) return
    remove.mutate(deleting.id, {
      onSuccess: () => { toast.success(`${deleting.displayName} deleted`); setDeleting(null) },
      onError: (err) => { toast.error('Could not delete the role', errorMessage(err)); setDeleting(null) },
    })
  }

  /** the system role and the role you are signed in with can only be looked at */
  const locked = (r: RoleRecord) => r.isSystem || r.id === me.role.id

  const actions = (r: RoleRecord): MenuItem[] => [
    { label: canManage && !locked(r) ? 'Edit' : 'View', icon: <Pencil />, onSelect: () => navigate(`/roles/${r.id}`) },
    ...(canManage && !locked(r)
      ? [{ label: 'Delete', icon: <Trash2 />, danger: true, disabled: r.userCount > 0, onSelect: () => setDeleting(r) }]
      : []),
  ]

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="A role is a set of permissions. Give each staff member one role on the Staff page."
        actions={canManage && <Link to="/roles/new"><Button leftIcon={<Plus className="h-4 w-4" />}>New role</Button></Link>}
      />

      {roles.isLoading ? (
        <LoadingBlock />
      ) : roles.error ? (
        <ErrorState error={roles.error} retry={() => roles.refetch()} />
      ) : !roles.data?.length ? (
        <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No roles yet" />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {roles.data.map((r) => {
            const { count, modules } = summarize(r.permissions, groups.data)
            const pct = r.isSystem ? 100 : total ? Math.round((count / total) * 100) : 0
            return (
              <article
                key={r.id}
                aria-label={r.displayName}
                className="group flex h-full flex-col gap-5 rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none sm:flex-row sm:items-stretch"
              >
                {/* a little panel showing how much of the admin this role can use */}
                <div className="relative flex shrink-0 flex-col overflow-hidden rounded-[18px] bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-4 dark:from-violet-500/10 dark:via-transparent dark:to-fuchsia-500/10 sm:w-56">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-white/10">{r.isSystem ? <Lock className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}</span>
                  <p className="mt-4 text-3xl font-bold leading-none text-slate-800 dark:text-slate-100">
                    {r.isSystem ? 'All' : count}<span className="ml-1 text-sm font-medium text-slate-400">{r.isSystem ? 'permissions' : `of ${total || '…'}`}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{r.isSystem ? 'Full access' : 'permissions'}</p>
                  <span className="mt-auto flex gap-1.5" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} className={cn('h-2 flex-1 rounded-full', i < Math.ceil((pct / 100) * 6) ? 'bg-violet-600' : 'bg-zinc-200/80 dark:bg-white/10')} />)}</span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-2 pr-3 sm:pl-1">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/roles/${r.id}`} className="focus-ring truncate rounded font-display text-lg font-semibold text-slate-900 hover:text-violet-700 dark:text-white">{r.displayName}</Link>
                      <Menu items={actions(r)} trigger={<IconButton label={`Actions for ${r.displayName}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {r.isSystem && <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200"><Lock className="h-3 w-3" aria-hidden="true" />Built in</span>}
                      {r.id === me.role.id && <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">Your role</span>}
                    </div>
                    {r.description && <p className="mt-2 line-clamp-2 text-[13px] text-slate-500">{r.description}</p>}
                    <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                      {r.isSystem ? 'Includes staff, roles and payment settings.' : modules.join(' · ') || 'No permissions'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" aria-hidden="true" />{r.userCount === 0 ? 'No staff' : `${r.userCount} staff ${r.userCount === 1 ? 'member' : 'members'}`}</span>
                    <Link to={`/roles/${r.id}`} className="focus-ring inline-flex items-center gap-1 rounded-full bg-violet-50 px-3.5 py-1.5 font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/25">
                      {canManage && !locked(r) ? 'Edit' : 'View'}
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.displayName ?? 'role'}?`}
        description="The role is removed for good. No staff member has it."
        confirmLabel="Delete role"
        tone="danger"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
    </>
  )
}
