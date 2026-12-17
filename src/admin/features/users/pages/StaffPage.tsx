import { useState } from 'react'
import { KeyRound, MoreHorizontal, Pencil, Plus, UserCheck, UserX, Users } from 'lucide-react'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Menu, Pagination, SearchInput, Select, Skeleton, useToast,
  type MenuItem,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, timeAgo } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useRoles } from '@/admin/features/roles/api'
import { useResetStaffPassword, useSetStaffActive, useStaff } from '../api'
import { StaffFormModal, TemporaryPasswordModal, canAssignRole } from '../components/StaffModals'
import type { StaffMember } from '../types'

type PendingAction = { kind: 'deactivate' | 'reactivate' | 'reset'; member: StaffMember }
type ShownPassword = { member: StaffMember; password: string; reason: 'created' | 'reset' }

const STATUS_OPTIONS = [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }]

const SORT_OPTIONS = [
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: '-lastLoginAt', label: 'Last sign-in: newest' },
  { value: 'lastLoginAt', label: 'Last sign-in: oldest' },
  { value: '-createdAt', label: 'Added: newest' },
  { value: 'createdAt', label: 'Added: oldest' },
]

/** One staff member as a card. The menu (when you may manage them) keeps Edit / Reset password / Deactivate. */
function StaffCard({ m, isMe, actions }: { m: StaffMember; isMe: boolean; actions: MenuItem[] | null }) {
  return (
    <div className="flex flex-col rounded-[28px] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_18px_40px_-24px_rgba(15,23,42,0.25)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-violet-200 text-base font-semibold text-violet-700">{m.name.trim().charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight text-slate-900"><span className="truncate">{m.name}</span>{isMe && <Badge>You</Badge>}</p>
            <p className="truncate text-xs text-slate-500">{m.email}</p>
          </div>
        </div>
        {actions && <Menu items={actions} trigger={<IconButton label={`Actions for ${m.name}`} className="!h-8 !w-8 !rounded-full !p-0"><MoreHorizontal className="h-4 w-4" /></IconButton>} />}
      </div>
      {m.mobile && <p className="mt-4 text-xs text-slate-500">WhatsApp {m.mobile}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone={m.role?.isSystem ? 'brand' : 'neutral'} className="px-3 py-1 font-semibold ring-0">{m.role?.displayName ?? '—'}</Badge>
        {m.isActive ? <Badge tone="success" dot className="px-3 py-1 font-semibold ring-0">Active</Badge> : <Badge tone="danger" dot className="px-3 py-1 font-semibold ring-0">Deactivated</Badge>}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
        <span className="whitespace-nowrap">Signed in {m.lastLoginAt ? timeAgo(m.lastLoginAt) : 'never'}</span>
        <span className="whitespace-nowrap">Added {formatDate(m.createdAt)}</span>
      </div>
    </div>
  )
}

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
        actions={canManage && <Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Add staff member</Button>}
      />

      <Card className="border-0 bg-transparent shadow-none">
        <div className="flex flex-wrap items-center gap-3 px-1 pb-1">
          <SearchInput className={`${PILL_SEARCH} sm:!w-64`} value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name or email" />
          <div className="w-40"><Select className={PILL_SELECT} aria-label="Role" value={f.role} onChange={(e) => setFilters({ role: e.target.value })} placeholder="Any role" options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.displayName }))} /></div>
          <div className="w-40"><Select className={PILL_SELECT} aria-label="Status" value={f.status} onChange={(e) => setFilters({ status: e.target.value })} placeholder="Any status" options={STATUS_OPTIONS} /></div>
          <div className="w-52"><Select className={PILL_SELECT} aria-label="Sort by" value={f.sort} onChange={(e) => setFilters({ sort: e.target.value })} options={SORT_OPTIONS} /></div>
          {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
        </div>
        <div className="mt-6">
          {query.error ? (
            <ErrorState error={query.error} retry={() => query.refetch()} />
          ) : query.isLoading || query.isPlaceholderData ? (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-6">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-[28px]" />)}</div>
          ) : !query.data?.users.length ? (
            <EmptyState icon={<Users className="h-5 w-5" />} title="No staff match" action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-6">
              {query.data.users.map((m) => <StaffCard key={m.id} m={m} isMe={isMe(m)} actions={manageable(m) ? rowActions(m) : null} />)}
            </div>
          )}
        </div>
        <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />
      </Card>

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
