import { useState, type ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

interface PartyCounterProps {
  id: string
  value: string
  onValueChange: (value: string) => void
  min?: number
  max?: number
  label?: string
  icon: ReactNode
  className?: string
  dark?: boolean
  /** Called when the user taps + while already at the max, so the caller can show a snackbar */
  onAtMax?: () => void
  /** When given, an empty value stays blank and shows this, so the customer has to choose */
  placeholder?: string
}

export function PartyCounter({
  id,
  value,
  onValueChange,
  min = 1,
  max = 30,
  label,
  icon,
  className,
  dark,
  onAtMax,
  placeholder,
}: PartyCounterProps) {
  const empty = !value && placeholder !== undefined
  const count = value ? parseInt(value, 10) : min

  function decrement() {
    if (count > min) onValueChange(String(count - 1))
  }

  function increment() {
    if (empty) { onValueChange(String(min)); return }
    if (count >= max) { onAtMax?.(); return }
    onValueChange(String(count + 1))
  }

  // the number can be typed (65 guests needs no 65 taps); it is applied on Enter / leaving the field
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const n = parseInt(draft, 10)
    setDraft(null)
    if (!Number.isNaN(n)) onValueChange(String(Math.min(max, Math.max(min, n))))
  }
  const shown = draft ?? (empty ? '' : String(count))
  const countInput = (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={shown}
      placeholder={empty ? placeholder : undefined}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 3))}
      onFocus={(e) => e.target.select()}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); e.currentTarget.blur() } }}
      aria-label="Number of guests"
      style={{ width: `${Math.max(shown.length || (empty ? placeholder.length : 0), 1) + 0.6}ch` }}
      className="rounded-md bg-transparent p-0 text-left font-[inherit] tabular-nums text-inherit outline-none focus:bg-black/5 focus:ring-2 focus:ring-[#a81a3a]/30"
    />
  )

  const atMax = count >= max
  const displayLabel = count === 1 ? 'Guest' : 'Guests'

  return (
    <div
      id={id}
      className={cn(
        'relative flex h-14 w-full items-center rounded-2xl border pl-11 transition-colors',
        dark
          ? 'bg-transparent border-white/20'
          : count > min ? 'bg-[#ede8ff] border-[#c4b5fd]' : 'bg-[#fff7f0] border-[#f5d5e0]',
        label ? 'flex-col items-start justify-center gap-[3px] pr-4' : 'pr-4',
        className,
      )}

    >
      {/* icon */}
      <span className={cn('pointer-events-none absolute left-4 top-1/2 -translate-y-1/2', dark ? 'text-white/60' : 'text-[#a81a3a]')} aria-hidden="true">
        {icon}
      </span>

      {label ? (
        <>
          <span className="pointer-events-none text-[11px] font-bold uppercase tracking-[0.12em] text-black leading-none">
            {label}
          </span>
          <div className="flex w-full items-center gap-2">
            <span className="flex min-w-0 flex-1 items-center gap-[0.3em] whitespace-nowrap text-left text-base font-semibold tabular-nums text-[#7b1535]">
              {countInput} {displayLabel}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={decrement}
                disabled={count <= min}
                aria-label="Fewer guests"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ede8f8] text-[#5c1535] transition-colors hover:bg-[#ddd4f5] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Minus size={13} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={increment}
                aria-label="More guests"
                className={cn('flex h-7 w-7 items-center justify-center rounded-full bg-[#ede8f8] text-[#5c1535] transition-colors hover:bg-[#ddd4f5]', atMax && 'cursor-not-allowed opacity-30')}
              >
                <Plus size={13} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex w-full items-center gap-2">
          <span className={cn('flex min-w-0 flex-1 items-center gap-[0.3em] whitespace-nowrap text-left text-base tabular-nums',
            count === min ? 'font-medium' : 'font-semibold',
            dark
              ? 'text-white'
              : (count === min ? 'text-[#b0a0c8]' : 'text-[#7b1535]')
          )}>
            {countInput} {displayLabel}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={decrement}
              disabled={count <= min}
              aria-label="Fewer guests"
              className={cn('flex h-7 w-7 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-30',
                dark ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-[#ede8f8] text-[#5c1535] hover:bg-[#ddd4f5]'
              )}
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={increment}
              aria-label="More guests"
              className={cn('flex h-7 w-7 items-center justify-center rounded-full transition-colors',
                atMax ? 'cursor-not-allowed opacity-30' : '',
                dark ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-[#ede8f8] text-[#5c1535] hover:bg-[#ddd4f5]'
              )}
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
