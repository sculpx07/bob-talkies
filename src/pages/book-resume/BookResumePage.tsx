import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '@/lib/api/client'
import type { FoodLine } from '@/schemas/food'
import { useToast } from '@/components/ui/Toast'
import { useBooking } from '@/features/booking/state/booking.context'

/** What the visitor had picked (GET /booking-drafts/resume/:token). */
interface Resume {
  occasion: string
  guests: number | null
  kids: number | null
  date: string
  theatreId: string
  theatreSlug: string
  slotId: string
  /** the slot they wanted has been booked since */
  slotTaken: boolean
  decoration: boolean | null
  addonIds: string[]
  food: FoodLine[]
  name: string
  mobile: string
}

/** /book/resume/:token - the link in an unfinished-booking reminder: fills the form in again. */
export default function BookResumePage() {
  const { token = '' } = useParams()
  const { dispatch } = useBooking()
  const { toast } = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    api.get<Resume>(`/booking-drafts/resume/${encodeURIComponent(token)}`)
      .then((r) => {
        if (!active) return
        // order matters: guests and date clear whatever is chosen after them
        dispatch({ type: 'RESET' })
        if (r.occasion) dispatch({ type: 'SET_OCCASION', occasion: r.occasion })
        if (r.guests) dispatch({ type: 'SET_GUESTS', guests: r.guests })
        if (r.kids) dispatch({ type: 'SET_KIDS', kids: r.kids })
        if (r.date) dispatch({ type: 'SET_DATE', date: r.date })
        if (r.theatreId && r.slotId) {
          dispatch({ type: 'SET_THEATRE_SLOT', theatreId: r.theatreId, theatreSlug: r.theatreSlug, slotId: r.slotId })
          if (r.addonIds.length) dispatch({ type: 'SET_ADDONS', addonIds: r.addonIds })
          if (r.food?.length) dispatch({ type: 'SET_FOOD', food: r.food })
        }
        if (r.decoration !== null) dispatch({ type: 'SET_DECORATION', decoration: r.decoration })
        dispatch({ type: 'SET_CUSTOMER', name: r.name, mobile: r.mobile, email: '', instructions: '', consentTnC: false, consentWhatsapp: true })
        dispatch({ type: 'GO_STEP', step: r.slotId ? 4 : 3 })

        if (r.slotTaken) toast('warning', 'That time slot is now taken', 'Please pick another one.')
        else if (!r.date) toast('info', 'Pick a date to continue', 'The date is not set or has passed.')
        if (r.occasion && r.date) navigate('/book', { replace: true })
        else navigate('/', { replace: true, state: { highlightPlan: true } })
      })
      .catch(() => {
        if (!active) return
        toast('info', 'This link has expired', 'Start your booking again below.')
        navigate('/', { replace: true, state: { highlightPlan: true } })
      })
    return () => { active = false }
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="flex min-h-screen items-center justify-center bg-[#430948] text-white">Opening your booking…</div>
}
