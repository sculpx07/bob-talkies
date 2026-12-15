import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { Button, type ButtonVariant } from './Button'
import { CARD_FIELDS, SOFT_FIELDS } from './FormSection'
import type { SoftTone } from './SoftCard'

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
  /** 'plain' = quiet filled fields (default, same in every dialog); 'soft' = floating white fields */
  fields?: 'soft' | 'plain'
  children?: ReactNode
}

/** Centered dialog with title, scrollable body and optional footer. */
export function Modal({ open, onOpenChange, title, description, size = 'md', icon, footer, fields = 'plain', children }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden',
            'rounded-[32px] bg-white shadow-[0_40px_90px_-24px_rgba(79,70,229,0.45)] focus:outline-none data-[state=open]:animate-fade-in dark:bg-[#12172a] dark:shadow-none dark:ring-1 dark:ring-white/10',
            widths[size],
          )}
        >
          <div className="relative flex shrink-0 items-start justify-between gap-4 overflow-hidden bg-gradient-to-b from-violet-50 to-white px-7 pb-5 pt-7 dark:bg-none">
            <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-14 h-40 w-40 rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-500/15" />
            <div className="relative flex min-w-0 items-center gap-4">
              {icon && (
                <span className="animate-grad-flow flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(120deg,#7c3aed,#4f46e5,#ec4899,#7c3aed)] bg-[length:250%_100%] text-white shadow-[0_0_0_6px_rgba(124,58,237,0.14)] [&>svg]:h-6 [&>svg]:w-6">{icon}</span>
              )}
              <div className="min-w-0">
                <Dialog.Title className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1 text-sm text-[#62748e] dark:text-slate-400">{description}</Dialog.Description>
                ) : (
                  <Dialog.Description className="sr-only">{title}</Dialog.Description>
                )}
              </div>
            </div>
            <Dialog.Close className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_6px_14px_-8px_rgba(79,70,229,0.35)] transition-transform hover:rotate-90 hover:text-violet-700 dark:bg-white/[0.07] dark:text-slate-300 dark:hover:bg-white/[0.12]" aria-label="Close">
              <X className="h-[18px] w-[18px]" />
            </Dialog.Close>
          </div>
          {children && (
            <div
              className={cn(
                'no-scrollbar min-h-0 overflow-y-auto px-7 py-5',
                fields === 'plain' ? CARD_FIELDS : SOFT_FIELDS,
              )}
            >
              {children}
            </div>
          )}
          {footer && (
            <div className="flex items-center justify-end gap-3 border-t border-violet-100/70 px-7 pb-6 pt-4 dark:border-white/10 [&_button]:h-11 [&_button]:rounded-full [&_button]:px-6 [&_button]:font-semibold [&_button:not(.bg-violet-600):not(.bg-red-600)]:border-0 [&_button:not(.bg-violet-600):not(.bg-red-600)]:shadow-none dark:[&_button:not(.bg-violet-600):not(.bg-red-600)]:bg-white/[0.08] dark:[&_button:not(.bg-violet-600):not(.bg-red-600)]:text-slate-100">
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed inset-y-0 z-50 flex w-[min(100vw,22rem)] flex-col bg-white shadow-xl focus:outline-none',
            side === 'right' ? 'right-0 data-[state=closed]:animate-drawer-out-right data-[state=open]:animate-drawer-in-right' : 'left-0 data-[state=closed]:animate-drawer-out-left data-[state=open]:animate-drawer-in-left',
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

/** a titled part of a dialog form: heading, one line of help, then its fields */
export function ModalSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  )
}
