import { Seo } from '@/components/seo/Seo'
import { PageShell, SectionHeader } from '@/components/layout/PageShell'
import { Rating } from '@/components/ui/Rating'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { Link } from 'react-router-dom'
import { ExternalLink, PenLine } from 'lucide-react'
import { useReviews } from '@/features/catalog/api'
import { GoogleG } from '@/components/ui/GoogleRatingBadge'
import type { GoogleReview } from '@/schemas/review'

/** One review from Google, with the author's name, photo and link as Google requires. */
function GoogleReviewCard({ review }: { review: GoogleReview }) {
  const name = review.authorUrl
    ? <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{review.authorName}</a>
    : review.authorName
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-card p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          {review.authorPhotoUrl ? (
            <img src={review.authorPhotoUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="w-10 h-10 rounded-full object-cover shrink-0" />
          ) : (
            <div className="w-10 h-10 shrink-0 rounded-full bg-gold-500/20 border border-gold-500/30 flex items-center justify-center font-bold text-gold-400">
              {review.authorName[0]}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-text-primary text-sm truncate">{name}</p>
            <p className="text-xs text-text-muted">{review.relativeTime}</p>
          </div>
        </div>
        <GoogleG size={18} />
      </div>
      <Rating value={review.rating} size="sm" className="mb-3" />
      <p className="text-text-secondary text-sm leading-relaxed flex-1 line-clamp-[8]">{review.text}</p>
      {review.url && (
        <a href={review.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary">
          Read on Google <ExternalLink size={12} />
        </a>
      )}
    </div>
  )
}

export default function ReviewsPage() {
  const { data, isLoading } = useReviews()

  return (
    <>
      <Seo
        title="Customer Reviews | BOB Talkies"
        description="See what customers are saying about their private theatre experience at BOB Talkies, Hyderabad. 4.9 stars, 800+ happy celebrations."
        canonical="/reviews"
      />
      <PageShell>
        {/* Rating header */}
        <div className="text-center mb-14">
          {isLoading ? (
            <div className="space-y-3 flex flex-col items-center">
              <Skeleton className="h-16 w-32" />
              <Skeleton className="h-6 w-48" />
            </div>
          ) : data ? (
            <>
              <div className="font-display text-7xl font-bold text-gold-400 mb-2">{data.averageRating.toFixed(1)}</div>
              <Rating value={data.averageRating} size="lg" className="justify-center mb-2" />
              <p className="text-text-secondary">{data.totalCount.toLocaleString('en-IN')} reviews on Google</p>
              {(data.reviewsUrl || data.writeReviewUrl) && (
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {data.reviewsUrl && (
                    <Button asChild variant="secondary" size="sm">
                      <a href={data.reviewsUrl} target="_blank" rel="noopener noreferrer"><GoogleG size={14} /> See all on Google</a>
                    </Button>
                  )}
                  {data.writeReviewUrl && (
                    <Button asChild variant="secondary" size="sm">
                      <a href={data.writeReviewUrl} target="_blank" rel="noopener noreferrer"><PenLine size={14} /> Write a review</a>
                    </Button>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {data?.googleReviews && data.googleReviews.length > 0 && (
          <section className="mb-16">
            <SectionHeader title="Latest on Google" centered />
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.googleReviews.map((review) => <GoogleReviewCard key={review.id} review={review} />)}
            </div>
          </section>
        )}

        <SectionHeader title="What Our Guests Are Saying" centered />

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-56 w-full" rounded="lg" />)}
          </div>
        ) : data ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((review) => (
              <div key={review.id} className="bg-bg-surface border border-border-subtle rounded-card p-6 flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gold-500/20 border border-gold-500/30 flex items-center justify-center font-bold text-gold-400">
                      {review.name[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-text-primary text-sm">{review.name}</p>
                      <p className="text-xs text-text-muted">{new Date(review.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</p>
                    </div>
                  </div>
                  <Rating value={review.rating} size="sm" />
                </div>
                <p className="text-text-secondary text-sm leading-relaxed flex-1 mb-3">"{review.text}"</p>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="gold">{review.occasion}</Badge>
                  <Badge variant="muted">{review.theatreName}</Badge>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-16 text-center">
          <p className="text-text-secondary mb-6">Ready to create your own story?</p>
          <Button asChild size="xl">
            <Link to="/book">Book Your Private Theatre</Link>
          </Button>
        </div>
      </PageShell>
    </>
  )
}
