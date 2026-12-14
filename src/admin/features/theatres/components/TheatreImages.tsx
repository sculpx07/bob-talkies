import { useState } from 'react'
import { ArrowLeft, ArrowRight, Star, Trash2 } from 'lucide-react'
import { Images } from 'lucide-react'
import { ConfirmDialog, IconButton, ImageDropzone, SoftCard, SoftHeader, useToast } from '@/admin/components/ui'
import { IMAGE_UPLOAD } from '@/admin/constants/catalog'
import { useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { useRemoveTheatreImage, useUpdateTheatre, useUploadTheatreImages } from '../api'
import type { Theatre } from '../types'

/** Photo manager: upload, set cover (first image), reorder and remove. */
export function TheatreImages({ theatre }: { theatre: Theatre }) {
  const toast = useToast()
  const upload = useUploadTheatreImages(theatre.id)
  const reorder = useUpdateTheatre(theatre.id)
  const remove = useRemoveTheatreImage(theatre.id)
  const confirmRemove = useDisclosureWith<string>()
  const [broken, setBroken] = useState<Set<string>>(new Set())

  const images = theatre.images
  const remaining = IMAGE_UPLOAD.maxPerTheatre - images.length
  const busy = upload.isPending || reorder.isPending || remove.isPending

  const onFiles = (files: File[]) => {
    const batch = files.slice(0, IMAGE_UPLOAD.maxPerRequest)
    upload.mutate(batch, {
      onSuccess: () => toast.success(`${batch.length} image(s) uploaded`),
      onError: (err) => toast.error('Upload failed', errorMessage(err)),
    })
  }

  const move = (from: number, to: number) => {
    const next = [...images]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    reorder.mutate({ images: next }, { onError: (err) => toast.error('Could not reorder', errorMessage(err)) })
  }

  const doRemove = () => {
    if (!confirmRemove.item) return
    remove.mutate(confirmRemove.item, {
      onSuccess: () => { toast.success('Image removed'); confirmRemove.close() },
      onError: (err) => toast.error('Could not remove the image', errorMessage(err)),
    })
  }

  return (
    <SoftCard>
      <SoftHeader
        icon={<Images />}
        tone="fuchsia"
        title="Photos"
        description="Photo 1 is the main cover; photo 2 shows when someone hovers a theatre card. Hover a photo to reorder or remove it."
        actions={<span className="rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold tabular-nums text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">{images.length} / {IMAGE_UPLOAD.maxPerTheatre}</span>}
      />
      <div className="space-y-5">
        {images.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {images.map((url, i) => (
              <li
                key={url}
                className={cn(
                  'group relative overflow-hidden rounded-[26px] bg-zinc-100 dark:bg-white/[0.06]',
                  i === 0 ? 'col-span-2 row-span-2 min-h-[16rem]' : 'aspect-square',
                )}
              >
                {broken.has(url) ? (
                  <div className="flex h-full min-h-[8rem] items-center justify-center px-2 text-center text-xs text-slate-400">Image could not load</div>
                ) : (
                  <img
                    src={url}
                    alt={`${theatre.name} photo ${i + 1}`}
                    loading="lazy"
                    onError={() => setBroken((s) => new Set(s).add(url))}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                {i < 2 && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-1 text-[11px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.8)]">
                    <Star className="h-3 w-3 fill-white" />{i === 0 ? 'Main cover' : 'Hover cover'}
                  </span>
                )}
                <span className="absolute right-3 top-3 flex h-7 min-w-7 items-center justify-center rounded-full bg-black/40 px-2 text-[11px] font-bold tabular-nums text-white backdrop-blur">{i + 1}</span>
                <div className={cn(
                  'absolute inset-x-0 bottom-3 flex justify-center',
                  'opacity-100 transition-all sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100',
                )}>
                  <div className="flex items-center gap-0.5 rounded-full bg-black/55 p-1 backdrop-blur-md [&_button]:!h-8 [&_button]:!w-8 [&_button]:!rounded-full [&_button]:!border-0 [&_button]:!bg-transparent [&_button]:!px-0 [&_button]:!text-white [&_button]:!shadow-none [&_button]:!ring-0 [&_button:hover]:!bg-white/20">
                    <IconButton size="sm" variant="ghost" label="Move left" disabled={busy || i === 0} onClick={() => move(i, i - 1)}>
                      <ArrowLeft className="h-4 w-4" />
                    </IconButton>
                    <IconButton size="sm" variant="ghost" label="Move right" disabled={busy || i === images.length - 1} onClick={() => move(i, i + 1)}>
                      <ArrowRight className="h-4 w-4" />
                    </IconButton>
                    {i !== 0 && (
                      <IconButton size="sm" variant="ghost" label="Make cover" disabled={busy} onClick={() => move(i, 0)}>
                        <Star className="h-4 w-4" />
                      </IconButton>
                    )}
                    <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/25" />
                    <IconButton size="sm" variant="ghost" label="Remove photo" disabled={busy} onClick={() => confirmRemove.open(url)}>
                      <Trash2 className="h-4 w-4 !text-rose-300" />
                    </IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <ImageDropzone
          accept={IMAGE_UPLOAD.accept}
          maxFileMb={IMAGE_UPLOAD.maxFileMb}
          remaining={Math.min(remaining, IMAGE_UPLOAD.maxPerRequest)}
          uploading={upload.isPending}
          onFiles={onFiles}
          onReject={(msg) => toast.info('Some files were skipped', msg)}
        />
      </div>

      <ConfirmDialog
        open={confirmRemove.isOpen}
        onOpenChange={(open) => !open && confirmRemove.close()}
        title="Remove this photo?"
        description="It will be removed from the theatre. Uploaded files are deleted from the server."
        confirmLabel="Remove"
        tone="danger"
        loading={remove.isPending}
        onConfirm={doRemove}
      />
    </SoftCard>
  )
}
