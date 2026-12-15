import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/admin/lib/utils/cn'
import { Spinner } from './Spinner'

const variants = {
  primary: 'bg-violet-600 text-white shadow-sm hover:bg-violet-700 active:bg-violet-800',
  secondary: 'bg-white text-slate-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.14)] ring-1 ring-zinc-200/70 hover:bg-zinc-50 active:bg-zinc-100 dark:bg-[#181e34] dark:text-slate-100 dark:shadow-none dark:ring-0 dark:hover:bg-[#222a46] dark:hover:text-white dark:active:bg-[#2a3354]',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800',
  'danger-outline': 'bg-white text-red-600 border border-red-200 hover:bg-red-50',
} as const

const sizes = {
  // one button size everywhere; the prop is kept so existing calls still compile
  sm: 'h-11 px-6 text-sm gap-2',
  md: 'h-11 px-6 text-sm gap-2',
  lg: 'h-11 px-6 text-sm gap-2',
} as const

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** shows a spinner and blocks clicks */
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, leftIcon, rightIcon, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'focus-ring inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-colors',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="h-4 w-4" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
})

/** Square icon-only button. `label` is required for screen readers. */
export const IconButton = forwardRef<HTMLButtonElement, Omit<ButtonProps, 'leftIcon' | 'rightIcon'> & { label: string }>(
  function IconButton({ label, size = 'md', variant = 'ghost', className, children, ...rest }, ref) {
    // icon buttons stay compact; text buttons share one size
    const square = { sm: 'h-9 w-9', md: 'h-9 w-9', lg: 'h-9 w-9' }[size]
    return (
      <Button ref={ref} aria-label={label} title={label} variant={variant} size={size} className={cn(square, 'px-0', className)} {...rest}>
        {children}
      </Button>
    )
  },
)
