import { lazy, Suspense } from 'react'
import { Navigate, createBrowserRouter, Outlet, ScrollRestoration } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { SavedDrawer } from '@/components/layout/SavedDrawer'
import { Footer } from '@/components/layout/Footer'
import { MobileBottomBar } from '@/components/layout/MobileBottomBar'
import { WhatsAppFab } from '@/components/layout/WhatsAppFab'
import { VibeHallFab } from '@/components/layout/VibeHallFab'
import { ScrollToTop } from '@/components/layout/ScrollToTop'
import { ErrorBoundary } from './error-boundary'
import { TrackingListener } from '@/features/tracking/TrackingListener'
import { MarketingTags } from '@/features/tracking/MarketingTags'
import { PromoStrip } from '@/components/layout/PromoStrip'
import {
  HomeSkeleton,
  TheatresSkeleton,
  DetailPageSkeleton,
  BookSkeleton,
  BookSuccessSkeleton,
  MyBookingSkeleton,
  OffersSkeleton,
  GallerySkeleton,
  ReviewsSkeleton,
  RewardsSkeleton,
  LocationsSkeleton,
  OccasionSkeleton,
  VibeHallSkeleton,
  SearchSkeleton,
  ContentPageSkeleton,
} from '@/components/ui/PageSkeletons'

const lazy_ = (
  factory: () => Promise<{ default: React.ComponentType }>,
  Fallback: React.ComponentType,
) => {
  const C = lazy(factory)
  return () => (
    <Suspense fallback={<Fallback />}>
      <C />
    </Suspense>
  )
}

// Lazy page imports — each wired to its matching skeleton
const Home = lazy_(() => import('@/pages/home/HomePage'), HomeSkeleton)
const Theatres = lazy_(() => import('@/pages/theatres/TheatresPage'), TheatresSkeleton)
const TheatreDetail = lazy_(() => import('@/pages/theatre-detail/TheatreDetailPage'), DetailPageSkeleton)
const Celebrations = lazy_(() => import('@/pages/celebrations/CelebrationsPage'), OccasionSkeleton)
const Entertainment = lazy_(() => import('@/pages/celebrations/EntertainmentPage'), OccasionSkeleton)
const Occasion = lazy_(() => import('@/pages/occasion/OccasionPage'), OccasionSkeleton)
const Packages = lazy_(() => import('@/pages/packages/PackagesPage'), ContentPageSkeleton)
const Offers = lazy_(() => import('@/pages/offers/OffersPage'), OffersSkeleton)
const Gallery = lazy_(() => import('@/pages/gallery/GalleryPage'), GallerySkeleton)
const Reviews = lazy_(() => import('@/pages/reviews/ReviewsPage'), ReviewsSkeleton)
const Locations = lazy_(() => import('@/pages/locations/LocationsPage'), LocationsSkeleton)
const LocationDetail = lazy_(() => import('@/pages/location-detail/LocationDetailPage'), DetailPageSkeleton)
const Search = lazy_(() => import('@/pages/search/SearchPage'), SearchSkeleton)
const Book = lazy_(() => import('@/pages/book/BookPage'), BookSkeleton)
const BookSuccess = lazy_(() => import('@/pages/book-success/BookSuccessPage'), BookSuccessSkeleton)
const BookResume = lazy_(() => import('@/pages/book-resume/BookResumePage'), BookSkeleton)
const BookFailed = lazy_(() => import('@/pages/book-failed/BookFailedPage'), BookSuccessSkeleton)
const BookPackage = lazy_(() => import('@/pages/book-package/PackageBookPage'), BookSkeleton)
const PaymentReturn = lazy_(() => import('@/pages/payment-return/PaymentReturnPage'), BookSuccessSkeleton)
const MyBooking = lazy_(() => import('@/pages/my-booking/MyBookingPage'), MyBookingSkeleton)
const MyBookingDetail = lazy_(() => import('@/pages/my-booking/MyBookingDetailPage'), MyBookingSkeleton)
const EditBooking = lazy_(() => import('@/pages/my-booking/EditBookingPage'), BookSkeleton)
const PayBalance = lazy_(() => import('@/pages/my-booking/PayBalancePage'), BookSuccessSkeleton)
const Pass = lazy_(() => import('@/pages/pass/PassPage'), ContentPageSkeleton)
// a booking our team sent on WhatsApp: hold the slot and pay
const PayLink = lazy_(() => import('@/pages/pay/PayLinkPage'), BookSuccessSkeleton)
const About = lazy_(() => import('@/pages/about/AboutPage'), ContentPageSkeleton)
const Contact = lazy_(() => import('@/pages/contact/ContactPage'), ContentPageSkeleton)
const VibeHall = lazy_(() => import('@/pages/vibe-hall/VibeHallPage'), VibeHallSkeleton)
const Faq = lazy_(() => import('@/pages/faq/FaqPage'), ContentPageSkeleton)
const Blog = lazy_(() => import('@/pages/blog/BlogPage'), ContentPageSkeleton)
const BlogPost = lazy_(() => import('@/pages/blog-post/BlogPostPage'), ContentPageSkeleton)
const Legal = lazy_(() => import('@/pages/legal/LegalPage'), ContentPageSkeleton)
const Personalise = lazy_(() => import('@/pages/personalise/PersonalisePage'), ContentPageSkeleton)
const Rewards = lazy_(() => import('@/pages/rewards/RewardsPage'), RewardsSkeleton)
const Landing = lazy_(() => import('@/pages/landing/LandingPage'), ContentPageSkeleton)
const Checkin = lazy_(() => import('@/pages/checkin/CheckinPage'), ContentPageSkeleton)
const TrackingLink = lazy_(() => import('@/pages/tracking-link/TrackingLinkPage'), ContentPageSkeleton)
const Invoice = lazy_(() => import('@/pages/invoice/InvoicePage'), ContentPageSkeleton)
const NotFound = lazy_(() => import('@/pages/not-found/NotFoundPage'), ContentPageSkeleton)

