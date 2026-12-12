import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useCurrentUser } from '@/admin/auth/AuthProvider'
import { onBeforeSignOut } from '@/admin/auth/signOutHooks'
import { useToast } from '@/admin/components/ui'
import { refreshNotifications, useMarkRead } from '../api'
import { disablePush, pushSupport, syncPush } from './pushClient'

interface PushNotification {
  id?: string
  title?: string
  body?: string
  link?: string
}

type WorkerMessage = { source: 'bob-push'; type: 'notification' | 'open'; notification: PushNotification }

const isWorkerMessage = (data: unknown): data is WorkerMessage =>
  typeof data === 'object' && data !== null && (data as WorkerMessage).source === 'bob-push'

/**
 * Mounted once in the admin layout. Renders nothing.
 *   - keeps this browser's push token current, and drops it before signing out
 *   - a push while the panel is in front: the bell refreshes and a toast shows it
 *   - a push notification clicked: opens it here and marks it read
 */
export function PushListener() {
  const user = useCurrentUser()
  const qc = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const { mutate: markRead } = useMarkRead()
  const [params, setParams] = useSearchParams()
  const supported = pushSupport() === 'ok'

  // token upkeep for this person, and no pushes for them after they sign out here
  useEffect(() => {
    if (!supported) return undefined
    syncPush(user.id).catch((err) => console.warn('[push] sync failed:', err))
    return onBeforeSignOut(disablePush)
  }, [supported, user.id])

  // messages from the service worker
  useEffect(() => {
    if (!supported) return undefined
    const onMessage = (event: MessageEvent) => {
      if (!isWorkerMessage(event.data)) return
      const n = event.data.notification
      refreshNotifications(qc)
      if (event.data.type === 'open') {
        if (n.id) markRead(n.id)
        navigate(n.link || '/notifications')
      } else if (document.visibilityState === 'visible' && document.hasFocus() && n.title) {
        toast.info(n.title, n.body)
      }
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [supported, qc, toast, navigate, markRead])

  // a push notification opened the panel in a new tab: /admin/<link>?notification=<id>
  const openedId = params.get('notification')
  useEffect(() => {
    if (!openedId) return
    markRead(openedId)
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('notification')
      return next
    }, { replace: true })
  }, [openedId]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
