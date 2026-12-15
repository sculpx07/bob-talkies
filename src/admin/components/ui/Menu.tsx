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
            className="z-50 min-w-[8.5rem] rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgba(20,19,24,0.04),0_20px_44px_-14px_rgba(15,23,43,0.28)] data-[state=open]:animate-fade-in dark:bg-[#12172a] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_24px_56px_-16px_rgba(0,0,0,0.7)]"
          >
            {header && <div className="mb-1.5 rounded-xl bg-[#f6f7fb] px-3 py-2.5 dark:bg-[#181e34]">{header}</div>}
            <div role="menu">
              {items.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => { setOpen(false); item.onSelect() }}
                  className={cn(
                    'focus-ring group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                    item.danger
                      ? 'text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300'
                      : 'text-violet-700 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-200',
                  )}
                >
                  {item.icon && (
                    <span className={cn('flex shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4', item.danger ? 'text-red-500 dark:text-red-400' : 'text-violet-600 dark:text-violet-300')}>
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
