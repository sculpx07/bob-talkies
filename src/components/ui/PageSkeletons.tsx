/**
 * Page-specific shimmer skeletons — shown while each lazy chunk loads on refresh.
 * Each mirrors the visual structure of its real page so the transition feels seamless.
 */

const SHIMMER = `
  @keyframes skShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
  .sk{animation:skShimmer 1.6s linear infinite;
      background:linear-gradient(90deg,rgba(255,255,255,0.055) 0%,rgba(255,255,255,0.13) 50%,rgba(255,255,255,0.055) 100%);
      background-size:200% 100%;border-radius:8px}
  .skl{animation:skShimmer 1.6s linear infinite;
       background:linear-gradient(90deg,rgba(0,0,0,0.055) 0%,rgba(0,0,0,0.11) 50%,rgba(0,0,0,0.055) 100%);
       background-size:200% 100%;border-radius:8px}
`

function Dark({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg,#2a0430 0%,#430948 100%)', paddingTop: 80, ...style }}>
      <style>{SHIMMER}</style>
      {children}
    </div>
  )
}
function Light({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: '#fdf6ff', paddingTop: 80 }}>
      <style>{SHIMMER}</style>
      {children}
    </div>
  )
}

/* ── HOME ── */
export function HomeSkeleton() {
  return (
    <Dark>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px', textAlign: 'center' }}>
        {/* badge */}
        <div className="sk" style={{ height: 24, width: 220, margin: '0 auto 20px', borderRadius: 99 }} />
        {/* headline */}
        <div className="sk" style={{ height: 56, width: '65%', margin: '0 auto 12px' }} />
        <div className="sk" style={{ height: 56, width: '50%', margin: '0 auto 44px' }} />
        {/* quick-book pill */}
        <div className="sk" style={{ height: 80, borderRadius: 99, maxWidth: 820, margin: '0 auto 56px' }} />
      </div>
      {/* theatre cards row */}
      <div style={{ display: 'flex', gap: 16, padding: '0 24px 48px', maxWidth: 1200, margin: '0 auto', overflowX: 'hidden' }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ flexShrink: 0, width: 300 }}>
            <div className="sk" style={{ height: 180, borderRadius: 16, marginBottom: 10 }} />
            <div className="sk" style={{ height: 18, width: '70%', marginBottom: 8 }} />
            <div className="sk" style={{ height: 14, width: '50%', marginBottom: 10 }} />
            <div className="sk" style={{ height: 38, borderRadius: 10 }} />
          </div>
        ))}
      </div>
      {/* celebration carousel heading + strips */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px 40px' }}>
        <div className="sk" style={{ height: 36, width: 260, marginBottom: 20 }} />
        <div style={{ display: 'flex', gap: 14, overflowX: 'hidden', marginBottom: 14 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="sk" style={{ flexShrink: 0, width: 220, height: 290, borderRadius: 16 }} />)}
        </div>
        <div style={{ display: 'flex', gap: 14, overflowX: 'hidden' }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="sk" style={{ flexShrink: 0, width: 220, height: 290, borderRadius: 16 }} />)}
        </div>
      </div>
    </Dark>
  )
}

/* ── THEATRES LIST ── */
export function TheatresSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 42, width: 300, marginBottom: 8 }} />
        <div className="skl" style={{ height: 18, width: 180, marginBottom: 32 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 24 }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} style={{ borderRadius: 20, overflow: 'hidden', background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
              <div className="skl" style={{ height: 200, borderRadius: 0 }} />
              <div style={{ padding: 18 }}>
                <div className="skl" style={{ height: 20, width: '70%', marginBottom: 8 }} />
                <div className="skl" style={{ height: 14, width: '50%', marginBottom: 12 }} />
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <div className="skl" style={{ height: 24, width: 60, borderRadius: 99 }} />
                  <div className="skl" style={{ height: 24, width: 76, borderRadius: 99 }} />
                </div>
                <div className="skl" style={{ height: 40, borderRadius: 10 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Light>
  )
}

/* ── THEATRE / LOCATION DETAIL ── */
export function DetailPageSkeleton() {
  return (
    <Light>
      <div className="skl" style={{ height: 420 }} />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '1fr 320px', gap: 32 }}>
        <div>
          <div className="skl" style={{ height: 36, width: '55%', marginBottom: 12 }} />
          <div className="skl" style={{ height: 16, width: '90%', marginBottom: 7 }} />
          <div className="skl" style={{ height: 16, width: '75%', marginBottom: 24 }} />
          <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
            {[80, 100, 72].map((w, i) => <div key={i} className="skl" style={{ height: 28, width: w, borderRadius: 99 }} />)}
          </div>
          <div className="skl" style={{ height: 160, borderRadius: 14 }} />
        </div>
        <div className="skl" style={{ borderRadius: 20, minHeight: 280 }} />
      </div>
    </Light>
  )
}

