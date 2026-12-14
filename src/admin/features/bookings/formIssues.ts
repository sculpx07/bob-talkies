import type { FieldErrors, FieldValues } from 'react-hook-form'

/*
 * When a form's own checks fail, react-hook-form does not call the submit handler at all. If the
 * failing field is hidden or shows no message, the button seems to "do nothing". These turn every
 * failing field into a line to show and to log, so that can never be silent.
 */

/** Every failing field as "path: message", nested fields included (e.g. "discount.amount: …"). */
export function formIssues(errors: FieldErrors<FieldValues>, prefix = ''): string[] {
  const out: string[] = []
  for (const [key, value] of Object.entries(errors ?? {})) {
    if (!value || typeof value !== 'object') continue
    const path = prefix ? `${prefix}.${key}` : key
    const message = (value as { message?: unknown }).message
    if (typeof message === 'string' && message) out.push(`${path}: ${message}`)
    else out.push(...formIssues(value as FieldErrors<FieldValues>, path))
  }
  return out
}

/** Logs to the browser console under a fixed tag, so support can ask for it (F12 → Console). */
export function logForm(tag: string, event: string, details?: unknown) {
  console.info(`[${tag}] ${event}`, details ?? '')
}
