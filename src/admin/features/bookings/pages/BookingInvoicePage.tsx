import { useParams } from 'react-router-dom'
import { InvoiceScreen } from '@/features/invoice/InvoiceScreen'
import { errorMessage } from '@/admin/lib/api/errors'
import { useBookingInvoice } from '../api'

/** /admin/bookings/:id/invoice - the booking's event confirmation & invoice, to print or save as PDF. */
export default function BookingInvoicePage() {
  const { id = '' } = useParams()
  const invoice = useBookingInvoice(id)

  return (
    <InvoiceScreen
      invoice={invoice.data}
      isLoading={invoice.isLoading}
      error={invoice.error ? errorMessage(invoice.error, 'Could not load the invoice') : null}
      back={{ to: `/bookings/${id}`, label: 'Back to booking' }}
    />
  )
}
