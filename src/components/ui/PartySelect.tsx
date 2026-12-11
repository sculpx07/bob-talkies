import type { ReactNode } from 'react'
import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export interface PartySelectOption {
  value: string
  label: string
  /** heading of the section it is listed under; options with the same group must be next to each other */
  group?: string
}

/** Consecutive options with the same group, in order (one untitled section when none has a group). */
function sectionsOf(options: PartySelectOption[]) {
  const sections: Array<{ title?: string; options: PartySelectOption[] }> = []
  for (const o of options) {
    const last = sections[sections.length - 1]
    if (last && last.title === o.group) last.options.push(o)
    else sections.push({ title: o.group, options: [o] })
  }
  return sections
}

interface PartySelectProps {
  id: string
  value: string
  onValueChange: (value: string) => void
  options: PartySelectOption[]
  placeholder: string
  icon: ReactNode
  className?: string
  /** When set, renders a small label above the value (compact bar mode) */
  label?: string
  disabled?: boolean
  dark?: boolean
}

/** Custom dropdown with the same look everywhere (replaces the browser's native <select> list). */
export function PartySelect({ id, value, onValueChange, options, placeholder, icon, className, label, disabled, dark }: PartySelectProps) {
  return (
    <Select.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <Select.Trigger
        id={id}
        className={cn(
          'group relative flex h-14 w-full items-center rounded-2xl border pl-11 pr-10 text-left text-base font-semibold outline-none transition-colors',
          label && 'flex-col items-start justify-center gap-px',
          dark
            ? cn('border-white/30 text-white', value ? 'bg-white/15' : 'bg-white/10', 'data-[placeholder]:text-white/60')
            : cn('border-[#f5d5e0] text-[#160730]', value ? 'bg-[#ede8ff] border-[#c4b5fd]' : 'bg-[#fff7f0]', 'data-[placeholder]:text-[#7d4555]'),
          disabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#a81a3a]" aria-hidden="true">
          {icon}
        </span>
        {label && (
          <span className="pointer-events-none text-[11px] font-bold uppercase tracking-[0.12em] text-black leading-none">
            {label}
          </span>
        )}
        <Select.Value placeholder={placeholder} className="data-[placeholder]:text-[#b0a0c8]" />
        <Select.Icon className={cn('pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 transition-transform group-data-[state=open]:rotate-180', dark ? 'text-white/60' : 'text-[#7d4555]')}>
          <ChevronDown size={15} />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={8}
          side="bottom"
          avoidCollisions
          collisionPadding={{ top: 80 }}
          className="z-[200] w-[var(--radix-select-trigger-width)] min-w-[200px] overflow-hidden rounded-2xl border border-[#f5d5e0] bg-white shadow-[0_24px_50px_rgba(107,35,152,0.22)] data-[state=open]:animate-fade-in"
        >
          {/* top scroll shadow */}
          <Select.ScrollUpButton className="flex h-7 cursor-default items-center justify-center bg-white text-[#8b1a3a]">
            ▲
          </Select.ScrollUpButton>

          <Select.Viewport
            className="max-h-[280px] overflow-y-auto p-1.5 [scrollbar-color:#e9b4c8_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#e9b4c8] [&::-webkit-scrollbar-track]:bg-transparent"
          >
            {sectionsOf(options).map((section, si) => (
              <Select.Group key={section.title ?? si}>
                {section.title && (
                  <Select.Label className="px-3.5 pb-1 pt-2.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#a06a7c]">
                    {section.title}
                  </Select.Label>
                )}
                {section.options.map((o) => (
                  <Select.Item
                    key={o.value}
                    value={o.value}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#5c1535] outline-none transition-colors data-[highlighted]:bg-[#f6e6ef] data-[state=checked]:bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] data-[state=checked]:text-white"
                  >
                    <Select.ItemText>{o.label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check size={16} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Group>
            ))}
          </Select.Viewport>

          {/* bottom scroll shadow */}
          <Select.ScrollDownButton className="flex h-7 cursor-default items-center justify-center bg-gradient-to-t from-white to-transparent text-[#8b1a3a]">
            ▼
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
