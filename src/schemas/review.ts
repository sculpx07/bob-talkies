/** GET /reviews: published testimonials plus the overall rating shown above them. */
export interface Review {
  id: string
  name: string
  rating: number
  text: string
  occasion: string
  theatreName: string
  /** '' = not linked to a theatre */
  theatreSlug: string
  /** picture on the theatre pages' review cards; '' = the theatre's first photo */
  photo: string
  /** '' = no video */
  video: string
  date: string
}

/** A review read live from Google (Admin → Settings → Website → Google reviews). Keep the author and link: Google requires the attribution. */
export interface GoogleReview {
  id: string
  authorName: string
  /** the author's Google Maps profile */
  authorUrl: string
  authorPhotoUrl: string
  rating: number
  text: string
  /** "2 weeks ago" */
  relativeTime: string
  publishTime: string | null
  /** the review on Google Maps */
  url: string
}

export interface ReviewData {
  averageRating: number
  totalCount: number
  /** all reviews on Google; '' when unknown */
  reviewsUrl?: string
  /** "write a review" on Google; '' when not connected */
  writeReviewUrl?: string
  /** latest Google reviews (at most 5), [] when Google reviews is off */
  googleReviews?: GoogleReview[]
  data: Review[]
}
