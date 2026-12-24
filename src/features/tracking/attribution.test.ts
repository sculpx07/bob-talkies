// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getFirstTouch, getLastTouch, initAttribution } from './attribution'

/** A fresh page load: the address and the referrer the browser would report. */
function land(path: string, referrer = '') {
  window.history.replaceState({}, '', path)
  Object.defineProperty(document, 'referrer', { value: referrer, configurable: true })
  initAttribution()
}

/** A new tab: same browser (localStorage), new session. UPI and bank apps often return this way. */
const newTab = () => sessionStorage.clear()

const AD = '/?utm_source=google&utm_medium=cpc&utm_campaign=birthday_dec_2026'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => land('/'))

describe('returning from the payment gateway', () => {
  it.each(['https://payments.cashfree.com/', 'https://api.razorpay.com/', 'https://netbanking.hdfcbank.com/'])(
    'keeps the ad as the last source when coming back from %s in a new tab',
    (referrer) => {
      land(AD)
      newTab()
      land('/book/payment-return?order_id=order_1', referrer)
      expect(getLastTouch()?.campaign).toBe('birthday_dec_2026')
    },
  )

  it('does not record the gateway as the first source', () => {
    land('/book/payment-return?order_id=order_1', 'https://payments.cashfree.com/')
    expect(getFirstTouch()).toBeNull()
  })
})

describe('Facebook click id', () => {
  it('is not a campaign on its own, since Facebook adds it to unpaid links too', () => {
    land('/?fbclid=abc123', 'https://l.facebook.com/')
    expect(getLastTouch()).toMatchObject({ channel: 'referral', fbclid: 'abc123' })
  })

  it('is a campaign when the link is tagged', () => {
    land('/?utm_source=meta&utm_medium=paid_social&utm_campaign=c1&fbclid=abc123')
    expect(getLastTouch()?.channel).toBe('campaign')
  })

  it('does not replace a tagged ad with an unpaid Facebook click', () => {
    land(AD)
    newTab()
    land('/?fbclid=abc123', 'https://l.facebook.com/')
    expect(getFirstTouch()?.campaign).toBe('birthday_dec_2026')
    expect(getLastTouch()?.channel).toBe('referral')
  })
})

describe('tracking links', () => {
  it('records nothing on /q/, so the tagged destination is the first visit', () => {
    land('/q/abc234')
    expect(getFirstTouch()).toBeNull()
    land('/offers?utm_source=offline&utm_medium=qr')
    expect(getFirstTouch()?.medium).toBe('qr')
  })
})
