import type { TestNotificationResult } from './api'

/** What a test notification reached, in words for the toast. */
export function describeTest({ push }: TestNotificationResult): string {
  if (!push) return 'It is in your bell. Push is not set up on the server.'
  if (!push.devices) return 'It is in your bell. Switch push on to get it on this device too.'
  return `It is in your bell and was pushed to ${push.sent} of ${push.devices} device${push.devices === 1 ? '' : 's'}.`
}
