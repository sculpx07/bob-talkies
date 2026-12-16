import { useState } from 'react'
import { AlertTriangle, Check, Copy, ShieldCheck } from 'lucide-react'
import { Button } from '@/admin/components/ui'
import { formatDateTime } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'
import type { LastCheck } from './types'

/** Read-only value with a Copy button (webhook URLs, generated secrets). */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-slate-200">{value}</code>
      <Button
        size="sm"
        variant="secondary"
        aria-label={`Copy ${label}`}
        leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* selectable anyway */ }
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  )
}

/** Result of the last "Test connection". */
export function LastCheckLine({ check }: { check: LastCheck | null }) {
  if (!check) return null
  return (
    <p className={cn('flex items-center gap-2 text-sm', check.ok ? 'text-emerald-700' : 'text-red-600')}>
      {check.ok ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
      {check.message} <span className="text-xs text-slate-500">· {formatDateTime(check.at)}</span>
    </p>
  )
}

/** Shown when the server has no SETTINGS_ENCRYPTION_KEY. */
export function NoSecretsWarning() {
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> The server cannot store secrets yet: SETTINGS_ENCRYPTION_KEY is not set on it.
    </p>
  )
}

/** Hint under a write-only secret field. */
export const secretHint = (set: boolean, hint: string) => (set ? `Saved (${hint}). Leave empty to keep it.` : 'Not set')
