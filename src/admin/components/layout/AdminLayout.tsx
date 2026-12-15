import { Suspense, useEffect, useState } from 'react'
import { ChevronsLeft } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Drawer, LoadingBlock } from '@/admin/components/ui'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { PushListener } from '@/admin/features/notifications'

/** Shell for signed-in pages: sidebar (drawer on mobile), top bar and the page. */
export function AdminLayout() {
  const nav = useDisclosure()
  const { pathname } = useLocation()
  const calm = useReducedMotion()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('admin.sidebar.collapsed') === '1')
  const toggle = () => setCollapsed((c) => { localStorage.setItem('admin.sidebar.collapsed', c ? '0' : '1'); return !c })

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F6F7FB] dark:bg-[#090b16]">
      <PushListener />
      <aside className={cn('fixed inset-y-0 left-0 z-40 hidden border-r border-zinc-200/80 bg-white transition-[width] duration-300 ease-out dark:border-white/[0.07] dark:bg-[#0e1222] lg:block', collapsed ? 'w-[4.75rem]' : 'w-64')}>
        <Sidebar collapsed={collapsed} />
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand the menu' : 'Collapse the menu'}
          title={collapsed ? 'Expand the menu' : 'Collapse the menu'}
          className="focus-ring absolute -right-3.5 top-[3.4rem] z-50 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-500 shadow-[0_2px_8px_rgba(20,19,24,0.18)] ring-1 ring-zinc-200/80 transition-colors hover:text-violet-700 dark:bg-[#181e34] dark:text-slate-300 dark:ring-white/10"
        >
          <ChevronsLeft className={cn('h-4 w-4 transition-transform duration-300', collapsed && 'rotate-180')} />
        </button>
      </aside>

      <Drawer open={nav.isOpen} onOpenChange={nav.setOpen} title="Menu" side="left" className="w-64">
        <Sidebar onNavigate={nav.close} />
      </Drawer>

      <div className={cn('flex min-h-screen min-w-0 flex-col overflow-x-clip transition-[padding] duration-300 ease-out', collapsed ? 'lg:pl-[4.75rem]' : 'lg:pl-64')}>
        <Topbar onOpenNav={nav.open} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[84rem]">
            {/* each page fades and rises in when you pick a menu item */}
            <motion.div
              key={pathname}
              initial={calm ? false : { opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <Suspense fallback={<LoadingBlock />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  )
}
