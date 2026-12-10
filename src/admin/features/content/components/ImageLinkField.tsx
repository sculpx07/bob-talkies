import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, Input, useToast } from '@/admin/components/ui'
import { IMAGE_UPLOAD } from '@/admin/constants/catalog'
import { errorMessage } from '@/admin/lib/api/errors'
import { uploadContentImage } from '../api'

/** A picture given as a link: paste one, or upload a file and its link is filled in. */
export function ImageLinkField({ id, invalid, describedBy, value, onChange, disabled, previewClassName = 'h-16 w-24' }: {
  id?: string
  invalid?: boolean
  describedBy?: string
  value: string
  onChange: (url: string) => void
  disabled?: boolean
  previewClassName?: string
}) {
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [broken, setBroken] = useState(false)

  async function onFile(file?: File) {
    if (!file) return
    if (!(IMAGE_UPLOAD.accept as readonly string[]).includes(file.type)) return toast.info('File skipped', 'Pick a JPG, PNG, WebP, AVIF or GIF picture.')
    if (file.size > IMAGE_UPLOAD.maxFileMb * 1024 * 1024) return toast.info('File skipped', `Pictures can be up to ${IMAGE_UPLOAD.maxFileMb} MB.`)
    setUploading(true)
    try {
      onChange(await uploadContentImage(file))
    } catch (err) {
      toast.error('Upload failed', errorMessage(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <div>
    <div className="flex items-start gap-3">
      {value && <img key={value} src={value} alt="" onLoad={() => setBroken(false)} onError={() => setBroken(true)} className={`${previewClassName} shrink-0 rounded-lg border border-slate-200 object-cover`} />}
      <div className="flex min-w-0 flex-1 gap-2">
        <Input id={id} invalid={invalid} describedBy={describedBy} placeholder="https://…" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        <input ref={fileInput} type="file" accept={IMAGE_UPLOAD.accept.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => onFile(e.target.files?.[0])} />
        <Button variant="secondary" loading={uploading} disabled={disabled} leftIcon={<Upload className="h-4 w-4" />} onClick={() => fileInput.current?.click()}>Upload</Button>
      </div>
    </div>
    {value && broken && (
      <p role="alert" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
        This picture can't be opened, so visitors won't see it either. If it was just uploaded, the storage bucket is not public: run "Test connection" under Settings → Storage.
      </p>
    )}
    </div>
  )
}
