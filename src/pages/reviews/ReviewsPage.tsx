import type { CSSProperties } from 'react'
import { Seo } from '@/components/seo/Seo'
import { PageShell } from '@/components/layout/PageShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { Link } from 'react-router-dom'
import { BadgeCheck, ExternalLink, PenLine, Quote, Star } from 'lucide-react'
import { useReviews } from '@/features/catalog/api'
import { GoogleG } from '@/components/ui/GoogleRatingBadge'
import type { GoogleReview } from '@/schemas/review'

const CARD = 'group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-[0_12px_32px_rgba(0,0,0,0.25)] backdrop-blur-xl transition-[background-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:bg-white/[0.09] hover:shadow-[0_18px_44px_rgba(0,0,0,0.35)]'
const PILL = 'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80'

function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} aria-hidden="true" className={i < Math.round(value) ? 'fill-[#f5c76a] text-[#f5c76a]' : 'fill-transparent text-white/25'} />
      ))}
    </span>
  )
}

function Glow() {
  return <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#f5c76a]/15 blur-2xl transition-colors duration-300 group-hover:bg-[#f5c76a]/25" />
}

function Avatar({ photo, letter }: { photo?: string; letter: string }) {
  return photo ? (
    <img src={photo} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[#f5c76a]/50" />
  ) : (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] text-sm font-bold text-white ring-2 ring-[#f5c76a]/50">{letter}</span>
  )
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-10 text-center md:mb-12">
      <p className="font-cursive text-2xl text-[#c9933a] md:text-3xl">{eyebrow}</p>
      <h2 className="text-2xl font-black leading-tight text-white md:text-4xl">{title}</h2>
      <span className="mx-auto mt-3 block h-[3px] w-10 rounded-full bg-[#d4a94a]" />
    </div>
  )
}

