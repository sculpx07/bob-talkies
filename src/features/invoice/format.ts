// Formatting for the invoice. Self-contained so the customer site and the admin panel print the same.

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

/** 179900 -> "1,799" (table cells: the column heading says ₹) */
export const formatAmount = (paise: number) => amount.format(paise / 100)

/** 579700 -> "₹ 5,797"; -20000 -> "− ₹ 200" */
export const formatRupees = (paise: number) => `${paise < 0 ? '− ' : ''}₹ ${amount.format(Math.abs(paise) / 100)}`

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2025-07-01" -> "01 Jul 2025" */
export function formatDay(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return y && m && d ? `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}` : date
}

/** ISO date-time -> "01 Aug 2025" in India time */
export function formatIssued(iso: string | null) {
  if (!iso) return ''
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso))
  return formatDay(day)
}

/** ISO date-time -> "28 Dec 2026, 6:59 PM" in India time */
export function formatUpdated(iso: string) {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  return `${formatIssued(iso)}, ${formatClock(time)}`
}

/** "18:00" -> "6:00 PM"; "00:30" -> "12:30 AM" */
export function formatClock(time: string) {
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return time
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** "9876543210" -> "+91 98765 43210" (anything else unchanged) */
export function formatMobile(mobile: string) {
  const digits = mobile.replace(/\D/g, '')
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return local.length === 10 ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : mobile
}

/** "BT/2025/0708" -> "Invoice BT-2025-0708" (after changes "… Updated 2"): the file name the browser suggests when saving as PDF */
export const invoiceFileTitle = (number: string | null, bookingNumber: string, revision = 0) =>
  `Invoice ${(number ?? bookingNumber).replace(/[/\\]/g, '-')}${revision ? ` Updated ${revision}` : ''}`
