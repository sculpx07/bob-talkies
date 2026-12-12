const read = (value: string | undefined) => (value ?? '').trim()

/** Firebase web app, for push notifications (all empty = push is off). */
const firebase = {
  apiKey: read(import.meta.env.VITE_FIREBASE_API_KEY),
  projectId: read(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  messagingSenderId: read(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: read(import.meta.env.VITE_FIREBASE_APP_ID),
  /** Cloud Messaging → Web Push certificates → key pair */
  vapidKey: read(import.meta.env.VITE_FIREBASE_VAPID_KEY),
}

/** Admin app settings from Vite env (.env). */
export const env = {
  /** bob-admin backend, e.g. http://localhost:5000/api/v1 */
  apiUrl: (import.meta.env.VITE_ADMIN_API_URL ?? 'http://localhost:5000/api/v1').replace(/\/+$/, ''),
  /** Customer site, linked from the top bar. */
  siteUrl: '/',
  firebase,
  /** true when every Firebase value needed for push is set */
  pushConfigured: Object.values(firebase).every(Boolean),
} as const
