import { useState, type ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { cn } from '@/admin/lib/utils/cn'

export interface MenuItem {
  label: ReactNode
  icon?: ReactNode
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}

/**
 * Small action menu (row actions, user menu).
 *   <Menu trigger={<IconButton label="Actions"><MoreHorizontal/></IconButton>} items={[...]} />
 */
export function Menu({ trigger, items, header, align = 'end' }: {
  trigger: ReactNode
  items: MenuItem[]
  header?: ReactNode
  align?: 'start' | 'end'
}) {
  const [open, setOpen] = useState(false)
  return (
    // clicks on the trigger or the menu must not reach a clickable table row behind it
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align={align}
            sideOffset={6}
            className="z-50 min-w-[15rem] rounded-2xl border border-zinc-200/70 bg-white p-2 shadow-[0_24px_56px_-16px_rgba(15,23,43,0.28)] data-[state=open]:animate-fade-in dark:border-white/10 dark:bg-[#12172a] dark:shadow-[0_24px_56px_-16px_rgba(0,0,0,0.7)]"
          >
            {header && <div className="mb-1.5 rounded-xl bg-[#f6f7fb] px-3 py-2.5 dark:bg-[#181e34]">{header}</div>}
            <div role="menu" className="space-y-0.5">
              {items.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => { setOpen(false); item.onSelect() }}
                  className={cn(
                    'focus-ring group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm font-medium transition-colors disabled:opacity-50',
                    item.danger
                      ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10'
                      : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white',
                  )}
                >
                  {item.icon && (
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors [&>svg]:h-4 [&>svg]:w-4',
                        item.danger
                          ? 'bg-red-50 text-red-600 group-hover:bg-white dark:bg-red-500/15 dark:text-red-400 dark:group-hover:bg-red-500/20'
                          : 'bg-zinc-100 text-slate-500 group-hover:bg-white group-hover:text-violet-700 dark:bg-white/[0.06] dark:text-slate-400 dark:group-hover:bg-violet-500/20 dark:group-hover:text-violet-300',
                      )}
                    >
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                </button>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  )
}
