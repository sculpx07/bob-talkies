import { useState, useRef, useEffect } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Pencil, Sparkles, Info, X, Video, Heart, ImagePlus, Film, Trash2 } from 'lucide-react'
import { useBooking } from '../state/booking.context'
import { NAME_MAX, tidyName, useNameFields } from '../celebrationNames'
import { mediaStore } from '../mediaStore'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

/** One name box of the form: what it is called, its react-hook-form registration and state. */
export interface NameInput {
  label: string
  /** false = may be left empty */
  required: boolean
  registration: UseFormRegisterReturn
  /** live value, for the character counter */
  value: string
  error?: string
}

const nameInputId = (i: number) => `celebration-name-${i}`

/** Right-hand summary of the names given, with an Edit shortcut. Renders nothing until one is typed. */
export function CelebrationNamesSummary() {
  const { state, dispatch } = useBooking()
  const { labels } = useNameFields(state.occasion)
  const rows = labels.map((label, i) => ({ label, name: tidyName(state.celebrationNames[i] ?? '') })).filter((r) => r.name)
  if (!rows.length) return null

  function edit() {
    // the name boxes only exist on the Booking Details step: go back there first if needed
    if (!document.getElementById(nameInputId(0))) dispatch({ type: 'GO_STEP', step: 4 })
    const started = performance.now()
    const tryFocus = () => {
      const el = document.getElementById(nameInputId(0)) as HTMLInputElement | null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.focus({ preventScroll: true })
      } else if (performance.now() - started < 2000) {
        setTimeout(tryFocus, 80)
      }
    }
    setTimeout(tryFocus, 120)
  }

  return (
    <div className="mx-4 mb-4 rounded-2xl bg-[#fce8f0] p-4 ring-1 ring-[#f5d5e0]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#7d4555]">{rows.length > 1 ? 'Names' : 'Name'}</p>
        <button type="button" onClick={edit} aria-label="Edit names" className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-[#8b1a3a] transition-colors hover:bg-white">
          <Pencil size={12} /> Edit
        </button>
      </div>
      <dl className="space-y-0.5 text-sm text-[#3d0a24]">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3">
            <dt className="text-[#7d4555]">{r.label}</dt>
            <dd className="font-semibold">{r.name}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Info popup explaining what personalised surprises and videos are. */
function PersonaliseInfoPopup({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="personalise-info-title"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#7d4555] hover:bg-[#fce8f0] transition-colors"
        >
          <X size={18} />
        </button>

        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fce8f0]">
            <Sparkles size={20} className="text-[#c0125a]" />
          </div>
          <h3 id="personalise-info-title" className="font-display text-lg font-bold text-[#3d0a24]">
            What's a Personalised Surprise?
          </h3>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-[#5a2035]">
          We turn your celebration into an unforgettable cinematic moment — just for you and your loved ones.
        </p>

        <ul className="mb-5 space-y-3">
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fce8f0]">
              <Video size={14} className="text-[#c0125a]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#3d0a24]">Personalised Videos on Screen</p>
              <p className="text-xs leading-relaxed text-[#7d4555]">We play your custom video — birthday wishes, proposal reveals, memory reels — on the big theatre screen for a magical surprise moment.</p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8f5e9]">
              <WhatsAppIcon size={14} className="text-[#2e7d32]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#3d0a24]">Delivered via WhatsApp</p>
              <p className="text-xs leading-relaxed text-[#7d4555]">After booking, our team will reach out on WhatsApp to collect your photos, videos, and messages — so the whole process is easy and personal.</p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fce8f0]">
              <Heart size={14} className="text-[#c0125a]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#3d0a24]">Their Name, Their Moment</p>
              <p className="text-xs leading-relaxed text-[#7d4555]">Tell us who you are celebrating — the birthday person, the bride to be, the couple — and we'll personalise the celebration with their name.</p>
            </div>
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-2xl bg-[#c0125a] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#a01049]"
        >
          Got it, let's personalise!
        </button>
      </div>
    </div>
  )
}

const MAX_FILES = 10
const ACCEPTED = 'image/*,video/*'

/**
 * "Personalise Your Experience" block of the booking details step: the names the occasion asks
 * for (required unless staff made them optional, up to NAME_MAX characters each) and optional photos / videos for the screen.
 */
