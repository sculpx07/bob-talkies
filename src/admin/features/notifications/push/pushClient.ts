import { env } from '@/admin/config/env'
import { api } from '@/admin/lib/api/client'

/*
 * This browser's push subscription, framework-free.
 *
 *   enablePush()   asks permission, starts the service worker, gets the FCM token, saves it
 *   disablePush()  removes the token from the server and from Firebase
 *   syncPush()     on every load: keeps the token current (tokens rotate) and the device
 *                  remembered; drops a token left by another person signed in before
 *
 * Firebase is imported on demand, so it never weighs on the admin panel's first load.
 * The service worker (public/admin/push-sw.js) has the scope /admin/push/: it controls no page.
 */

const SW_URL = '/admin/push-sw.js'
const SW_SCOPE = '/admin/push/'
const STORAGE_KEY = 'bob-admin-push'
const DEVICES = '/staff-notifications/push/devices'

export type PushSupport = 'ok' | 'not-configured' | 'unsupported' | 'insecure'

/** Whether push can work here at all (before asking the person anything). */
export function pushSupport(): PushSupport {
  if (!env.pushConfigured) return 'not-configured'
  if (typeof window === 'undefined' || !window.isSecureContext) return 'insecure'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  return 'ok'
}

export const notificationPermission = (): NotificationPermission =>
  typeof Notification === 'undefined' ? 'denied' : Notification.permission

// ---------------------------------------------------------------- what this browser remembers

interface Stored { userId: string; token: string }

function readStored(): Stored | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return v?.userId && v?.token ? v : null
  } catch {
    return null
  }
}
const writeStored = (v: Stored | null) => (v ? localStorage.setItem(STORAGE_KEY, JSON.stringify(v)) : localStorage.removeItem(STORAGE_KEY))

/** True when this browser receives the given person's push notifications. */
export const isPushOnHere = (userId: string) => readStored()?.userId === userId && notificationPermission() === 'granted'

// ---------------------------------------------------------------- Firebase (loaded on demand)

async function messaging() {
  const [{ initializeApp, getApps, getApp }, fcm] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  if (!(await fcm.isSupported())) throw new Error('This browser does not support push notifications.')
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: env.firebase.apiKey,
    projectId: env.firebase.projectId,
    messagingSenderId: env.firebase.messagingSenderId,
    appId: env.firebase.appId,
  })
  return { fcm, instance: fcm.getMessaging(app) }
}

/** The service worker, registered and active (getToken needs an active one). */
async function serviceWorker(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE })
  if (reg.active) return reg
  const worker = reg.installing ?? reg.waiting
  if (!worker) return reg
  await new Promise<void>((resolve) => {
    const done = () => { if (worker.state === 'activated') { worker.removeEventListener('statechange', done); resolve() } }
    worker.addEventListener('statechange', done)
    done()
  })
  return reg
}

async function currentToken(): Promise<string> {
  const [{ fcm, instance }, reg] = await Promise.all([messaging(), serviceWorker()])
  return fcm.getToken(instance, { vapidKey: env.firebase.vapidKey, serviceWorkerRegistration: reg })
}

async function dropFirebaseToken() {
  try {
    const { fcm, instance } = await messaging()
    await fcm.deleteToken(instance)
  } catch { /* already gone */ }
}

/** "Edge on Windows" */
function deviceLabel(): string {
  const ua = navigator.userAgent
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : ''
  return os ? `${browser} on ${os}` : browser
}

const saveDevice = (token: string) => api.post(DEVICES, { token, platform: 'web', label: deviceLabel() })

// ---------------------------------------------------------------- the three actions

/** Switches push on in this browser for `userId`. Throws with a readable message. */
export async function enablePush(userId: string): Promise<void> {
  const support = pushSupport()
  if (support === 'not-configured') throw new Error('Push notifications are not set up for this website yet.')
  if (support !== 'ok') throw new Error('This browser cannot receive push notifications. Use Chrome, Edge or Firefox over https.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error(permission === 'denied'
      ? 'Notifications are blocked for this site. Allow them in the browser’s site settings, then try again.'
      : 'Notifications were not allowed.')
  }
  const token = await currentToken()
  await saveDevice(token)
  writeStored({ userId, token })
}

/** Switches push off in this browser. Safe to call when it is already off. */
export async function disablePush(): Promise<void> {
  const stored = readStored()
  if (!stored) return // never on in this browser: nothing to undo (and Firebase is not loaded)
  writeStored(null)
  await api.delete(DEVICES, { token: stored.token }).catch(() => { /* forgotten by the server later */ })
  await dropFirebaseToken()
}

/**
 * On each load, for the signed-in person: a token from someone else is dropped; this person's
 * token is refreshed (Firebase may have rotated it) and the device kept alive on the server.
 */
export async function syncPush(userId: string): Promise<void> {
  const stored = readStored()
  if (!stored) return
  if (stored.userId !== userId || notificationPermission() !== 'granted' || pushSupport() !== 'ok') {
    writeStored(null)
    await dropFirebaseToken()
    return
  }
  const token = await currentToken()
  await saveDevice(token)
  if (token !== stored.token) writeStored({ userId, token })
}

