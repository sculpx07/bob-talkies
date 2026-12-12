import { Link } from 'react-router-dom'
import { MessageCircle, Phone, Plus } from 'lucide-react'
import { Badge, Button, Modal } from '@/admin/components/ui'
import type { SlotAttempt } from '@/admin/features/slots/types'
import { formatDate, formatTime, timeAgo } from '@/admin/lib/utils/date'
import { whatsappLink } from '../utils'

/** The slot the attempts are for (from the board). */
export interface AttemptedSlot {
  theatreId: string
  theatreName: string
  date: string
  slotId: string
  startTime: string
  /** false when the slot is no longer bookable (held, booked or blocked) */
  open: boolean
  attempts: SlotAttempt[]
}

const KIND_LABEL: Record<SlotAttempt['kind'], string> = {
  unfinished_form: 'Left the booking form',
  unpaid_booking: 'Held the slot, did not pay',
}

/** Who tried to book a slot but did not finish, with ways to follow them up. */
export function SlotAttemptsModal({ slot, onClose }: { slot: AttemptedSlot | null; onClose: () => void }) {
  const newBookingUrl = slot ? `/bookings/new?theatre=${slot.theatreId}&date=${slot.date}&slot=${slot.slotId}` : ''
  return (
    <Modal
      open={Boolean(slot)}
      onOpenChange={(o) => !o && onClose()}
      title={slot ? `Tried to book: ${slot.theatreName}, ${formatTime(slot.startTime)}` : ''}
      description={slot ? `${formatDate(slot.date)} · ${slot.attempts.length} ${slot.attempts.length === 1 ? 'person' : 'people'} did not finish` : undefined}
      footer={slot?.open ? (
        <Link to={newBookingUrl} onClick={onClose}><Button leftIcon={<Plus className="h-4 w-4" />}>Book this slot</Button></Link>
      ) : undefined}
    >
      <ul className="divide-y divide-slate-100">
        {slot?.attempts.map((a, i) => (
          <li key={`${a.kind}-${a.mobile || i}`} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-medium text-slate-900">{a.name || 'Visitor (no name yet)'}</p>
              <p className="text-sm text-slate-600">{a.mobile || 'No full mobile number'}{a.guests ? ` · ${a.guests} guests` : ''}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <Badge tone="danger">{KIND_LABEL[a.kind]}</Badge>
                {a.kind === 'unfinished_form' && a.step ? <span>reached step {a.step}</span> : null}
                <span>{timeAgo(a.at)}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {a.mobile && (
                <>
                  <a href={`tel:+91${a.mobile}`}><Button size="sm" variant="secondary" leftIcon={<Phone className="h-4 w-4" />}>Call</Button></a>
                  <a href={whatsappLink(a.mobile)} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" leftIcon={<MessageCircle className="h-4 w-4" />}>WhatsApp</Button></a>
                </>
              )}
              {a.leadId && <Link to={`/leads/${a.leadId}`} onClick={onClose}><Button size="sm" variant="ghost">Lead</Button></Link>}
              {a.bookingId && <Link to={`/bookings/${a.bookingId}`} onClick={onClose}><Button size="sm" variant="ghost">{a.bookingNumber}</Button></Link>}
              {slot?.open && a.leadId && (
                <Link to={`${newBookingUrl}&lead=${a.leadId}`} onClick={onClose}><Button size="sm">Book for them</Button></Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
