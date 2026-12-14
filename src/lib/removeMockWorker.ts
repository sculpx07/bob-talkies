/*
 * The development mock API (MSW, public/mockServiceWorker.js) runs only when VITE_USE_MOCKS=true.
 * A browser that once opened a build with mocks on keeps that service worker registered, and it
 * then gets in the way of real requests (e.g. "Confirm booking" never reaching the server).
 * On a real build this removes it, and reloads once so the page is no longer under its control.
 */

const RELOADED = 'bob-mock-worker-removed'

export async function removeMockWorker(): Promise<void> {
  if (import.meta.env.VITE_USE_MOCKS === 'true' || !('serviceWorker' in navigator)) return
  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    const mocks = registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w?.scriptURL.endsWith('/mockServiceWorker.js')))
    if (!mocks.length) return
    await Promise.all(mocks.map((r) => r.unregister()))
    // still controlled by it until the next load: reload once (never in a loop)
    if (navigator.serviceWorker.controller?.scriptURL.endsWith('/mockServiceWorker.js') && !sessionStorage.getItem(RELOADED)) {
      sessionStorage.setItem(RELOADED, '1')
      window.location.reload()
    }
  } catch {
    // never block the app for this
  }
}
