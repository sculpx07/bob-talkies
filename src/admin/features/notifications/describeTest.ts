import type { TestNotificationResult } from './api'

/** What a test notification reached, in words for the toast. */
export function describeTest({ push, whatsapp }: TestNotificationResult): string {
  const bell = !push
    ? 'It is in your bell. Push is not set up on the server.'
    : !push.devices
      ? 'It is in your bell. Switch push on to get it on this device too.'
      : `It is in your bell and was pushed to ${push.sent} of ${push.devices} device${push.devices === 1 ? '' : 's'}.`
  return `${bell} ${describeWhatsapp(whatsapp)}`.trim()
}

function describeWhatsapp(w: TestNotificationResult['whatsapp']): string {
  if (!w) return ''
  if (w.status === 'sent' || w.status === 'sending') return 'WhatsApp: sent.'
  if (w.status === 'skipped') return `WhatsApp: not sent (${w.reason}).`
  return `WhatsApp: failed${w.reason ? ` (${w.reason})` : ''}; it will be retried.`
}
