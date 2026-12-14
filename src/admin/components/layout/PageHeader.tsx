import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/** Title row at the top of every page; also sets the browser tab title. */
export function PageHeader({ title, description, actions, back }: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** link shown above the title, e.g. { to: '/theatres', label: 'Theatres' } */
  back?: { to: string; label: string }
}) {
  useEffect(() => {
    document.title = `${title} · BOB Talkies Admin`
  }, [title])

  return (
    <div className="mb-6">
      <div>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172b] sm:text-[1.75rem] dark:text-white">{title}</h1>
            {description && <p className="mt-1 max-w-3xl text-sm text-[#62748e] dark:text-slate-400">{description}</p>}
          </div>
          {(actions || back) && (
            <div className="flex flex-wrap items-center gap-2 [&_button:not([aria-haspopup=listbox])]:h-11 [&_button:not([aria-haspopup=listbox])]:rounded-full [&_button:not([aria-label]):not([aria-haspopup=listbox])]:px-5 [&_button:not([aria-haspopup=listbox])]:font-semibold [&_button:not([aria-haspopup=listbox])]:shadow-[0_10px_22px_-10px_rgba(109,40,217,0.6)] dark:[&_button:not([aria-haspopup=listbox])]:shadow-none [&_button[aria-label]:not([aria-haspopup=listbox])]:w-11 [&_a]:rounded-full [&_a]:outline-none">
              {back && (
                <Link to={back.to} title={back.label} aria-label={`Back to ${back.label}`} className="focus-ring inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-slate-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.12)] transition-colors hover:bg-zinc-50 dark:bg-[#181e34] dark:text-slate-200 dark:shadow-none dark:hover:bg-[#222a46]">
                  <ChevronLeft className="h-4 w-4" /> Back
                </Link>
              )}
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
