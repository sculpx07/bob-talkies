import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, LoadingBlock, Menu, useToast, type MenuItem } from '@/admin/components/ui'
import { PILL_BUTTON } from '@/admin/components/ui/pillStyles'
import { errorMessage } from '@/admin/lib/api/errors'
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
        actions={canManage && <Link to="/roles/new"><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />}>New role</Button></Link>}
      />

      {roles.isLoading ? (
        <LoadingBlock />
      ) : roles.error ? (
        <ErrorState error={roles.error} retry={() => roles.refetch()} />
      ) : !roles.data?.length ? (
        <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No roles yet" />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-6">
          {roles.data.map((r) => {
            const { count, modules } = summarize(r.permissions, groups.data)
            return (
              <Card key={r.id} className="flex flex-col rounded-[28px] !border-0 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_48px_-22px_rgba(15,23,42,0.3)]" aria-label={r.displayName}>
                <div className="flex items-start justify-between gap-3">
                  <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-violet-200 text-violet-700"><ShieldCheck className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <h2 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold tracking-tight text-slate-900">
                      <Link to={`/roles/${r.id}`} className="focus-ring rounded hover:text-violet-700">{r.displayName}</Link>
                      {r.isSystem && <Badge tone="brand" className="px-3 py-1 font-semibold ring-0"><Lock className="mr-1 inline h-3 w-3" aria-hidden="true" />Built in</Badge>}
                      {r.id === me.role.id && <Badge className="px-3 py-1 font-semibold ring-0">Your role</Badge>}
                    </h2>
                    {r.description && <p className="mt-1.5 text-[13px] leading-5 text-slate-500">{r.description}</p>}
                  </div>
                  <Menu items={actions(r)} trigger={<IconButton label={`Actions for ${r.displayName}`} className="!h-8 !w-8 !rounded-full !p-0"><MoreHorizontal className="h-4 w-4" /></IconButton>} />
                </div>

                <p className="mt-5 text-sm font-semibold text-slate-800">
                  {r.isSystem ? 'Every permission' : `${count} of ${total || '…'} permissions`}
                </p>
                <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-500">
                  {r.isSystem ? 'Full access, including staff, roles and payment settings.' : modules.join(' · ') || 'No permissions'}
                </p>
                <p className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {r.userCount === 0 ? 'No staff' : `${r.userCount} staff ${r.userCount === 1 ? 'member' : 'members'}`}
                </p>
              </Card>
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
