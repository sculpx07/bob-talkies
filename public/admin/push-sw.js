/*
 * BOB Talkies admin: push notifications (Firebase Cloud Messaging, data-only messages).
 *
 * Registered by the admin panel (src/admin/features/notifications/push) with the scope
 * /admin/push/, so it controls no page at all: it never touches requests of the website or
 * the admin panel, and cannot clash with any other service worker.
 *
 *   push              admin tab open and in front -> the tab shows it (bell + toast)
 *                     otherwise                    -> a system notification
 *   notificationclick focuses an open admin tab (and opens the notification there), or opens one
 */

const ADMIN = '/admin'
const ICON = '/favicon.png'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

/** FCM wraps data messages as { data: {...}, from, ... }. */
function readPayload(event) {
  try {
    const json = event.data ? event.data.json() : {}
    return json.data || json
  } catch {
    return { title: 'BOB Talkies', body: event.data ? event.data.text() : '' }
  }
}

const adminWindows = () =>
  self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((list) => list.filter((c) => new URL(c.url).pathname.startsWith(ADMIN)))

const targetUrl = (n) => {
  const url = new URL(ADMIN + (n.link || '/notifications'), self.location.origin)
  if (n.id) url.searchParams.set('notification', n.id)
  return url.href
}

self.addEventListener('push', (event) => {
  const n = readPayload(event)
  event.waitUntil(
    adminWindows().then((windows) => {
      // every open admin tab refreshes its bell
      windows.forEach((c) => c.postMessage({ source: 'bob-push', type: 'notification', notification: n }))
      // the person is looking at the admin panel: the tab shows it, no system popup
      if (windows.some((c) => c.visibilityState === 'visible' && c.focused)) return undefined
      return self.registration.showNotification(n.title || 'BOB Talkies', {
        body: n.body || '',
        tag: n.tag || n.id || undefined,
        icon: ICON,
        badge: ICON,
        requireInteraction: n.level === 'critical',
        data: { url: targetUrl(n), notification: n },
      })
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { url, notification } = event.notification.data || {}
  event.waitUntil(
    adminWindows().then((windows) => {
      const tab = windows[0]
      if (tab) {
        // the tab opens it itself (it is not controlled by this worker, so it is told, not navigated)
        tab.postMessage({ source: 'bob-push', type: 'open', notification })
        return tab.focus()
      }
      return self.clients.openWindow(url || ADMIN)
    }),
  )
})
