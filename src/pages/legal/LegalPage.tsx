import { useParams, useLocation } from 'react-router-dom'
import { Seo } from '@/components/seo/Seo'
import { PageShell } from '@/components/layout/PageShell'
import { useCallNumber, useContact } from '@/features/site/api'

const LEGAL_CONTENT: Record<string, { title: string; seoTitle: string; lastUpdated: string; sections: { heading: string; body: string }[] }> = {
  terms: {
    title: 'Terms & Conditions',
    seoTitle: 'Terms & Conditions | BOB Talkies',
    lastUpdated: '16 December 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: `By booking a theatre at BOB Talkies ("BOB Talkies", "we", "our", "us"), you agree to these Terms & Conditions. If you do not agree, please do not proceed with a booking. These terms govern all bookings made through our website, WhatsApp, or any other channel.`,
      },
      {
        heading: '2. Advance Payment & Booking Policy',
        body: `All bookings require an advance payment at the time of reservation. The advance amount varies based on the selected venue:\n\nDelight Hall: ₹1,000\nHeavens Hall: ₹1,000\nFilmdom Hall: ₹1,000\nCosmos Hall: ₹1,250\nVibe Hall: ₹2,000\n\nThe remaining balance must be paid either before or on the day of the event.\n\nPlease note that bookings are considered confirmed only after the advance payment has been successfully received.\n\nAccepted Payment Methods\nWe accept the following payment methods through our secure payment gateway:\n\nUPI\nCredit Cards\nDebit Cards\nNet Banking`,
      },
      {
        heading: '3. Cancellation & Refund Policy',
        body: `Cancellations made at least 72 hours (3 days) before the scheduled booking time are eligible for a ₹1,000 refund for Delight, Heavens, Filmdom, and Cosmos Halls.\n\nFor Vibe Hall, only ₹1,000 out of the ₹2,000 advance payment is refundable. The remaining ₹1,000 is non-refundable.\n\nRefunds will be processed as per the applicable refund procedure.\n\nRescheduling is allowed subject to availability; one free reschedule is permitted per booking with at least 48 hours notice.`,
      },
      {
        heading: '4. Permitted Use',
        body: `Our theatres are for personal, private celebrations only. Commercial filming, live streaming, subletting, or use for unlawful purposes is strictly prohibited. All guests must be 18+ or accompanied by a guardian. We reserve the right to refuse entry or terminate a booking without refund if our terms are violated.`,
      },
      {
        heading: '5. Conduct & Responsibility',
        body: `Guests are responsible for the conduct of all members in their party. Any damage caused to our equipment, furniture, or premises will be charged at full replacement or repair cost. We are not responsible for any personal belongings left on our premises. Alcohol is permitted in designated theatres only; please confirm with us at the time of booking.`,
      },
      {
        heading: '6. Liability',
        body: `BOB Talkies is not liable for any indirect, incidental, or consequential damages arising from the use of our services. Our maximum liability is limited to the amount paid for the booking in question. We reserve the right to cancel a booking in exceptional circumstances (force majeure, technical failure); in such cases, a full refund will be issued.`,
      },
      {
        heading: '7. Privacy',
        body: `Your personal data is processed in accordance with our Privacy Policy. By making a booking, you consent to us contacting you regarding your booking and, with your explicit consent, promotional communications.`,
      },
      {
        heading: '8. Governing Law',
        body: `These terms are governed by the laws of Telangana, India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.`,
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    seoTitle: 'Privacy Policy | BOB Talkies',
    lastUpdated: '1 January 2025',
    sections: [
      {
        heading: '1. Information We Collect',
        body: `We collect information you provide directly: name, mobile number, email address, and booking details. We also collect usage data automatically (pages visited, referring URL, device type) using cookies and analytics tools. We do not collect payment card details directly — payments are processed by our PCI-DSS-compliant payment partner.`,
      },
      {
        heading: '2. How We Use Your Information',
        body: `We use your information to process and confirm bookings, send booking-related communications (confirmations, reminders, e-passes), handle support queries, improve our services, and — with your consent — send promotional offers and event updates.`,
      },
      {
        heading: '3. Data Sharing',
        body: `We do not sell your personal data. We share data only with service providers who assist our operations (payment gateway, SMS provider, email service) under data processing agreements. We may disclose data if required by law or to protect our rights.`,
      },
      {
        heading: '4. Cookies',
        body: `We use strictly necessary cookies (session management), analytics cookies (Google Analytics — opted in via our cookie banner), and marketing cookies (Google Ads remarketing — opted in via our cookie banner). You can manage cookie preferences at any time via the cookie settings link in our footer.`,
      },
      {
        heading: '5. Data Retention',
        body: `Booking records are retained for 7 years for accounting and legal compliance. Marketing preferences and analytics data are retained for up to 2 years. You may request deletion of your personal data at any time (subject to legal retention requirements) by emailing privacy@bobtalkies.com.`,
      },
      {
        heading: '6. Your Rights',
        body: `Under applicable law you have the right to access, correct, delete, or port your personal data, and to withdraw consent for marketing. To exercise your rights, email privacy@bobtalkies.com with your registered mobile number.`,
      },
      {
        heading: '7. Security',
        body: `We use industry-standard encryption (TLS) for data in transit. Access to personal data is restricted to authorised personnel. Despite our best efforts, no transmission over the internet is 100% secure.`,
      },
      {
        heading: '8. Contact',
        body: `For privacy queries, contact our Data Protection Officer at privacy@bobtalkies.com or write to: BOB Talkies, Kukatpally Housing Board Colony, Kukatpally, Hyderabad — 500072.`,
      },
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    seoTitle: 'Refund & Cancellation Policy | BOB Talkies',
    lastUpdated: '15 December 2026',
    sections: [
      {
        heading: 'Overview',
        body: `Please note that our refund policy has been revised. Kindly refer to the updated terms below for the latest conditions.\n\nAn advance payment is collected to confirm your booking (amounts vary by hall — see Section 1). If you cancel at least 72 hours before your scheduled booking time, the refundable portion of the advance will be returned (see Section 2).\n\nRefunds are not provided for cancellations made within the 72-hour window, no-shows, or late arrivals.`,
      },
      {
        heading: '1. Advance Payment & Booking Confirmation',
        body: `To confirm a booking, an advance payment is required based on the selected hall:\n\nDelight Hall – ₹1,000/–\nHeavens Hall – ₹1,000/–\nFilmdom Hall – ₹1,000/–\nCosmos Hall – ₹1,250/–\nVibe Hall – ₹2,000/–\n\nThe booking will be confirmed only after the required advance payment has been received.`,
      },
      {
        heading: '2. Cancellation & Refund Eligibility',
        body: `If you need to cancel your booking, you may be eligible for a refund depending on when the cancellation request is made.\n\nRefund Eligibility: If the booking is cancelled at least 72 hours (3 days) before the scheduled booking time, the following advance amounts will be refunded:\n\nDelight Hall – ₹1,000/– refunded\nHeavens Hall – ₹1,000/– refunded\nFilmdom Hall – ₹1,000/– refunded\nCosmos Hall – ₹1,000/– refunded\nVibe Hall – ₹1,000/– refunded\n\nNote: For Vibe Hall, the advance payment is ₹2,000/–, but the refundable amount is ₹1,000/–. The remaining ₹1,000/– is non-refundable under this policy.\n\nRefunds will be processed according to the applicable refund procedure.`,
      },
      {
        heading: '3. Non-Refundable Scenarios',
        body: `Refunds will not be provided under the following circumstances:\n\nLate Cancellations: If you cancel within 72 hours of your booking time.\n\nNo-Shows: If you fail to attend your scheduled booking without prior notice.\n\nLate Arrivals & Shortened Bookings: No refund or adjustments will be provided.`,
      },
      {
        heading: '4. How to Request a Cancellation & Refund',
        body: `If you need to cancel your booking, kindly reach out to us at the earliest via WhatsApp (9888 99 49 89), so that we can facilitate your refund. Refunds will be processed within 7 business days upon receipt of your cancellation request.`,
      },
      {
        heading: '5. Refund Processing Timeline',
        body: `Refunds will be processed within 7 business days after the cancellation request is received.\n\nThe refunded amount will be issued via the original payment method or an alternative method as agreed upon.`,
      },
      {
        heading: '6. Exceptions & Special Considerations',
        body: `Force Majeure: In cases of natural disasters, government restrictions, or technical failures, BOB Talkies reserves the right to issue refunds or reschedule bookings at its discretion.\n\nManagement Discretion: Any refunds outside the scope of this policy will be decided at the sole discretion of BOB Talkies.`,
      },
      {
        heading: 'Contact Us',
        body: `If you have any inquiries or concerns regarding our refund policy, please feel free to contact us. We are dedicated to assisting you!\n\n📞 WhatsApp: 9888 99 49 89\n\n📍 BOB Talkies (Private Theatres)\nPlot 2 & 3, 4th Floor, SR A2Z Heights\nGokul Plots Junction, near KPHB 9th Phase\nKukatpally, Hyderabad – 500085`,
      },
    ],
  },
}

export default function LegalPage() {
  const contact = useContact()
  const call = useCallNumber()
  const { slug: paramSlug } = useParams<{ slug: string }>()
  const location = useLocation()
  // Support both /legal/:slug and flat routes like /terms, /privacy, /refund-policy
  const pathSlug = location.pathname.replace(/^\//, '')
  const slug = paramSlug ?? (LEGAL_CONTENT[pathSlug] ? pathSlug : undefined)
  const content = LEGAL_CONTENT[slug ?? ''] ?? LEGAL_CONTENT['terms']

  return (
    <>
      <Seo
        title={content.seoTitle}
        description={`Read the ${content.title} for BOB Talkies, Hyderabad's premium private theatre experience.`}
        canonical={`/legal/${slug ?? 'terms'}`}
        noindex
      />
      <PageShell>
        <div className="mx-auto max-w-5xl p-2 sm:p-6 md:px-14 md:py-8">
          <div className="mb-10">
            <p className="text-xs text-[#f5c76a] uppercase tracking-widest font-medium mb-2">Legal</p>
            <h1 className="font-display text-4xl font-medium text-white mb-2 md:text-5xl">{content.title}</h1>
            <p className="text-sm text-white/50">Last updated: {content.lastUpdated}</p>
          </div>

          <div className="space-y-10 md:space-y-12">
            {content.sections.map((section) => (
              <div key={section.heading}>
                <h2 className="font-display text-xl text-white mb-3 md:text-2xl">{section.heading}</h2>
                {section.body.split('\n\n').map((para, i) => (
                  <p key={i} className="text-white/75 leading-relaxed mb-3 text-sm md:text-base whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-14 pt-8 border-t border-white/10">
            <p className="text-xs text-white/50">
              For any questions about this {content.title.toLowerCase()}, contact us at{' '}
              <a href={`mailto:${contact.email}`} className="text-[#f5c76a] hover:underline">{contact.email}</a>{' '}
              or WhatsApp{' '}
              <a href={`https://wa.me/${contact.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-[#f5c76a] hover:underline">{call.display || `+${contact.whatsappNumber}`}</a>.
            </p>
          </div>
        </div>
      </PageShell>
    </>
  )
}
