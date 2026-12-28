import type { PayOrderResponse, RazorpayVerifyRequest } from './api'
import { openCashfreeCheckout } from './cashfree'
import { loadRazorpayCheckout } from './razorpay'

/** How a gateway checkout ended. Whether money was paid is always decided by the backend. */
export type CheckoutOutcome =
  /** Razorpay: ask the backend to verify this payment */
  | { kind: 'verify'; payment: RazorpayVerifyRequest }
  /** Cashfree: the return page asks the backend how the order stands */
  | { kind: 'check'; orderId: string }
  /** Cashfree is taking the customer to the return page itself */
  | { kind: 'redirecting' }
  /** closed without paying */
  | { kind: 'closed' }

/** Opens the checkout of the gateway in use and waits until it ends. */
export async function openCheckout(order: PayOrderResponse): Promise<CheckoutOutcome> {
  if (order.provider === 'cashfree') {
    if (!order.paymentSessionId) throw new Error('The payment could not start. Please try again.')
    const result = await openCashfreeCheckout(order.paymentSessionId, order.key)
    return result.redirect ? { kind: 'redirecting' } : { kind: 'check', orderId: order.gatewayOrderId }
  }
  if (order.provider !== 'razorpay') throw new Error('Online payment is not available right now. Please contact us on WhatsApp.')

  const Razorpay = await loadRazorpayCheckout()
  return new Promise((resolve) => {
    new Razorpay({
      key: order.key,
      order_id: order.gatewayOrderId,
      amount: order.amount,
      currency: order.currency,
      name: order.name ?? 'BOB Talkies',
      description: order.description,
      prefill: order.prefill,
      notes: { bookingRef: order.bookingId },
      theme: { color: '#8b1a3a' },
      handler: (r) => resolve({
        kind: 'verify',
        payment: { razorpayOrderId: r.razorpay_order_id, razorpayPaymentId: r.razorpay_payment_id, razorpaySignature: r.razorpay_signature },
      }),
      modal: { ondismiss: () => resolve({ kind: 'closed' }) },
    }).open()
  })
}