/* ── BOOK (wizard) ── */
export function BookSkeleton() {
  return (
    <Dark>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 24px' }}>
        {/* step kicker + title */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="sk" style={{ height: 28, width: 200, margin: '0 auto 10px', borderRadius: 99 }} />
          <div className="sk" style={{ height: 46, width: 320, margin: '0 auto' }} />
        </div>
        {/* stepper pill */}
        <div className="sk" style={{ height: 66, borderRadius: 24, maxWidth: 720, margin: '0 auto 32px' }} />
        {/* content + sidebar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 28 }}>
          <div className="sk" style={{ minHeight: 440, borderRadius: 28 }} />
          <div className="sk" style={{ borderRadius: 28, minHeight: 300 }} />
        </div>
      </div>
    </Dark>
  )
}

/* ── BOOK SUCCESS ── */
export function BookSuccessSkeleton() {
  return (
    <Dark style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ maxWidth: 560, width: '100%', padding: '0 24px', textAlign: 'center' }}>
        <div className="sk" style={{ height: 80, width: 80, borderRadius: '50%', margin: '0 auto 24px' }} />
        <div className="sk" style={{ height: 38, width: '65%', margin: '0 auto 12px' }} />
        <div className="sk" style={{ height: 18, width: '50%', margin: '0 auto 32px' }} />
        <div className="sk" style={{ height: 240, borderRadius: 20, marginBottom: 20 }} />
        <div className="sk" style={{ height: 50, borderRadius: 14 }} />
      </div>
    </Dark>
  )
}

/* ── MY BOOKING ── */
export function MyBookingSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 36, width: 240, marginBottom: 24 }} />
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="skl" style={{ height: 20, width: '45%' }} />
              <div className="skl" style={{ height: 24, width: 72, borderRadius: 99 }} />
            </div>
            <div className="skl" style={{ height: 14, width: '60%', marginBottom: 7 }} />
            <div className="skl" style={{ height: 14, width: '40%', marginBottom: 16 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="skl" style={{ height: 36, width: 100, borderRadius: 10 }} />
              <div className="skl" style={{ height: 36, width: 100, borderRadius: 10 }} />
            </div>
          </div>
        ))}
      </div>
    </Light>
  )
}

/* ── OFFERS ── */
export function OffersSkeleton() {
  return (
    <Dark>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        <div className="sk" style={{ height: 36, width: 220, marginBottom: 8 }} />
        <div className="sk" style={{ height: 16, width: 150, marginBottom: 32 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="sk" style={{ height: 180, borderRadius: 16 }} />)}
        </div>
      </div>
    </Dark>
  )
}

/* ── GALLERY ── */
export function GallerySkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 42, width: 240, margin: '0 auto 32px' }} />
        <div style={{ columns: 3, columnGap: 16 }}>
          {[220, 160, 300, 180, 260, 200, 280, 170, 240].map((h, i) => (
            <div key={i} className="skl" style={{ height: h, borderRadius: 14, marginBottom: 16, breakInside: 'avoid' }} />
          ))}
        </div>
      </div>
    </Light>
  )
}

