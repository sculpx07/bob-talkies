import { withBrand } from '@/lib/pageTitle'

/** "34 / 70 characters" under a title or description field; amber once it is close to the limit. */
export function CharCount({ value, max }: { value: string | undefined; max: number }) {
  const n = (value ?? '').trim().length
  return <span className={n > max * 0.9 ? 'text-amber-600' : undefined}>{n} / {max} characters</span>
}

/**
 * Roughly how the page will look in Google results. Empty fields show the text the
 * website makes by itself (`fallbackTitle` / `fallbackDescription`).
 */
export function SeoPreview({ path, title, description, fallbackTitle, fallbackDescription }: {
  /** e.g. /theatres/delight */
  path: string
  title?: string
  description?: string
  fallbackTitle: string
  fallbackDescription: string
}) {
  const shownTitle = withBrand(title?.trim() || fallbackTitle)
  const shownDescription = description?.trim() || fallbackDescription
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3" aria-label="Search result preview">
      <p className="text-xs text-slate-500">bobtalkies.com{path}</p>
      <p className="truncate text-base text-[#1a0dab]">{shownTitle}</p>
      <p className="line-clamp-2 text-xs text-slate-600">{shownDescription || 'No description yet.'}</p>
    </div>
  )
}
