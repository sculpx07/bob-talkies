import { useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Pause, Play, X } from 'lucide-react'

interface Props {
  src: string
  title: string
}

/**
 * Covers a video preview (the parent must be `relative`): clicking it opens the video large in an overlay,
 * with its title and a close button above it.
 * The click that opens it also starts playback; closing the overlay unmounts it, so playback stops and starts over next time.
 */
export function VideoLightbox({ src, title }: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={`Watch video: ${title}`}
          className="group/play absolute inset-0 z-10 flex cursor-pointer items-center justify-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-[#3d0a24] shadow-lg transition-[opacity,transform] duration-300 group-hover/play:scale-110 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/play:opacity-100 [@media(hover:hover)]:group-focus-visible/play:opacity-100">
            <Play size={24} fill="currentColor" className="ml-1" aria-hidden="true" />
          </span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-sm" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 inset-y-3 z-[211] flex flex-col gap-3 focus:outline-none md:inset-x-[4vw] md:inset-y-4">
          <div className="flex shrink-0 items-center justify-between gap-4">
            <Dialog.Title className="truncate text-base font-semibold text-white md:text-lg">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close video" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              <X size={22} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Player src={src} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Player({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  const toggle = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }

  return (
    <div className="group/player relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-black">
      <video
        ref={videoRef}
        src={src}
        onClick={toggle}
        autoPlay
        playsInline
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="h-full w-full cursor-pointer object-cover"
      />

      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause' : 'Play'}
        // in the middle of the video; while it plays, a mouse user sees it only on hover
        className={`absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#3d0a24] shadow-lg transition-opacity duration-300 hover:bg-white focus-visible:!opacity-100 ${playing ? '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/player:opacity-100' : ''}`}
      >
        {playing ? <Pause size={24} fill="currentColor" aria-hidden="true" /> : <Play size={24} fill="currentColor" className="ml-1" aria-hidden="true" />}
      </button>
    </div>
  )
}
