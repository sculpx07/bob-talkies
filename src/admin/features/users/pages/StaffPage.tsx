import { useState } from 'react'
import { KeyRound, MoreHorizontal, Pencil, Plus, UserCheck, UserX, Users } from 'lucide-react'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, useToast,
  type MenuItem,
} from '@/admin/components/ui'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatDate, timeAgo } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useRoles } from '@/admin/features/roles/api'
import { useResetStaffPassword, useSetStaffActive, useStaff } from '../api'
import { StaffFormModal, TemporaryPasswordModal, canAssignRole } from '../components/StaffModals'
import type { StaffMember } from '../types'

type PendingAction = { kind: 'deactivate' | 'reactivate' | 'reset'; member: StaffMember }
type ShownPassword = { member: StaffMember; password: string; reason: 'created' | 'reset' }

const STATUS_OPTIONS = [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }]

/** Staff accounts: add, edit, deactivate, reset password ("Manage staff"); everyone with "View staff" sees the list. */
export default function StaffPage() {
  const me = useCurrentUser()
  const { can, updateUser } = useAuth()
  const canManage = can(PERMISSIONS.STAFF_MANAGE)
  const roles = useRoles()
  const toast = useToast()
  const add = useDisclosure()
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [shown, setShown] = useState<ShownPassword | null>(null)
  const setActive = useSetStaffActive()
  const resetPassword = useResetStaffPassword()

  const [f, setFilters, reset] = useUrlFilters({ page: 1, search: '', role: '', status: '', sort: 'name' })
  const query = useStaff({
    page: f.page,
    limit: 25,
    sort: f.sort,
    search: f.search || undefined,
    role: f.role || undefined,
    isActive: f.status ? f.status === 'true' : undefined,
  })
  const hasFilters = Boolean(f.search || f.role || f.status)
  const isMe = (m: StaffMember) => m.id === me.id

  const runPending = async () => {
    if (!pending) return
    const { kind, member } = pending
    try {
      if (kind === 'reset') {
        const result = await resetPassword.mutateAsync(member.id)
        setShown({ member: result.user, password: result.temporaryPassword ?? '', reason: 'reset' })
      } else {
        await setActive.mutateAsync({ id: member.id, isActive: kind === 'reactivate' })
        toast.success(kind === 'reactivate' ? `${member.name} can sign in again` : `${member.name} was deactivated and signed out`)
      }
      setPending(null)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  // you can manage people whose role is within your own permissions (the backend checks the same)
  const manageable = (m: StaffMember) => {
    if (!canManage) return false
    const r = roles.data?.find((x) => x.id === m.role?.id)
    return isMe(m) || !r || canAssignRole(me, r)
  }

  const rowActions = (m: StaffMember): MenuItem[] => [
    { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(m) },
    ...(isMe(m) ? [] : [
      { label: 'Reset password', icon: <KeyRound />, disabled: !m.isActive, onSelect: () => setPending({ kind: 'reset', member: m }) },
      m.isActive
        ? { label: 'Deactivate', icon: <UserX />, danger: true, onSelect: () => setPending({ kind: 'deactivate', member: m }) }
        : { label: 'Reactivate', icon: <UserCheck />, onSelect: () => setPending({ kind: 'reactivate', member: m }) },
    ]),
  ]

  const confirmCopy: Record<PendingAction['kind'], { title: string; body: string; label: string; tone: 'primary' | 'danger' }> = {
    deactivate: { title: 'Deactivate account?', body: 'They are signed out everywhere and cannot sign in until reactivated. Their bookings and lead history stay as they are.', label: 'Deactivate', tone: 'danger' },
    reactivate: { title: 'Reactivate account?', body: 'They can sign in again with their existing password.', label: 'Reactivate', tone: 'primary' },
    reset: { title: 'Reset password?', body: 'A new temporary password is created and shown once. Their current password stops working and they are signed out everywhere.', label: 'Reset password', tone: 'danger' },
  }
  const copy = pending && confirmCopy[pending.kind]

  return (
    <>
      <PageHeader
        title="Staff"
        description="Who can sign in to the admin panel, and what they can do."
        actions={canManage && <Button leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Add staff member</Button>}
      />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name or email" />
          <div className="w-40"><Select className="rounded-full bg-white hover:bg-white dark:bg-[#181e34]" aria-label="Role" value={f.role} onChange={(e) => setFilters({ role: e.target.value })} placeholder="Any role" options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.displayName }))} /></div>
          <div className="w-40"><Select className="rounded-full bg-white hover:bg-white dark:bg-[#181e34]" aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
          <div className="ml-auto w-44">
            <Select className="rounded-full bg-white hover:bg-white dark:bg-[#181e34]" aria-label="Sort" value={f.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={[
              { value: 'name', label: 'Name A–Z' }, { value: '-lastLoginAt', label: 'Last sign-in' }, { value: '-createdAt', label: 'Newest first' }, { value: 'createdAt', label: 'Oldest first' },
            ]} />
          </div>
        </div>

        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-60 rounded-[24px]" />)}</div>
        ) : !query.data?.users.length ? (
          <EmptyState icon={<Users className="h-5 w-5" />} title="No staff match" action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
        ) : (
          <div className={cn('grid gap-5 xl:grid-cols-2', query.isPlaceholderData && 'opacity-60')}>
            {query.data.users.map((m) => (
              <article key={m.id} className="flex h-full flex-col gap-5 rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-transform hover:-translate-y-0.5 dark:bg-[#12172a] dark:shadow-none sm:flex-row sm:items-stretch">
                {/* avatar panel */}
                <div className="relative flex shrink-0 flex-col items-center justify-center gap-3 overflow-hidden rounded-[18px] bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-5 dark:from-violet-500/10 dark:via-transparent dark:to-fuchsia-500/10 sm:w-40">
                  <span className="relative">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xl font-bold text-white shadow-[0_10px_24px_-10px_rgba(124,58,237,0.7)]">
                      {m.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                    <span className={cn('absolute -bottom-1 -right-1 h-4 w-4 rounded-full ring-4 ring-violet-50 dark:ring-[#12172a]', m.isActive ? 'bg-emerald-500' : 'bg-rose-400')} title={m.isActive ? 'Active' : 'Deactivated'} />
                  </span>
                  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', m.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200')}>
                    <span className={cn('h-1.5 w-1.5 rounded-full', m.isActive ? 'bg-emerald-500' : 'bg-rose-500')} />{m.isActive ? 'Active' : 'Deactivated'}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-2 pr-3 sm:pl-1">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="flex min-w-0 items-center gap-2 font-display text-lg font-semibold text-slate-900 dark:text-white"><span className="truncate">{m.name}</span>{isMe(m) && <Badge>You</Badge>}</p>
                      {manageable(m) && <Menu items={rowActions(m)} trigger={<IconButton label={`Actions for ${m.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>} />}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', m.role?.isSystem ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200' : 'bg-zinc-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300')}>{m.role?.displayName ?? '—'}</span>
                    </div>
                    <p className="mt-2 truncate text-[13px] text-slate-500">{m.email}</p>
                    {m.mobile && <p className="truncate text-xs text-slate-400">WhatsApp {m.mobile}</p>}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>Last sign-in {m.lastLoginAt ? timeAgo(m.lastLoginAt) : 'never'}</span>
                    <span>Added {formatDate(m.createdAt)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </div>

      <StaffFormModal
        open={add.isOpen}
        onOpenChange={add.setOpen}
        onCreated={(member, password) => setShown({ member, password, reason: 'created' })}
      />
      <StaffFormModal
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        member={editing ?? undefined}
        isSelf={editing ? isMe(editing) : false}
        onSaved={(m) => { if (isMe(m)) updateUser({ name: m.name, email: m.email }) }}
      />
      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title={copy?.title ?? ''}
        description={pending ? `${pending.member.name} · ${pending.member.email}` : undefined}
        confirmLabel={copy?.label}
        tone={copy?.tone}
        loading={setActive.isPending || resetPassword.isPending}
        onConfirm={runPending}
      >
        <p className="text-sm text-slate-600">{copy?.body}</p>
      </ConfirmDialog>
      <TemporaryPasswordModal
        open={Boolean(shown)}
        onOpenChange={(o) => !o && setShown(null)}
        member={shown?.member}
        password={shown?.password ?? ''}
        reason={shown?.reason ?? 'created'}
      />
    </>
  )
}
