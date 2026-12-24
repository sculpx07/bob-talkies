import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '@/lib/api/client'

/** How long to wait for the server before giving up and opening the home page. */
const WAIT_MS = 6000

/**
 * /q/<code>: a tracking link or QR code made in Admin → Campaigns. The server counts the
 * opening and says where to go. The destination is loaded as a fresh page, so its UTM tags
 * are read the same way as on any tagged link.
 */
export default function TrackingLinkPage() {
  const { code = '' } = useParams()

  useEffect(() => {
    let done = false
    const go = (path: string) => {
      if (done) return
      done = true
      window.location.replace(path)
    }
    const timer = window.setTimeout(() => go('/'), WAIT_MS)
    // once per page load: React's strict mode runs effects twice while developing
    opening[code] ??= api.post<{ path: string }>(`/track/link/${encodeURIComponent(code)}`, {})
    opening[code].then((r) => go(r.path), () => go('/'))
    return () => window.clearTimeout(timer)
  }, [code])

  return <p role="status" className="flex min-h-screen items-center justify-center text-sm opacity-70">Opening BOB Talkies…</p>
}

const opening: Record<string, Promise<{ path: string }> | undefined> = {}
