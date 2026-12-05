import type { TheatreAdvance } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'

/*
 * Advance paid online to confirm a booking. Each theatre has its own rule
 * (Admin → Theatres → Advance payment); the backend quote is what is charged,
 * these helpers only show it before a quote exists.
 */

/** The theatre's rule, or the general percentage from Settings when the theatre has none. */
export const advanceRuleOf = (advance: TheatreAdvance | undefined, settingsPercent: number | undefined): TheatreAdvance | null =>
  advance ?? (settingsPercent ? { type: 'percent', percent: settingsPercent } : null)

/** Advance on an amount (integer paise). A fixed amount never exceeds it. */
export function advanceOn(rule: TheatreAdvance | null, amountPaise: number): number {
  if (!rule) return 0
  return rule.type === 'fixed' ? Math.min(rule.amountPaise, amountPaise) : Math.round((amountPaise * rule.percent) / 100)
}

/** "30%" for a percentage, '' for a fixed amount (its rupee value is shown anyway). */
export const advancePercentText = (rule: { type: 'percent' | 'fixed'; percent?: number | null } | null | undefined) =>
  rule?.type === 'percent' && rule.percent ? `${rule.percent}%` : ''

/** For theatre pages: "30% of the total" or "₹1,500". */
export const advanceSummary = (rule: TheatreAdvance) =>
  rule.type === 'fixed' ? formatINR(rule.amountPaise) : `${rule.percent}% of the total`
