import { PILL_BUTTON } from '@/admin/components/ui/pillStyles'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, CardBody, CardHeader, FormField, Input, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useChangePassword } from '@/admin/features/users/api'
import { changePasswordSchema, type ChangePasswordValues } from '@/admin/features/users/schema'

const EMPTY: ChangePasswordValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** Profile of the signed-in staff member, and changing their own password. */
export default function AccountPage() {
  const user = useCurrentUser()
  const toast = useToast()
  const change = useChangePassword()
  const [formError, setFormError] = useState('')
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  })

  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError('')
    try {
      await change.mutateAsync({ currentPassword, newPassword })
      reset(EMPTY)
      toast.success('Password changed. Other devices were signed out.')
    } catch (err) {
      setFormError(applyServerErrors(err, setError, ['currentPassword', 'newPassword']).join(' '))
    }
  })

  const rows: [string, ReactNode][] = [
    ['Name', user.name],
    ['Email', user.email],
    ['Role', <Badge key="role" tone={user.role.isSystem ? 'brand' : 'neutral'}>{user.role.displayName}</Badge>],
    ['Last sign-in', user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'],
  ]

  return (
    <>
      <PageHeader title="My account" description="Your profile and password." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="rounded-[28px] !border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]">
          <CardHeader className="border-0 px-7 pb-1 pt-7 [&_h2]:text-[15px] [&_h2]:tracking-tight [&_p]:mt-1 [&_p]:text-[13px] [&_p]:text-slate-400" title="Profile" description="Someone who manages staff can change your name, email or role." />
          <CardBody className="px-7 pb-7 pt-5">
            <div className="mb-5 flex flex-col items-center rounded-3xl bg-gradient-to-br from-violet-100 via-violet-50 to-white px-6 py-8 text-center">
              <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-3xl font-semibold text-violet-700 shadow-[0_14px_30px_-12px_rgba(124,58,237,0.45)] ring-4 ring-white/70">{user.name.trim().charAt(0).toUpperCase()}</span>
              <p className="mt-4 text-lg font-semibold tracking-tight text-slate-900">{user.name}</p>
              <p className="text-sm text-slate-500">{user.email}</p>
            </div>
            <dl className="space-y-3 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50/70 px-5 py-4">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-medium text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </CardBody>
        </Card>

        <Card className="rounded-[28px] !border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]">
          <CardHeader className="border-0 px-7 pb-1 pt-7 [&_h2]:text-[15px] [&_h2]:tracking-tight [&_p]:mt-1 [&_p]:text-[13px] [&_p]:text-slate-400" title="Change password" description="At least 8 characters, with a letter and a number. You stay signed in here; other devices are signed out." />
          <CardBody className="px-7 pb-7 pt-5">
            <form onSubmit={submit} noValidate className="space-y-5 [&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11">
              {formError && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}
              <FormField label="Current password" required error={errors.currentPassword?.message}>
                {(f) => <Input {...f} type="password" autoComplete="current-password" {...register('currentPassword')} />}
              </FormField>
              <FormField label="New password" required error={errors.newPassword?.message}>
                {(f) => <Input {...f} type="password" autoComplete="new-password" {...register('newPassword')} />}
              </FormField>
              <FormField label="Confirm new password" required error={errors.confirmPassword?.message}>
                {(f) => <Input {...f} type="password" autoComplete="new-password" {...register('confirmPassword')} />}
              </FormField>
              <div className="flex justify-end">
                <Button className={PILL_BUTTON} type="submit" loading={isSubmitting}>Change password</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  )
}
