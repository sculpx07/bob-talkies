/*
 * Cashfree Checkout, JS SDK v3 (https://www.cashfree.com/docs/payments/online/web/redirect).
 * The script is loaded only when a customer pays, so it never slows down other pages.
 * The result of a checkout is never trusted: the backend asks Cashfree (POST /payments/cashfree/verify).
 */

const SDK_SRC = 'https://sdk.cashfree.com/js/v3/cashfree.js'

export type CashfreeMode = 'sandbox' | 'production'

/** What checkout() resolves with for the popup (_modal) checkout. */
export interface CashfreeCheckoutResult {
  /** closed by the customer, or a payment error */
  error?: { message?: string; code?: string }
  /** the payment page could not open here (e.g. an in-app browser): Cashfree sends the customer to the return page */
  redirect?: boolean
  /** the payment finished (successfully or not); its real status comes from the backend */
  paymentDetails?: { paymentMessage?: string }
}

interface CashfreeInstance {
  checkout: (options: { paymentSessionId: string; redirectTarget?: '_modal' | '_self' | '_blank' | '_top' }) => Promise<CashfreeCheckoutResult>
}

type CashfreeFactory = (options: { mode: CashfreeMode }) => CashfreeInstance

const factory = () => (window as unknown as { Cashfree?: CashfreeFactory }).Cashfree

let loading: Promise<CashfreeFactory> | null = null

/** Loads the SDK once and returns the Cashfree factory. */
function loadSdk(): Promise<CashfreeFactory> {
  const existing = factory()
  if (existing) return Promise.resolve(existing)

  loading ??= new Promise<CashfreeFactory>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SDK_SRC
    script.async = true
    script.onload = () => {
      const ctor = factory()
      if (ctor) resolve(ctor)
      else reject(new Error('The payment window could not start. Please try again.'))
    }
    script.onerror = () => {
      script.remove()
      loading = null // allow another try
      reject(new Error('Could not open the payment window. Check your internet connection and try again.'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/**
 * Opens Cashfree's payment popup for a payment session made by the backend.
 * @param mode the environment the backend's keys belong to (the pay reply's `key`)
 */
export async function openCashfreeCheckout(paymentSessionId: string, mode: string): Promise<CashfreeCheckoutResult> {
  const Cashfree = await loadSdk()
  const cashfree = Cashfree({ mode: mode === 'production' ? 'production' : 'sandbox' })
  return cashfree.checkout({ paymentSessionId, redirectTarget: '_modal' })
}
