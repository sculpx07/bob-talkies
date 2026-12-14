import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { Button, type ButtonVariant } from './Button'
import { SOFT_TONES, type SoftTone } from './SoftCard'

const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' } as const

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  size?: keyof typeof widths
  /** coloured icon tile beside the title */
  icon?: ReactNode
  tone?: SoftTone
  /** buttons row at the bottom */
  footer?: ReactNode
  children?: ReactNode
}

/** Centered dialog with title, scrollable body and optional footer. */
export function Modal({ open, onOpenChange, title, description, size = 'md', icon, tone = 'violet', footer, children }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden',
            'rounded-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(15,23,43,0.45)] focus:outline-none data-[state=open]:animate-fade-in dark:bg-[#12172a] dark:shadow-none dark:ring-1 dark:ring-white/10',
            widths[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 px-7 pb-2 pt-7">
            <div className="flex min-w-0 items-center gap-4">
              {icon && (
                <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl [&>svg]:h-6 [&>svg]:w-6', SOFT_TONES[tone])}>{icon}</span>
              )}
              <div className="min-w-0">
                <Dialog.Title className="font-display text-xl font-bold tracking-tight text-[#0f172b] dark:text-white">{title}</Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1 text-sm text-[#62748e] dark:text-slate-400">{description}</Dialog.Description>
                ) : (
                  <Dialog.Description className="sr-only">{title}</Dialog.Description>
                )}
              </div>
            </div>
            <Dialog.Close className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-slate-500 transition-colors hover:bg-zinc-200 hover:text-slate-700 dark:bg-white/[0.07] dark:text-slate-300 dark:hover:bg-white/[0.12]" aria-label="Close">
              <X className="h-[18px] w-[18px]" />
            </Dialog.Close>
          </div>
          {children && (
            <div
              className={cn(
                'no-scrollbar overflow-y-auto px-7 py-5',
                '[&_.field]:rounded-xl [&_.field]:border-0 [&_.field]:bg-zinc-100 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_.field:focus]:ring-2',
                'dark:[&_.field]:bg-[#181e34] dark:[&_.field:focus]:bg-[#1d2440] dark:[&_.field]:text-white',
                '[&_label]:text-[13px] [&_label]:font-semibold [&_label]:text-slate-600 dark:[&_label]:text-slate-300',
              )}
            >
              {children}
            </div>
          )}
          {footer && (
            <div className="flex items-center justify-end gap-3 px-7 pb-6 pt-3 [&_button]:h-11 [&_button]:rounded-full [&_button]:px-6 [&_button]:font-semibold [&_button:not(.bg-violet-600):not(.bg-red-600)]:border-0 [&_button:not(.bg-violet-600):not(.bg-red-600)]:shadow-none dark:[&_button:not(.bg-violet-600):not(.bg-red-600)]:bg-white/[0.08] dark:[&_button:not(.bg-violet-600):not(.bg-red-600)]:text-slate-100">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: Extract<ButtonVariant, 'primary' | 'danger'>
  loading?: boolean
  onConfirm: () => void
  children?: ReactNode
}

/** "Are you sure?" dialog for destructive or important actions. */
export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  tone = 'primary', loading, onConfirm, children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !loading && onOpenChange(next)}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>{cancelLabel}</Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}

/** Panel that slides in from the right (detail views, filters on mobile). */
export function Drawer({ open, onOpenChange, title, side = 'right', className, children }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  side?: 'left' | 'right'
  className?: string
  children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/40 data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed inset-y-0 z-50 flex w-[min(100vw,22rem)] flex-col bg-white shadow-xl focus:outline-none',
            side === 'right' ? 'right-0' : 'left-0',
            className,
          )}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Description className="sr-only">{title}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
