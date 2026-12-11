import { z } from 'zod'
import { useAllOccasionsQuery } from '@/features/catalog/api'

/*
 * Names asked for when booking a celebration, e.g. the birthday person or the bride
 * (Admin → Website content → Celebrations → "Names to ask"). Each name is printed on the
 * decoration, so it is short. Same rules as bob-admin constants/content.js.
 */

export const NAME_MAX = 8

/** letters of any language (with their vowel signs, as in Telugu or Hindi), single spaces between words */
const NAME_RE = /^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+)*$/u

/** "  Priya   Rao " -> "Priya Rao" */
export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ')

/** The problem with one name, or null when it is fine. */
export function nameError(name: string): string | null {
  const v = tidyName(name)
  if (!v) return 'Please enter a name'
  if (v.length > NAME_MAX) return `At most ${NAME_MAX} characters`
  if (!NAME_RE.test(v)) return 'Letters only'
  return null
}

/** One name per label, checked in order (for a react-hook-form schema). Optional names may be left empty. */
export const namesSchema = (labels: string[], required = true) =>
  z.array(z.string()).superRefine((names, ctx) => {
    labels.forEach((_, i) => {
      if (!required && !tidyName(names[i] ?? '')) return
      const message = nameError(names[i] ?? '')
      if (message) ctx.addIssue({ code: 'custom', path: [i], message })
    })
  })

/**
 * The labels the chosen occasion asks for, and whether they must be filled. While the celebrations load, `loading` is true;
 * an occasion that is not in the list asks one name (the backend does the same).
 */
export function useNameFields(occasion: string | null | undefined): { labels: string[]; required: boolean; loading: boolean } {
  const { data, isLoading } = useAllOccasionsQuery()
  if (isLoading) return { labels: [], required: true, loading: true }
  const celebration = data?.find((c) => c.slug === occasion)
  return { labels: celebration?.nameFields ?? ['Name'], required: celebration?.nameRequired !== false, loading: false }
}

/** "Birthday person: Priya" lines, for summaries and the unfinished-booking lead. */
export const describeNames = (labels: string[], names: string[]) =>
  labels.map((label, i) => tidyName(names[i] ?? '') && `${label}: ${tidyName(names[i])}`).filter(Boolean).join('\n')
