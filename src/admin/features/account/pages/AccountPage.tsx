import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { CalendarClock, KeyRound, ShieldCheck } from 'lucide-react'
import { CARD_FIELDS } from '@/admin/components/ui/FormSection'
import { useCurrentUser } from '@/admin/auth/AuthProvider'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Button, Card, CardBody, CardHeader, FormField, Input, useToast } from '@/admin/components/ui'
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

  const initials = user.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <>
      <PageHeader title="My account" description="Your profile and password." />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="overflow-hidden">
          <div className="relative flex flex-col items-center gap-4 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 px-6 pb-8 pt-10 text-center dark:from-violet-500/10 dark:via-transparent dark:to-fuchsia-500/10">
            <span className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-violet-100/70 dark:bg-white/[0.04]" />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-[28px] bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl font-bold text-white shadow-[0_18px_36px_-14px_rgba(124,58,237,0.7)]">{initials}</span>
            <div className="relative">
              <p className="font-display text-2xl font-semibold text-slate-900 dark:text-white">{user.name}</p>
              <p className="mt-0.5 text-sm text-slate-500">{user.email}</p>
            </div>
            <span className="relative inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3.5 py-1 text-xs font-semibold text-white"><ShieldCheck className="h-3.5 w-3.5" />{user.role.displayName}</span>
          </div>
          <CardBody className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.04]">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-white/10"><CalendarClock className="h-5 w-5" /></span>
              <div>
                <p className="text-xs text-slate-400">Last sign-in</p>
                <p className="text-sm font-medium text-slate-800 dark:text-white">{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'}</p>
              </div>
            </div>
            <p className="px-1 text-xs leading-relaxed text-slate-500">Someone who manages staff can change your name, email or role.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<KeyRound />} title="Change password" description="At least 8 characters, with a letter and a number. You stay signed in here; other devices are signed out." />
          <CardBody className={CARD_FIELDS}>
            <form onSubmit={submit} noValidate className="space-y-5">
              {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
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
                <Button type="submit" loading={isSubmitting}>Change password</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  )
}
