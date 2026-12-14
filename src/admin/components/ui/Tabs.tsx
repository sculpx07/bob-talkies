import type { ReactNode } from 'react'
import * as RadixTabs from '@radix-ui/react-tabs'
import { cn } from '@/admin/lib/utils/cn'

export interface TabItem {
  value: string
  label: ReactNode
  /** small count shown next to the label */
  count?: number
  content: ReactNode
}

/** Underlined tabs. Controlled when `value` is given, otherwise starts on the first tab. */
export function Tabs({ items, value, onValueChange, className, actions }: {
  items: TabItem[]
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  /** shown at the right end of the tab row */
  actions?: ReactNode
}) {
  return (
    <RadixTabs.Root value={value} defaultValue={value ? undefined : items[0]?.value} onValueChange={onValueChange} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
      <RadixTabs.List className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-zinc-100/70 p-1.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-0">
        {items.map((tab) => (
          <RadixTabs.Trigger
            key={tab.value}
            value={tab.value}
            className={cn(
              'focus-ring inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-slate-600 transition-colors dark:text-slate-200',
              'hover:text-violet-700 dark:hover:text-white',
              'data-[state=active]:bg-white data-[state=active]:text-violet-700 data-[state=active]:shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)]',
              'dark:data-[state=active]:bg-[#2a3354] dark:data-[state=active]:text-white dark:data-[state=active]:shadow-none',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-100 px-1 text-[11px] font-bold leading-none tabular-nums text-violet-700 dark:bg-violet-500/25 dark:text-violet-200">{tab.count}</span>
            )}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {actions}
      </div>
      {items.map((tab) => (
        <RadixTabs.Content key={tab.value} value={tab.value} className="pt-5 focus:outline-none">
          {tab.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  )
}