export function PersonaliseSection({ names }: { names: NameInput[] }) {
  const [showInfo, setShowInfo] = useState(false)

  // Media files for the personalised surprise upload
  const [mediaFiles, setMediaFiles] = useState<File[]>(() => mediaStore.get())
  const [previews, setPreviews] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Keep preview URLs in sync with files
  useEffect(() => {
    const urls = mediaFiles.map((f) => URL.createObjectURL(f))
    setPreviews(urls)
    mediaStore.set(mediaFiles)
    return () => urls.forEach(URL.revokeObjectURL)
  }, [mediaFiles])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(e.target.files ?? [])
    setMediaFiles((prev) => {
      const combined = [...prev, ...incoming]
      return combined.slice(0, MAX_FILES)
    })
    // reset input so the same file can be re-added after removal
    e.target.value = ''
  }

  function removeFile(index: number) {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <>
      {showInfo && <PersonaliseInfoPopup onClose={() => setShowInfo(false)} />}

      <section aria-labelledby="personalise-heading" className="rounded-3xl bg-[#fce8f0] p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 id="personalise-heading" className="flex items-center gap-2 font-display text-xl font-bold text-[#3d0a24]">
            Personalise Your Experience
          </h4>
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#f5d5e0] bg-white px-2.5 py-1 text-xs font-semibold text-[#c0125a] shadow-sm transition-colors hover:bg-[#fce8f0]"
            aria-label="Learn what a personalised surprise is"
          >
            <Info size={12} />
            What's this?
          </button>
        </div>

        {/* WhatsApp nudge */}
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-white/70 px-3 py-2.5 ring-1 ring-[#f5d5e0]">
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e8f5e9]">
            <WhatsAppIcon size={13} className="text-[#2e7d32]" />
          </div>
          <p className="text-xs leading-relaxed text-[#5a2035]">
            <span className="font-semibold text-[#3d0a24]">Your personalised videos &amp; photos go on the big screen — </span>
            upload them below and we'll send everything to our team via WhatsApp as soon as your booking is confirmed!
          </p>
        </div>

        {/* Names for the celebration (Admin → Website content → Celebrations → Names to ask) */}
        {names.length > 0 && (
          <fieldset className={names.length > 1 ? 'grid gap-3 sm:grid-cols-2' : ''}>
            <legend className="sr-only">Names for the celebration</legend>
            {names.map((n, i) => (
              <div key={n.label}>
                <label htmlFor={nameInputId(i)} className="mb-1.5 block text-sm font-semibold text-[#3d0a24]">
                  {n.label}{' '}
                  {n.required ? <span className="text-[#c2255c]" aria-hidden="true">*</span> : <span className="font-normal text-[#7d4555]">(optional)</span>}
                </label>
                <input
                  id={nameInputId(i)}
                  type="text"
                  maxLength={NAME_MAX}
                  autoComplete="off"
                  placeholder="Name"
                  aria-required={n.required}
                  aria-invalid={n.error ? true : undefined}
                  aria-describedby={`${nameInputId(i)}-help`}
                  {...n.registration}
                  className={`w-full rounded-2xl border bg-white px-4 py-3 text-[15px] font-semibold text-[#3d0a24] outline-none placeholder:font-normal placeholder:text-[#b0a0c8] focus:ring-2 ${n.error ? 'border-[#c2255c] focus:border-[#c2255c] focus:ring-[#c2255c]/20' : 'border-[#f5d5e0] hover:border-[#c58be6] focus:border-[#c0125a] focus:ring-[#c0125a]/25'}`}
                />
                <div id={`${nameInputId(i)}-help`} className="mt-1 flex items-start justify-between gap-3 text-xs text-[#7d4555]">
                  {n.error ? <p role="alert" className="text-[#c2255c]">{n.error}</p> : <p>Up to {NAME_MAX} letters</p>}
                  <span className="shrink-0 tabular-nums" aria-live="polite">{n.value.length}/{NAME_MAX}</span>
                </div>
              </div>
            ))}
          </fieldset>
        )}

        {/* ── Photo / Video upload ── */}
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold text-[#3d0a24]">
            Upload Photos &amp; Videos{' '}
            <span className="font-normal text-[#7d4555]">(optional, up to {MAX_FILES} files)</span>
          </p>

          {/* Thumbnails grid */}
          {previews.length > 0 && (
            <div className="mb-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {previews.map((src, i) => {
                const isVideo = mediaFiles[i]?.type.startsWith('video/')
                return (
                  <div key={i} className="group relative aspect-square overflow-hidden rounded-xl bg-[#3d0a24]/10">
                    {isVideo ? (
                      <div className="flex h-full w-full items-center justify-center bg-[#3d0a24]/20">
                        <Film size={22} className="text-[#c0125a]" />
                        <span className="absolute bottom-1 left-1 right-1 truncate text-center text-[9px] text-white/80">{mediaFiles[i].name}</span>
                      </div>
                    ) : (
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      aria-label={`Remove ${mediaFiles[i].name}`}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X size={10} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Upload button */}
          {mediaFiles.length < MAX_FILES && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED}
                multiple
                className="sr-only"
                onChange={handleFileChange}
                aria-label="Upload photos and videos"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#e0b8cc] bg-white/60 py-3 text-sm font-semibold text-[#c0125a] transition-colors hover:bg-white"
              >
                <ImagePlus size={16} />
                {mediaFiles.length === 0 ? 'Add photos & videos' : `Add more (${mediaFiles.length}/${MAX_FILES})`}
              </button>
            </>
          )}

          {mediaFiles.length > 0 && (
            <button
              type="button"
              onClick={() => setMediaFiles([])}
              className="mt-2 flex items-center gap-1 text-xs text-[#7d4555] underline underline-offset-2 hover:text-[#c0125a]"
            >
              <Trash2 size={11} /> Remove all
            </button>
          )}

          <p className="mt-2 text-[11px] leading-relaxed text-[#7d4555]">
            These will be sent to our team on WhatsApp after your booking is confirmed and played on the big screen as your surprise! 🎬
          </p>
        </div>
      </section>
    </>
  )
}
