import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, ExternalLink, LogOut, Menu as MenuIcon, Moon, Sun, UserRound } from 'lucide-react'
import { useAuth, useCurrentUser } from '@/admin/auth/AuthProvider'
import { Badge, IconButton, Menu } from '@/admin/components/ui'
import { env } from '@/admin/config/env'
import { NotificationBell } from '@/admin/features/notifications'

const THEME_KEY = 'bob_admin_theme'
const initials = (name: string) => name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()

export function Topbar({ onOpenNav }: { onOpenNav: () => void }) {
  const user = useCurrentUser()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
    } catch {
      // ignore storage failures
    }
  }, [dark])

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200/75 bg-white/85 px-4 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0e1222]/90 sm:px-6 lg:px-8">
      <IconButton label="Open menu" className="lg:hidden" onClick={onOpenNav}>
        <MenuIcon className="h-5 w-5" />
      </IconButton>

      <div className="flex-1" />

      <a
        href={env.siteUrl}
        target="_blank"
        rel="noreferrer"
        className="focus-ring hidden items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-white hover:text-[#0f172b] dark:border-white/10 dark:bg-[#181e34] dark:text-slate-300 dark:hover:bg-[#202845] dark:hover:text-white sm:inline-flex"
      >
        View website <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
      </a>

      <div className="flex items-center gap-2">
        <NotificationBell />
        <IconButton
          label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setDark((prev) => !prev)}
          className="rounded-full bg-[#f1f3f8] text-[#475569] hover:bg-[#e7eaf2] hover:text-[#334155] dark:bg-[#181e34] dark:text-slate-200 dark:ring-1 dark:ring-white/10 dark:hover:bg-[#222a46]"
        >
          {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </IconButton>
      </div>

      <Menu
        header={
          <div className="text-sm">
            <p className="font-medium text-[#0f172b]">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
        }
        items={[
          { label: 'My account', icon: <UserRound />, onSelect: () => navigate('/account') },
          { label: 'Notifications', icon: <Bell />, onSelect: () => navigate('/notifications') },
          {
            label: 'Sign out',
            icon: <LogOut />,
            danger: true,
            onSelect: async () => {
              await signOut()
              navigate('/login', { replace: true })
            },
          },
        ]}
        trigger={
          <button type="button" className="focus-ring flex items-center gap-2.5 rounded-lg py-1 pl-1.5 pr-2 transition-colors hover:bg-zinc-100/80">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-700 text-xs font-semibold tracking-wide text-white ring-2 ring-violet-100">
              {initials(user.name)}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[13px] font-semibold text-[#0f172b]">{user.name}</span>
              <span className="block text-[11.5px] text-zinc-500">{user.role.displayName}</span>
            </span>
            {user.role.isSystem && <Badge tone="brand" className="hidden md:inline-flex">Super admin</Badge>}
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          </button>
        }
      />
    </header>
  )
}
