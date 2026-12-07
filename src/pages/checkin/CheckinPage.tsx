import { Seo } from '@/components/seo/Seo'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/Button'
import { Link } from 'react-router-dom'
import { useWhatsappNumber } from '@/features/site/api'
import {
  Ban, Trash2, Flame, CigaretteOff, UtensilsCrossed, Wind, Flower2,
  Sofa, AlertTriangle, Tv2, ShieldCheck, Camera,
} from 'lucide-react'

const RULES = [
  {
    icon: Ban,
    color: '#f87171',
    title: 'Illegal Activities',
    body: 'Any illegal activity, including sexual acts, is strictly prohibited and will attract legal action and a ₹5,000 penalty for deep cleaning.',
  },
  {
    icon: Trash2,
    color: '#34d399',
    title: 'Maintain Cleanliness',
    body: 'Please ensure the theatre premises remain tidy by utilizing the designated dustbin.',
  },
  {
    icon: Flame,
    color: '#fb923c',
    title: 'Prohibited Items',
    body: 'The use of party poppers, snow sprays, sparklers, and candles is strictly prohibited. A penalty of ₹5,000 will be imposed for any violation.',
  },
  {
    icon: CigaretteOff,
    color: '#a78bfa',
    title: 'No Smoking or Drinking',
    body: 'Smoking or drinking is not permitted. A penalty of ₹5,000 will be imposed for non-compliance.',
  },
  {
    icon: UtensilsCrossed,
    color: '#f5c76a',
    title: 'Food and Drinks',
    body: 'Outside food and drinks are strictly prohibited inside the theatres. A minimum penalty of ₹2,000 will be imposed for non-compliance.',
  },
  {
    icon: Wind,
    color: '#38bdf8',
    title: 'Air Conditioner Usage',
    body: 'Please refrain from turning off the air conditioner (AC).',
  },
  {
    icon: Flower2,
    color: '#f472b6',
    title: 'Balloon and Decoration Care',
    body: 'Do not pull or pop balloons. Any disturbance to rose petals or decorations will incur charges starting at a minimum of ₹500.',
  },
  {
    icon: Sofa,
    color: '#c9a84c',
    title: 'Furniture Positioning',
    body: 'Do not relocate tables or recliners from their original positions. A penalty of ₹5,000 will be enforced for violations.',
  },
  {
    icon: AlertTriangle,
    color: '#fbbf24',
    title: 'Property Damage',
    body: 'Any damage to property is chargeable and must be settled immediately during checkout.',
  },
  {
    icon: Tv2,
    color: '#f87171',
    title: 'Audio / Video Systems',
    body: 'Strictly avoid approaching audio, video systems, or the screen. A minimum charge of ₹50,000 will be levied for any resulting damage.',
  },
  {
    icon: ShieldCheck,
    color: '#34d399',
    title: 'Admission Rights',
    body: 'Admission rights are reserved by the management.',
  },
  {
    icon: Camera,
    color: '#a78bfa',
    title: 'Outside Photographers Prohibited',
    body: 'Outside photography and videography are strictly prohibited. We have an in-house photographer to capture your special moments.',
  },
]

export default function CheckinPage() {
  const whatsappNumber = useWhatsappNumber()
  const waLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hi! I have a question about check-in at BOB Talkies.')}`

  return (
    <>
      <Seo
        title="Check-in Instructions | BOB Talkies"
        description="Important check-in instructions and theatre rules at BOB Talkies, Hyderabad. Please read before your visit to ensure a smooth and enjoyable experience."
        canonical="/checkin"
      />
      <PageShell>
        <div className="mb-10 md:mb-14 text-center">
          <p className="text-[#f5c76a] text-sm font-medium tracking-widest uppercase mb-3">Before You Arrive</p>
          <h2 className="font-display text-3xl md:text-4xl text-white leading-tight">Check-in Instructions</h2>
          <p className="text-white/70 mt-3 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            Kindly ensure that you adhere strictly to the provided instructions for the best experience.
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="grid gap-4 sm:grid-cols-2">
            {RULES.map((rule, i) => {
              const Icon = rule.icon
              return (
                <div
                  key={rule.title}
                  className="flex gap-4 rounded-2xl p-5 ring-1 ring-white/10"
                  style={{ background: 'rgba(255,255,255,0.05)' }}
                >
                  <div
                    className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: `${rule.color}22`, border: `1px solid ${rule.color}44` }}
                  >
                    <Icon size={18} style={{ color: rule.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white mb-1">
                      <span className="text-white/40 font-normal mr-1.5">{String(i + 1).padStart(2, '0')}.</span>
                      {rule.title}
                    </p>
                    <p className="text-sm text-white/65 leading-relaxed">{rule.body}</p>
                  </div>
                </div>
              )
            })}
          </div>

          <div
            className="mt-8 rounded-2xl p-6 text-center ring-1 ring-[#c9a84c]/30"
            style={{ background: 'rgba(201,168,76,0.08)' }}
          >
            <p className="text-white/80 text-sm leading-relaxed">
              Please adhere to these instructions to ensure a smooth and enjoyable experience at{' '}
              <span className="text-[#f5c76a] font-semibold">BOB Talkies</span>.{' '}
              Thank you for your cooperation.
            </p>
          </div>

          <div className="mt-10 text-center rounded-2xl p-8 ring-1 ring-white/10" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <h2 className="font-display text-2xl text-white mb-2">Have a question?</h2>
            <p className="text-white/60 mb-6 text-sm">Our team is happy to help before your visit.</p>
            <div className="flex justify-center gap-3 flex-wrap">
              <Button asChild variant="secondary">
                <Link to="/contact">Contact Us</Link>
              </Button>
              <Button asChild variant="whatsapp">
                <a href={waLink} target="_blank" rel="noopener noreferrer">
                  Chat on WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </div>
      </PageShell>
    </>
  )
}
