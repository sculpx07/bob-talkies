import { useEffect, useState } from 'react'
import { ImageOff, ImagePlus, Trash2 } from 'lucide-react'
import { IMAGE_UPLOAD } from '@/admin/constants/catalog'
import { useDisclosure } from '@/admin/hooks/useDisclosure'
import { SoftCard } from './SoftCard'
import { ImageDropzone } from './ImageDropzone'
import { ConfirmDialog } from './Modal'

interface SingleImageCardProps {
  title: string
  description?: string
  /** current image URL ('' = none) */
  image: string
  alt: string
  uploading: boolean
  removing: boolean
  onUpload: (file: File) => void
  onRemove: () => void
  /** called when a file is rejected before upload */
  onReject?: (message: string) => void
  /** CSS aspect ratio of the preview, e.g. "1 / 1" or "16 / 9" */
  aspect?: string
}

/** One photo with upload / replace / remove (add-ons, offers, ...). */
export function SingleImageCard({ title, description, image, alt, uploading, removing, onUpload, onRemove, onReject, aspect = '1 / 1' }: SingleImageCardProps) {
  const confirm = useDisclosure()
  const [broken, setBroken] = useState(false)
  useEffect(() => { setBroken(false) }, [image])
  useEffect(() => { if (!removing && !image) confirm.close() }, [removing, image]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SoftCard>
      <div className="mb-5">
        <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><ImagePlus className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />{title}</p>
        {description && <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-[12rem_1fr] sm:items-stretch">
        <div className="group relative overflow-hidden rounded-2xl bg-zinc-100 dark:bg-white/[0.06]" style={{ aspectRatio: aspect }}>
          {image && !broken ? (
            <img src={image} alt={alt} onError={() => setBroken(true)} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-xs text-slate-400">
              <ImageOff className="h-6 w-6" /> {image ? 'Could not load' : 'No photo'}
            </div>
          )}
          {image && (
            <button
              type="button"
              onClick={confirm.open}
              aria-label="Remove photo"
              title="Remove photo"
              className="focus-ring absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow-[0_6px_16px_-8px_rgba(20,19,24,0.5)] backdrop-blur transition-colors hover:bg-rose-50 dark:bg-[#12172a]/95 dark:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
        <ImageDropzone
          accept={IMAGE_UPLOAD.accept}
          maxFileMb={IMAGE_UPLOAD.maxFileMb}
          remaining={1}
          multiple={false}
          uploading={uploading}
          onFiles={([file]) => onUpload(file)}
          onReject={onReject}
          className="h-full"
        />
      </div>
      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={confirm.setOpen}
        title="Remove the photo?"
        confirmLabel="Remove"
        tone="danger"
        loading={removing}
        onConfirm={onRemove}
      />
    </SoftCard>
  )
}