/* ── REVIEWS ── */
export function ReviewsSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 42, width: 220, margin: '0 auto 32px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 20 }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} style={{ background: '#fff', borderRadius: 20, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <div className="skl" style={{ height: 42, width: 42, borderRadius: '50%', flexShrink: 0 }} />
                <div>
                  <div className="skl" style={{ height: 16, width: 110, marginBottom: 6 }} />
                  <div className="skl" style={{ height: 12, width: 72, borderRadius: 99 }} />
                </div>
              </div>
              <div className="skl" style={{ height: 14, width: '95%', marginBottom: 6 }} />
              <div className="skl" style={{ height: 14, width: '82%', marginBottom: 6 }} />
              <div className="skl" style={{ height: 14, width: '65%' }} />
            </div>
          ))}
        </div>
      </div>
    </Light>
  )
}

/* ── REWARDS ── */
export function RewardsSkeleton() {
  return (
    <Dark>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px' }}>
        <div className="sk" style={{ height: 170, borderRadius: 24, marginBottom: 28 }} />
        <div className="sk" style={{ height: 28, width: 180, marginBottom: 18 }} />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div className="sk" style={{ height: 16, width: 200, marginBottom: 6 }} />
              <div className="sk" style={{ height: 12, width: 110 }} />
            </div>
            <div className="sk" style={{ height: 22, width: 64, borderRadius: 99 }} />
          </div>
        ))}
      </div>
    </Dark>
  )
}

/* ── LOCATIONS ── */
export function LocationsSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 42, width: 260, marginBottom: 32 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 24 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ borderRadius: 20, overflow: 'hidden', background: '#fff', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
              <div className="skl" style={{ height: 220, borderRadius: 0 }} />
              <div style={{ padding: 20 }}>
                <div className="skl" style={{ height: 22, width: '65%', marginBottom: 10 }} />
                <div className="skl" style={{ height: 14, width: '90%', marginBottom: 7 }} />
                <div className="skl" style={{ height: 14, width: '55%', marginBottom: 18 }} />
                <div className="skl" style={{ height: 42, borderRadius: 10 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Light>
  )
}

/* ── OCCASION / CELEBRATIONS ── */
export function OccasionSkeleton() {
  return (
    <Dark>
      <div className="sk" style={{ height: 360 }} />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px', textAlign: 'center' }}>
        <div className="sk" style={{ height: 38, width: '50%', margin: '0 auto 12px' }} />
        <div className="sk" style={{ height: 18, width: '70%', margin: '0 auto 32px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="sk" style={{ height: 120, borderRadius: 16 }} />)}
        </div>
      </div>
    </Dark>
  )
}

/* ── VIBE HALL ── */
export function VibeHallSkeleton() {
  return (
    <Dark>
      <div className="sk" style={{ height: 400 }} />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px', textAlign: 'center' }}>
        <div className="sk" style={{ height: 42, width: '50%', margin: '0 auto 16px' }} />
        <div className="sk" style={{ height: 18, width: '72%', margin: '0 auto 32px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          {[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 160, borderRadius: 16 }} />)}
        </div>
      </div>
    </Dark>
  )
}

/* ── SEARCH ── */
export function SearchSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>
        <div className="skl" style={{ height: 54, borderRadius: 14, marginBottom: 28 }} />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 20, background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
            <div className="skl" style={{ height: 90, width: 120, borderRadius: 10, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div className="skl" style={{ height: 20, width: '55%', marginBottom: 8 }} />
              <div className="skl" style={{ height: 14, width: '80%', marginBottom: 6 }} />
              <div className="skl" style={{ height: 14, width: '40%' }} />
            </div>
          </div>
        ))}
      </div>
    </Light>
  )
}

/* ── LANDING / CONTENT (FAQ, About, Contact, Blog, Legal, Packages) ── */
export function ContentPageSkeleton() {
  return (
    <Light>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '40px 24px' }}>
        <div className="skl" style={{ height: 46, width: '55%', margin: '0 auto 12px' }} />
        <div className="skl" style={{ height: 20, width: '70%', margin: '0 auto 44px' }} />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ marginBottom: 30 }}>
            <div className="skl" style={{ height: 24, width: '45%', marginBottom: 10 }} />
            <div className="skl" style={{ height: 14, width: '95%', marginBottom: 6 }} />
            <div className="skl" style={{ height: 14, width: '86%', marginBottom: 6 }} />
            <div className="skl" style={{ height: 14, width: '72%' }} />
          </div>
        ))}
      </div>
    </Light>
  )
}
