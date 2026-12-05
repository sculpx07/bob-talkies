import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getConsent, getChoice, saveChoice, setConsentRules, type ConsentState } from '@/features/tracking/consent'
import { anonymousId } from '@/features/tracking/attribution'
import { useSiteConfig } from '@/features/site/api'
import { config } from '@/lib/config'
import { Button } from '@/components/ui/Button'

interface ConsentContextValue {
  /** 'pending' until the visitor chooses; else which groups they allowed */
  consent: ConsentState
  acceptAll: () => void
  rejectAll: () => void
  /** reopens the banner with the group switches (footer "Cookie settings") */
  openPreferences: () => void
}

const ConsentContext = createContext<ConsentContextValue | null>(null)

const DEFAULT_TEXT = 'We use cookies to run this site, to understand how it is used and to measure our ads. Choose which ones you allow.'

/** Keeps the choice as proof of consent (bob-admin consent records). Never blocks the visitor. */
function logChoice(choice: { analytics: boolean; marketing: boolean; version: number }) {
  try {
    fetch(`${config.apiBaseUrl}/track/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ ...choice, anonymousId: anonymousId(), pagePath: window.location.pathname.slice(0, 300) }),
    }).catch(() => {})
  } catch { /* ignore */ }
}

/**
 * The visitor's cookie choice per group (Admin → Settings → Website → Cookie consent), asked once
 * per banner version. Tags load in features/tracking/MarketingTags.
 */
export function ConsentProvider({ children }: { children: ReactNode }) {
  const { data: site, isFetched } = useSiteConfig()
  const rules = site?.consent
  const [consent, setConsentState] = useState<ConsentState>(getConsent)
  const [prefsOpen, setPrefsOpen] = useState(false)

  // the groups offered and the banner version come from the settings
  useEffect(() => {
    if (!rules) return
    setConsentRules({ analytics: rules.analytics, marketing: rules.marketing, version: rules.version })
    setConsentState(getConsent())
  }, [rules])

  const save = (choice: { analytics: boolean; marketing: boolean }) => {
    const hadChoice = getChoice() !== null
    const saved = saveChoice(choice)
    logChoice(saved)
    setPrefsOpen(false)
    // tags already on the page cannot be unloaded: a changed choice starts the page afresh
    if (hadChoice) window.location.reload()
    else setConsentState(getConsent())
  }

  const value: ConsentContextValue = {
    consent,
    acceptAll: () => save({ analytics: true, marketing: true }),
    rejectAll: () => save({ analytics: false, marketing: false }),
    openPreferences: () => setPrefsOpen(true),
  }

  // wait for the settings, so a raised version or a hidden group is known before asking
  const showBanner = (consent === 'pending' && isFetched) || prefsOpen
  return (
    <ConsentContext.Provider value={value}>
      {children}
      {showBanner && (
        <CookieBanner
          text={rules?.bannerText || DEFAULT_TEXT}
          policyUrl={rules?.policyUrl ?? '/privacy'}
          offers={{ analytics: rules?.analytics ?? true, marketing: rules?.marketing ?? true }}
          initial={getChoice()}
          startOpen={prefsOpen}
          onSave={save}
          onClose={prefsOpen && consent !== 'pending' ? () => setPrefsOpen(false) : undefined}
        />
      )}
    </ConsentContext.Provider>
  )
}

export function useConsent() {
  const ctx = useContext(ConsentContext)
  if (!ctx) throw new Error('useConsent must be inside ConsentProvider')
  return ctx
}

const GROUPS = [
  { key: 'analytics', label: 'Analytics', text: 'How visitors use the site (Google Analytics and our own visit counts).' },
  { key: 'marketing', label: 'Marketing', text: 'Measure our ads on Google and Meta and show relevant offers.' },
] as const

function CookieBanner({ text, policyUrl, offers, initial, startOpen, onSave, onClose }: {
  text: string
  policyUrl: string
  offers: { analytics: boolean; marketing: boolean }
  initial: { analytics: boolean; marketing: boolean } | null
  startOpen: boolean
  onSave: (choice: { analytics: boolean; marketing: boolean }) => void
  onClose?: () => void
}) {
  const [custom, setCustom] = useState(startOpen)
  const [choice, setChoice] = useState({ analytics: initial?.analytics ?? false, marketing: initial?.marketing ?? false })
  const groups = GROUPS.filter((g) => offers[g.key])
  // a plain link: this provider sits outside the router
  const policy = policyUrl
    ? <a href={policyUrl} {...(!policyUrl.startsWith('/') && { target: '_blank', rel: 'noopener noreferrer' })} className="underline hover:text-text-primary">Cookie policy</a>
    : null

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-sm z-50 bg-bg-elevated border border-border-subtle rounded-card p-4 shadow-2xl animate-slide-up"
    >
      <p className="text-sm text-text-secondary mb-3 leading-relaxed">
        {text} {policy}
      </p>

      {custom && (
        <ul className="mb-3 space-y-2">
          <li className="flex items-start justify-between gap-3 rounded-lg bg-white/5 p-2.5">
            <span className="text-xs text-text-secondary"><strong className="block text-sm text-text-primary">Essential</strong>Booking, sign-in and this choice. Always on.</span>
            <input type="checkbox" checked disabled aria-label="Essential cookies (always on)" className="mt-1 h-4 w-4 accent-[#c9a84c]" />
          </li>
          {groups.map((g) => (
            <li key={g.key}>
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg bg-white/5 p-2.5">
                <span className="text-xs text-text-secondary"><strong className="block text-sm text-text-primary">{g.label}</strong>{g.text}</span>
                <input
                  type="checkbox"
                  checked={choice[g.key]}
                  onChange={(e) => setChoice((c) => ({ ...c, [g.key]: e.target.checked }))}
                  className="mt-1 h-4 w-4 accent-[#c9a84c]"
                />
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {custom ? (
          <>
            <Button size="sm" fullWidth onClick={() => onSave(choice)}>Save my choice</Button>
            {onClose && <Button size="sm" variant="ghost" fullWidth onClick={onClose}>Cancel</Button>}
          </>
        ) : (
          <>
            <Button size="sm" className="flex-1" onClick={() => onSave({ analytics: true, marketing: true })}>Accept all</Button>
            <Button size="sm" variant="ghost" className="flex-1" onClick={() => onSave({ analytics: false, marketing: false })}>Reject non-essential</Button>
            {groups.length > 0 && (
              <button type="button" onClick={() => setCustom(true)} className="w-full text-center text-xs font-semibold text-text-secondary underline hover:text-text-primary">
                Choose which cookies
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
