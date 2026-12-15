import { useRef, useState, type DragEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
import { Spinner } from './Spinner'

interface ImageDropzoneProps {
  onFiles: (files: File[]) => void
  /** allowed mime types */
  accept: readonly string[]
  maxFileMb: number
  /** how many more files may be added; 0 disables the zone */
  remaining: number
  multiple?: boolean
  uploading?: boolean
  /** called with a message when files are rejected before upload */
  onReject?: (message: string) => void
  className?: string
}

/** Click or drag-and-drop image picker that checks type, size and count before uploading. */
export function ImageDropzone({ onFiles, accept, maxFileMb, remaining, multiple = true, uploading, onReject, className }: ImageDropzoneProps) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const disabled = uploading || remaining <= 0

  const pick = (list: FileList | null) => {
    if (!list?.length) return
    const files = Array.from(list)
    const wrongType = files.filter((f) => !accept.includes(f.type))
    const tooBig = files.filter((f) => f.size > maxFileMb * 1024 * 1024)
    const ok = files.filter((f) => !wrongType.includes(f) && !tooBig.includes(f)).slice(0, remaining)

    const problems = [
      wrongType.length && `${wrongType.length} file(s) are not JPG, PNG, WebP, AVIF or GIF`,
      tooBig.length && `${tooBig.length} file(s) are over ${maxFileMb} MB`,
      files.length - wrongType.length - tooBig.length > remaining && `only ${remaining} more image(s) allowed`,
    ].filter(Boolean)
    if (problems.length) onReject?.(`Skipped: ${problems.join('; ')}`)
    if (ok.length) onFiles(ok)
    if (input.current) input.current.value = ''
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    if (!disabled) pick(e.dataTransfer.files)
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'focus-ring group flex w-full flex-col items-center justify-center gap-2 rounded-2xl px-4 py-8 text-center transition-colors',
        dragging ? 'bg-violet-50 ring-2 ring-violet-400 dark:bg-violet-500/15' : 'bg-zinc-50 hover:bg-violet-50/70 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]',
        disabled && 'cursor-not-allowed opacity-60 hover:bg-zinc-50',
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-violet-600 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_18px_-10px_rgba(79,70,229,0.45)] transition-transform group-hover:scale-105 dark:bg-white/10 dark:text-violet-300">
        {uploading ? <Spinner className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}
      </span>
      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {uploading ? 'Uploading…' : remaining <= 0 ? 'Image limit reached' : 'Click or drop images here'}
      </span>
      <span className="text-xs text-slate-400">JPG, PNG, WebP, AVIF or GIF · up to {maxFileMb} MB each</span>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept.join(',')}
        multiple={multiple}
        onChange={(e) => pick(e.target.files)}
      />
    </button>
  )
}