function RootLayout() {
  return (
    <ErrorBoundary>
      <div className="relative isolate">
        <PromoStrip />
        <Header />
        <SavedDrawer />
        <Outlet />
        <Footer />
        <MobileBottomBar />
        <WhatsAppFab />
        <VibeHallFab />
        <ScrollToTop />
        <ScrollRestoration />
        <TrackingListener />
        <MarketingTags />
      </div>
    </ErrorBoundary>
  )
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'theatres', element: <Theatres /> },
      { path: 'theatres/:slug', element: <TheatreDetail /> },
      { path: 'celebrations', element: <Celebrations /> },
      { path: 'celebrations/:occasion', element: <Occasion /> },
      { path: 'entertainment', element: <Entertainment /> },
      { path: 'entertainment/:occasion', element: <Occasion /> },
      { path: 'packages', element: <Packages /> },
      { path: 'offers', element: <Offers /> },
      { path: 'gallery', element: <Gallery /> },
      { path: 'reviews', element: <Reviews /> },
      { path: 'locations', element: <Locations /> },
      { path: 'locations/:slug', element: <LocationDetail /> },
      { path: 'search', element: <Search /> },
      { path: 'book', element: <Book /> },
      // the link in an unfinished-booking reminder
      { path: 'book/resume/:token', element: <BookResume /> },
      // package booking: its own flow beside /book (features/package-booking)
      { path: 'book/package/:packageId', element: <BookPackage /> },
      { path: 'book/success/:bookingId', element: <BookSuccess /> },
      { path: 'book/failed/:bookingId', element: <BookFailed /> },
      // after a Cashfree payment (popup closed, or Cashfree's redirect: ?order_id=...)
      { path: 'book/payment-return', element: <PaymentReturn /> },
      { path: 'my-booking', element: <MyBooking /> },
      { path: 'my-booking/:bookingId', element: <MyBookingDetail /> },
      { path: 'my-booking/:bookingId/edit', element: <EditBooking /> },
      { path: 'my-booking/:bookingId/pay', element: <PayBalance /> },
      { path: 'pass/:token', element: <Pass /> },
      { path: 'pay/:token', element: <PayLink /> },
      { path: 'about', element: <About /> },
      { path: 'about-us', element: <Navigate to="/about" replace /> }, // address of the old website
      { path: 'contact', element: <Contact /> },
      { path: 'vibe-hall', element: <VibeHall /> },
      { path: 'faq', element: <Faq /> },
      { path: 'checkin', element: <Checkin /> },
      { path: 'blog', element: <Blog /> },
      { path: 'blog/:slug', element: <BlogPost /> },
      { path: 'personalise', element: <Personalise /> },
      { path: 'rewards', element: <Rewards /> },
      { path: 'terms', element: <Legal /> },
      { path: 'privacy', element: <Legal /> },
      { path: 'refund-policy', element: <Legal /> },
      // SEO landing pages use Occasion template
      { path: 'private-theatre-hyderabad', element: <Occasion /> },
      { path: 'private-theatre-kukatpally', element: <Occasion /> },
      { path: 'private-theatre-birthday-hyderabad', element: <Occasion /> },
      { path: 'private-theatre-for-couples', element: <Occasion /> },
      { path: 'anniversary-celebration-hyderabad', element: <Occasion /> },
      { path: 'date-night-hyderabad', element: <Occasion /> },
      { path: 'proposal-venue-hyderabad', element: <Occasion /> },
      { path: 'private-party-hall-hyderabad', element: <Occasion /> },
      { path: 'corporate-event-venue-hyderabad', element: <Occasion /> },
      // campaign landing pages made in Admin → Campaigns
      { path: 'lp/:slug', element: <Landing /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  // a tracking link / QR code: forwards at once, so no header, footer or page tracking
  { path: 'q/:code', element: <ErrorBoundary><TrackingLink /></ErrorBoundary> },
  // the printable invoice: a page of its own, without the site's header and footer
  { path: 'invoice/:bookingId', element: <ErrorBoundary><Invoice /></ErrorBoundary> },
])
