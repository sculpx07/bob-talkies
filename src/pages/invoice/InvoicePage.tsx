import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { bookingApi } from '@/features/booking/api'
import { InvoiceScreen } from '@/features/invoice/InvoiceScreen'
import { Seo } from '@/components/seo/Seo'
import { ApiError } from '@/lib/api/client'

/** /invoice/:bookingId - the customer's event confirmation & invoice, printable / saveable as PDF. */
export default function InvoicePage() {
  const { bookingId = '' } = useParams()
  const { data, isLoading, error } = useQuery({
    queryKey: ['invoice', bookingId],
    queryFn: () => bookingApi.getInvoice(bookingId),
    enabled: Boolean(bookingId),
    // "not confirmed yet" and "not found" do not get better by retrying
    retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
  })

  return (
    <>
      <Seo title="Invoice" description="Your BOB Talkies event confirmation and invoice." noindex />
      <InvoiceScreen
        invoice={data}
        isLoading={isLoading}
        error={error ? (error instanceof ApiError ? error.message : 'Could not load the invoice. Please try again.') : null}
        back={{ to: `/my-booking/${encodeURIComponent(bookingId)}`, label: 'My booking' }}
      />
    </>
  )
}
