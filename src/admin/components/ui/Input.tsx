import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

interface ControlProps {
  invalid?: boolean
  describedBy?: string
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, ControlProps {
  /** icon or text inside the left edge, e.g. a search icon or "₹" */
  leading?: ReactNode
  trailing?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, describedBy, leading, trailing, className, ...rest },
  ref,
) {
  const input = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn('field h-11', invalid && 'field-invalid', leading && 'pl-10', trailing && 'pr-9', className)}
      {...rest}
    />
  )
  if (!leading && !trailing) return input
  return (
    <div className="relative">
      {leading && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">{leading}</span>}
      {input}
      {trailing && <span className="absolute inset-y-0 right-3 flex items-center text-slate-400">{trailing}</span>}
    </div>
  )
})

/** Rupee amount input (the form holds rupees; convert to paise when sending). */
export const MoneyInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'leading'>>(function MoneyInput(props, ref) {
  return <Input ref={ref} type="number" inputMode="decimal" step="0.01" min={0} leading="₹" {...props} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & ControlProps>(
  function Textarea({ invalid, describedBy, className, rows = 3, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn('field py-2', invalid && 'field-invalid', className)}
        {...rest}
      />
    )
  },
)

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

/**
 * Select with a custom dropdown. A real (visually hidden) <select> still holds the value, so
 * react-hook-form's register(), refs, name, onChange / onBlur and <option> children work as before;
 * the trigger and the menu are just a nicer face on it.
 */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & ControlProps & { options?: SelectOption[]; placeholder?: string }>(
  function Select({ invalid, describedBy, options, placeholder, className, children, id, disabled, 'aria-label': ariaLabel, ...rest }, ref) {
    const selectRef = useRef<HTMLSelectElement | null>(null)
    const [open, setOpen] = useState(false)
    const [label, setLabel] = useState('')
    const [value, setValue] = useState('')
    const [items, setItems] = useState<SelectOption[]>([])

    const setRefs = (node: HTMLSelectElement | null) => {
      selectRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    }

    // read what the real select currently shows
    const sync = () => {
      const el = selectRef.current
      if (!el) return
      const opt = el.options[el.selectedIndex]
      const nextLabel = opt && opt.value !== '' ? opt.text : (opt?.text ?? '')
      setLabel((l) => (l === nextLabel ? l : nextLabel))
      setValue((v) => (v === el.value ? v : el.value))
    }
    const readItems = () => {
      const el = selectRef.current
      if (!el) return
      setItems(Array.from(el.options).map((o) => ({ value: o.value, label: o.text, disabled: o.disabled })))
    }

    useLayoutEffect(sync)
    useEffect(() => {
      // values set from outside (react-hook-form's setValue / reset) do not fire events: check now and then
      const id = window.setInterval(sync, 300)
      const el = selectRef.current
      el?.addEventListener('change', sync)
      return () => {
        window.clearInterval(id)
        el?.removeEventListener('change', sync)
      }
    }, [])

    const pick = (next: string) => {
      const el = selectRef.current
      if (!el) return
      if (el.value !== next) {
        el.value = next
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }
      sync()
      setOpen(false)
    }

    const isPlaceholder = value === '' && placeholder !== undefined

    return (
      <div className="relative">
        <select
          ref={setRefs}
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options?.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
          ))}
          {children}
        </select>

        <Popover.Root open={open} onOpenChange={(o) => { if (o) { readItems(); sync() } setOpen(o) }}>
          <Popover.Trigger asChild>
            <button
              type="button"
              id={id}
              disabled={disabled}
              aria-haspopup="listbox"
              aria-label={ariaLabel}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              onBlur={(e) => selectRef.current?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: e.relatedTarget }))}
              className={cn('field flex h-11 items-center text-left pr-9', invalid ? 'field-invalid' : 'focus:!ring-0 focus-visible:!ring-0 focus-visible:!outline-none data-[state=open]:!ring-0', isPlaceholder && 'text-slate-400', className)}
            >
              <span className="min-w-0 flex-1 truncate">{label || '\u00a0'}</span>
            </button>
          </Popover.Trigger>
          <ChevronDown className={cn('pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={6}
              role="listbox"
              style={{ minWidth: 'var(--radix-popover-trigger-width)' }}
              className="no-scrollbar z-[70] max-h-72 overflow-y-auto rounded-3xl bg-white p-2 shadow-[0_24px_56px_-16px_rgba(15,23,43,0.3)] ring-1 ring-zinc-200/60 data-[state=open]:animate-fade-in dark:bg-[#12172a] dark:ring-white/5 dark:shadow-[0_24px_56px_-16px_rgba(0,0,0,0.7)]"
            >
              {items.map((o) => {
                const selected = o.value === value
                return (
                  <button
                    key={o.value + o.label}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={o.disabled}
                    onClick={() => pick(o.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                      selected
                        ? 'bg-violet-100 font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200'
                        : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-white',
                    )}
                  >
                    <span className="truncate">{o.label || '\u00a0'}</span>
                    {selected && <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-600 text-white"><Check className="h-3 w-3" aria-hidden="true" /></span>}
                  </button>
                )
              })}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    )
  },
)
