import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, Input, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { EXPERIENCE_ICONS } from '@/lib/experienceIcons'
import { uploadContentVideo } from '../api'

/*
 * Fields of the home-section forms (Admin → Website content): icon, colour and video.
 */

/** Pick one of the website's experience icons; with `allowNone`, '' (the "use default") choice comes first. */
export function IconPicker({ value, onChange, disabled, allowNone, noneLabel = 'Default' }: {
  value: string
  onChange: (name: string) => void
  disabled?: boolean
  allowNone?: boolean
  noneLabel?: string
}) {
  return (
    <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-1.5">
      {allowNone && (
        <button
          type="button"
          role="radio"
          aria-checked={value === ''}
          disabled={disabled}
          onClick={() => onChange('')}
          className={`h-10 rounded-lg border px-3 text-xs font-medium ${value === '' ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
        >
          {noneLabel}
        </button>
      )}
      {Object.entries(EXPERIENCE_ICONS).map(([name, Icon]) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={value === name}
          aria-label={name}
          title={name}
          disabled={disabled}
          onClick={() => onChange(name)}
          className={`grid h-10 w-10 place-items-center rounded-lg border ${value === name ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  )
}

/** A colour: the swatch opens the browser's picker; the code can also be typed (#f472b6). */
export function ColorField({ id, value, onChange, disabled, invalid, describedBy }: {
  id?: string
  value: string
  onChange: (hex: string) => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        aria-label="Pick a colour"
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#c9a84c'}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
      />
      <Input id={id} invalid={invalid} describedBy={describedBy} value={value} onChange={(e) => onChange(e.target.value.trim())} disabled={disabled} placeholder="#c9a84c" className="font-mono" maxLength={7} />
    </div>
  )
}

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_VIDEO_MB = 200

/** A video given as a link: paste one, or upload an mp4 / webm / mov and its link is filled in. */
export function VideoLinkField({ id, invalid, describedBy, value, onChange, disabled }: {
  id?: string
  invalid?: boolean
  describedBy?: string
  value: string
  onChange: (url: string) => void
  disabled?: boolean
}) {
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function onFile(file?: File) {
    if (!file) return
    if (!VIDEO_TYPES.includes(file.type)) return toast.info('File skipped', 'Pick an MP4, WebM or MOV video.')
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return toast.info('File skipped', `Videos can be up to ${MAX_VIDEO_MB} MB. Shorter clips load faster on phones.`)
    setUploading(true)
    try {
      onChange(await uploadContentVideo(file))
    } catch (err) {
      toast.error('Upload failed', errorMessage(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex min-w-0 gap-2">
        <Input id={id} invalid={invalid} describedBy={describedBy} placeholder="https://… .mp4" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        <input ref={fileInput} type="file" accept={VIDEO_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => onFile(e.target.files?.[0])} />
        <Button variant="secondary" loading={uploading} disabled={disabled} leftIcon={<Upload className="h-4 w-4" />} onClick={() => fileInput.current?.click()}>Upload</Button>
      </div>
      {value && <video src={value} controls muted preload="metadata" className="max-h-40 rounded-lg border border-slate-200 bg-black" />}
    </div>
  )
}