/** One review from Google, with the author's name, photo and link as Google requires. */
function GoogleReviewCard({ review }: { review: GoogleReview }) {
  const name = review.authorUrl
    ? <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{review.authorName}</a>
    : review.authorName
  return (
    <article className={CARD}>
      <Glow />
      <div className="relative mb-4 flex items-center justify-between gap-3">
        <Stars value={review.rating} />
        <span className={PILL}><GoogleG size={11} />{review.relativeTime}</span>
      </div>
      <p className="relative flex-1 text-[15px] leading-relaxed text-white/90 line-clamp-[8]">
        <Quote size={18} strokeWidth={0} fill="#f5c76a" className="mb-2 opacity-80" aria-hidden="true" />
        {review.text}
      </p>
      <div className="relative mt-5 flex items-center gap-3 pt-4">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <Avatar photo={review.authorPhotoUrl} letter={review.authorName[0] ?? 'G'} />
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-white">{name}</p>
        {review.url && (
          <a href={review.url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs text-white/60 hover:text-white">
            Read on Google <ExternalLink size={12} />
          </a>
        )}
      </div>
    </article>
  )
}

/** the magenta-plum background used across the site (same as the home and gallery pages) */
const PLUM_BG: CSSProperties = {
  backgroundColor: '#430948',
  backgroundImage: [
    'radial-gradient(ellipse 48% 18% at 78% 20%, rgba(150,14,128,0.62), rgba(150,14,128,0) 100%)',
    'radial-gradient(ellipse 42% 20% at 16% 50%, rgba(122,10,112,0.55), rgba(122,10,112,0) 100%)',
    'radial-gradient(ellipse 50% 14% at 68% 84%, rgba(140,12,120,0.55), rgba(140,12,120,0) 100%)',
    'radial-gradient(ellipse 36% 8% at 14% 8%, rgba(96,8,92,0.5), rgba(96,8,92,0) 100%)',
    'linear-gradient(180deg, #2a0430 0%, #430948 100%)',
  ].join(','),
  backgroundSize: '100% 1600px, 100% 1600px, 100% 1600px, 100% 1600px, 100% 600px',
  backgroundRepeat: 'repeat-y, repeat-y, repeat-y, repeat-y, no-repeat',
}

export default function ReviewsPage() {
  const { data, isLoading } = useReviews()

  return (
    <div style={PLUM_BG}>
      <Seo
        title="Customer Reviews | BOB Talkies"
        description="See what customers are saying about their private theatre experience at BOB Talkies, Hyderabad. Real Google reviews from our guests."
        canonical="/reviews"
      />
      <PageShell className="!pt-24 md:!pt-40">
        {/* Rating header */}
        <div className="mb-14 text-center md:mb-16">
          {isLoading ? (
            <div className="flex flex-col items-center space-y-3">
              <Skeleton className="h-16 w-32" />
              <Skeleton className="h-6 w-48" />
            </div>
          ) : data ? (
            <div className="relative mx-auto max-w-2xl">
              {/* soft gold glow behind the number — no box */}
              <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-[28rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f5c76a]/15 blur-3xl" />
              <p className="relative inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
                <GoogleG size={14} /> Google rating
              </p>
              <div className="relative mt-3 flex items-center justify-center gap-5 md:gap-7">
                <span className="bg-[linear-gradient(180deg,#fff1cf,#f5c76a_60%,#d9953a)] bg-clip-text font-display text-8xl font-bold leading-none text-transparent md:text-9xl">{data.averageRating.toFixed(1)}</span>
                <span aria-hidden="true" className="h-20 w-px bg-gradient-to-b from-transparent via-white/30 to-transparent md:h-24" />
                <div className="text-left">
                  <Stars value={data.averageRating} size={22} />
                  <p className="mt-2 text-sm text-white/75"><span className="font-bold text-white">{data.totalCount.toLocaleString('en-IN')}</span> reviews<br />on Google</p>
                </div>
              </div>
              {(data.reviewsUrl || data.writeReviewUrl) && (
                <div className="relative mt-8 flex flex-wrap justify-center gap-3">
                  {data.reviewsUrl && (
                    <a href={data.reviewsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
                      <GoogleG size={14} /> See all on Google
                    </a>
                  )}
                  {data.writeReviewUrl && (
                    <a href={data.writeReviewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(135deg,#f5d7a1,#f5c76a)] px-5 py-2.5 text-sm font-bold text-[#250514] shadow-[0_8px_20px_rgba(245,199,106,0.25)] transition-transform hover:-translate-y-0.5">
                      <PenLine size={14} /> Write a review
                    </a>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {data?.googleReviews && data.googleReviews.length > 0 && (
          <section className="mb-16">
            <SectionTitle eyebrow="Straight from Google" title="Latest on Google" />
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.googleReviews.map((review) => <GoogleReviewCard key={review.id} review={review} />)}
            </div>
          </section>
        )}

        <SectionTitle eyebrow="Loved by the BOB Family" title="What Our Guests Are Saying" />

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-56 w-full" rounded="lg" />)}
          </div>
        ) : data ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((review) => (
              <article key={review.id} className={CARD}>
                <Glow />
                <div className="relative mb-4 flex items-center justify-between gap-3">
                  <Stars value={review.rating} />
                  <span className={PILL}>{review.occasion}</span>
                </div>
                <p className="relative flex-1 text-[15px] leading-relaxed text-white/90">
                  <Quote size={18} strokeWidth={0} fill="#f5c76a" className="mb-2 opacity-80" aria-hidden="true" />
                  {review.text}
                </p>
                <div className="relative mt-5 flex items-center gap-3 pt-4">
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <Avatar letter={review.name[0] ?? '?'} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{review.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/60">
                      <BadgeCheck size={12} className="text-[#6ea8ff]" />
                      {review.theatreName} · {new Date(review.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        <div className="mt-16 text-center">
          <p className="mb-6 text-white/75">Ready to create your own story?</p>
          <Button asChild size="xl">
            <Link to="/book">Book Your Private Theatre</Link>
          </Button>
        </div>
      </PageShell>
    </div>
  )
}
