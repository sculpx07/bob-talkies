import type { ReactNode } from 'react'
import { CalendarCheck, CalendarDays, ClipboardList, Globe, Heart, MapPin, PartyPopper, Phone, User } from 'lucide-react'
import { LOGO_URL } from '@/lib/brand'
import seatsUrl from '@/assets/invoice-header-seats.jpg'
import { formatAmount, formatClock, formatDay, formatIssued, formatMobile, formatRupees, formatUpdated } from './format'
import type { Invoice } from './types'
import './invoice.css'

/**
 * The event confirmation & invoice as one A4 page (it flows onto a second page when there are
 * many add-ons). Only renders what the backend sent: every name, line and amount is dynamic.
 * Styled by invoice.css (not Tailwind) so it prints the same from the website and the admin panel.
 */
export function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const { business: biz, customer, event } = invoice
  const guests = event.kids > 0 ? `${event.guests} (${event.kids} ${event.kids === 1 ? 'kid' : 'kids'})` : String(event.guests)

  return (
    <article className="inv-page" aria-label={`${invoice.title} ${invoice.number ?? ''}`}>
      {invoice.status === 'CANCELLED' && <div className="inv-stamp" aria-hidden="true">{invoice.statusLabel}</div>}

      {/* ---------------------------------------------------------------- header */}
      <header className="inv-header">
        <img className="inv-header-photo" src={seatsUrl} alt="" />
        <div className="inv-header-inner">
          <img className="inv-logo" src={LOGO_URL} alt={biz.name} />
          <span className="inv-header-divider" aria-hidden="true" />
          <div className="inv-brand">
            <p className="inv-brand-name">{biz.name}</p>
            {biz.tagline && <p className="inv-brand-tagline">{biz.tagline}</p>}
            {biz.highlights && <p className="inv-brand-highlights">{biz.highlights}</p>}
          </div>
        </div>
        <svg className="inv-header-wave" viewBox="0 0 800 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40 L0 22 Q400 -12 800 22 L800 40 Z" />
        </svg>
      </header>

      <div className="inv-title-row">
        <span className="inv-title-line" aria-hidden="true" />
        <h1 className="inv-title">
          <CalendarCheck className="inv-title-icon" aria-hidden="true" />
          {invoice.title}
        </h1>
        <span className="inv-title-line" aria-hidden="true" />
      </div>

      {/* ---------------------------------------------------------------- greeting + numbers */}
      <section className="inv-intro">
        <div className="inv-greeting">
          <p className="inv-dear">Dear {customer.name},</p>
          {invoice.intro.map((p) => <p key={p}>{p}</p>)}
        </div>
        <dl className="inv-meta">
          <Meta label="Invoice No." value={invoice.number ?? '—'} />
          <Meta label="Confirmation Date" value={formatIssued(invoice.issuedAt) || '—'} />
          {invoice.updatedAt && <Meta label="Updated" value={formatUpdated(invoice.updatedAt)} />}
          <Meta label="Booking Reference" value={invoice.bookingNumber} />
          {biz.gstin && <Meta label="GSTIN" value={biz.gstin} />}
        </dl>
      </section>

      {/* ---------------------------------------------------------------- customer + event */}
      <section className="inv-cards">
        <Card icon={<User />} title="Customer Details">
          <dl className="inv-pairs">
            <Pair label="Name" value={customer.name} />
            <Pair label="Phone" value={formatMobile(customer.mobile)} />
            {customer.email && <Pair label="Email" value={customer.email} />}
          </dl>
        </Card>
        <Card icon={<CalendarDays />} title="Event Details">
          <div className="inv-event">
            <dl className="inv-pairs">
              {event.occasion && <Pair label="Occasion" value={event.occasion} />}
              <Pair label="Theatre" value={event.theatreName} />
              <Pair label="Event Date" value={formatDay(event.date)} />
            </dl>
            <dl className="inv-pairs inv-pairs-small">
              <Pair label="Event Time" value={`${formatClock(event.startTime)} – ${formatClock(event.endTime)}`} />
              <Pair label="Expected Guests" value={guests} />
            </dl>
          </div>
        </Card>
      </section>

      {/* ---------------------------------------------------------------- items */}
      <table className="inv-table">
        <thead>
          <tr>
            <th className="inv-col-no">S. No.</th>
            <th className="inv-col-desc">Description</th>
            <th className="inv-col-qty">Qty</th>
            <th className="inv-col-num">Rate (₹)</th>
            <th className="inv-col-num">Amount (₹)</th>
          </tr>
        </thead>
        {invoice.sections.map((section, i) => (
          <tbody key={section.title ?? i}>
            {section.title && (
              <tr className="inv-section-row">
                <td />
                <td colSpan={4}>{section.title}</td>
              </tr>
            )}
            {section.items.map((item) => (
              <tr key={item.no}>
                <td className="inv-col-no">{item.no}</td>
                <td className="inv-col-desc">{item.description}</td>
                <td className="inv-col-qty">{item.quantity}</td>
                <td className="inv-col-num">{formatAmount(item.unitPaise)}</td>
                <td className="inv-col-num">{formatAmount(item.amountPaise)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      {/* ---------------------------------------------------------------- celebration + totals */}
      <section className={invoice.celebration.items.length ? 'inv-bottom' : 'inv-bottom inv-bottom-single'}>
        {invoice.celebration.items.length > 0 && (
          <div className="inv-celebration">
            <PartyPopper className="inv-celebration-icon" aria-hidden="true" />
            <div>
              <p className="inv-celebration-title">{invoice.celebration.title}</p>
              <ul>
                {invoice.celebration.items.map((item) => (
                  <li key={`${item.label}:${item.value}`}>
                    <span className="inv-celebration-label">{item.label}</span>
                    <span>:</span>
                    <span className="inv-celebration-value">{item.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <table className="inv-summary">
          <tbody>
            {invoice.summary.map((row) => (
              <tr key={`${row.kind}:${row.label}`} className={`inv-sum-${row.kind}`}>
                <th scope="row">
                  {row.label}
                  {row.hint && <span className="inv-sum-hint"> ({row.hint})</span>}
                </th>
                <td>{row.kind === 'balance' ? <span className="inv-balance-pill">{formatRupees(row.amountPaise)}</span> : formatRupees(row.amountPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ---------------------------------------------------------------- notes */}
      {invoice.notes.length > 0 && (
        <section className="inv-notes">
          <p className="inv-notes-title">
            <ClipboardList className="inv-notes-icon" aria-hidden="true" /> Important Notes:
          </p>
          <ul>
            {invoice.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </section>
      )}

      {/* ---------------------------------------------------------------- footer */}
      <footer className="inv-footer">
        {/* the footer's own gradient shows below the curve; the wave only paints the page colour
            above it and the gold line, so there is no seam between the two */}
        <svg className="inv-footer-wave" viewBox="0 0 800 30" preserveAspectRatio="none" aria-hidden="true">
          <path className="inv-footer-wave-page" d="M0 0 H800 V14 Q400 -8 0 14 Z" />
          <path className="inv-footer-wave-gold" d="M0 14 Q400 -8 800 14 V18 Q400 -3 0 18 Z" />
        </svg>
        <div className="inv-footer-inner">
          <div className={biz.address.length > 45 ? 'inv-contact inv-contact-stacked' : 'inv-contact'}>
            {biz.address && <span><MapPin aria-hidden="true" />{biz.address}</span>}
            {biz.phone && <span><Phone aria-hidden="true" />{biz.phone}</span>}
            {biz.website && <span><Globe aria-hidden="true" />{biz.website}</span>}
          </div>
          <div className="inv-thanks">
            <p className="inv-thanks-script">Thank You! <Heart aria-hidden="true" /></p>
            {biz.signOff && <p className="inv-thanks-team">{biz.signOff}</p>}
          </div>
        </div>
      </footer>
    </article>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="inv-meta-row">
      <dt>{label}</dt>
      <dd><span aria-hidden="true">: </span>{value}</dd>
    </div>
  )
}

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="inv-card">
      <p className="inv-card-head"><span className="inv-card-icon" aria-hidden="true">{icon}</span>{title}</p>
      <div className="inv-card-body">{children}</div>
    </div>
  )
}

function Pair({ label, value }: { label: string; value: string }) {
  return (
    <div className="inv-pair">
      <dt>{label}</dt>
      <dd><span aria-hidden="true">: </span>{value}</dd>
    </div>
  )
}
