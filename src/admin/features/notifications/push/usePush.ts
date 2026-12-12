import { useCallback, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentUser } from '@/admin/auth/AuthProvider'
import { api } from '@/admin/lib/api/client'
import { notificationKeys, useSendTestNotification } from '../api'
import { disablePush, enablePush, isPushOnHere, notificationPermission, pushSupport, type PushSupport } from './pushClient'

export type PushState =
  /** VITE_FIREBASE_* missing in the build, or FIREBASE_* missing on the server */
  | 'not-configured'
  /** old browser, or http:// */
  | 'unsupported'
  /** the person blocked notifications for this site in the browser */
  | 'blocked'
  | 'off'
  | 'on'

const pushStatusKey = [...notificationKeys.all, 'push'] as const

/** Whether the server can send push, and to how many of the person's devices. */
export function usePushServerStatus() {
  return useQuery({
    queryKey: pushStatusKey,
    queryFn: () => api.get<{ available: boolean; devices: number }>('/staff-notifications/push'),
    staleTime: 60_000,
  })
}

function stateFor(support: PushSupport, serverAvailable: boolean | undefined, userId: string): PushState {
  if (support === 'not-configured' || serverAvailable === false) return 'not-configured'
  if (support !== 'ok') return 'unsupported'
  if (notificationPermission() === 'denied') return 'blocked'
  return isPushOnHere(userId) ? 'on' : 'off'
}

/** Push notifications in this browser for the signed-in person: state, switch on / off, test. */
export function usePush() {
  const user = useCurrentUser()
  const qc = useQueryClient()
  const server = usePushServerStatus()
  const sendTest = useSendTestNotification()
  const [busy, setBusy] = useState<'enable' | 'disable' | 'test' | null>(null)
  // re-read the browser state after each action (permission and storage are not reactive)
  const [, setVersion] = useState(0)
  const state = stateFor(pushSupport(), server.data?.available, user.id)

  const run = useCallback(async <T,>(kind: 'enable' | 'disable' | 'test', fn: () => Promise<T>): Promise<T> => {
    setBusy(kind)
    try {
      return await fn()
    } finally {
      setBusy(null)
      setVersion((v) => v + 1)
      qc.invalidateQueries({ queryKey: pushStatusKey })
    }
  }, [qc])

  return {
    state,
    busy,
    devices: server.data?.devices ?? 0,
    loading: server.isPending,
    enable: () => run('enable', () => enablePush(user.id)),
    disable: () => run('disable', disablePush),
    /** an example notification to yourself: bell + push */
    test: () => run('test', () => sendTest.mutateAsync(undefined)),
  }
}
