# BOB Talkies: event tracking matrix

This lists every tracking event on the BOB Talkies website: its name, when it fires, what it carries and where it goes. It describes what is built in the website (`bob-talkies`) and its backend (`bob-admin`).

## How events are recorded

There are two kinds of event.

- **Website events** are things a visitor did on the site, such as picking a theatre or clicking the call button. They show intent, not results.
- **Outcome events** are things that really happened, such as an enquiry being saved or a payment being received. Only the backend records these, from its own records. The website cannot send them.

So a click on "Pay" is `payment_initiated` (a website event), and `payment_success` exists only once the backend has recorded the payment.

## Where events go

| Destination | What it receives | When |
|---|---|---|
| **BOB backend** (the `trackingevents` collection) | Every website event and every outcome event | Website events: always, unless the visitor declined cookies. Outcome events: always |
| **Google Tag Manager** (the `dataLayer`) | Every website event, plus a browser copy of three outcomes | Only after the visitor accepts cookies |
| **GA4, Google Ads, Meta Pixel** | Page views and confirmed bookings if their IDs are set in admin; otherwise whatever the GTM tags forward | See below |
| **Meta Conversions API** (from the backend) | Confirmed website bookings and qualified leads, for visitors who allowed marketing cookies | When switched on in admin |
| **Google Ads** (collects two files from the backend) | Confirmed bookings and qualified leads from a Google ad click, and corrections for cancelled or refunded bookings, for visitors who allowed marketing cookies | When switched on in **Admin → Settings → Website → Google Ads: confirmed bookings** |
| **Sculpx CRM** | Leads, bookings and payments, each with its campaign data | Through the existing sync |

## Where to set up each tag

The IDs are entered in **Admin → Settings → Website → Tracking tags**. Set up each of GA4, Google Ads and the Meta Pixel in **one place only**, or visits and bookings are counted twice.

| Option | What you do | What is sent |
|---|---|---|
| **Through GTM** | Enter only the GTM ID. Add the other tags inside the container | Every event in this document |
| **Direct** | Enter the GA4, Google Ads or Pixel ID in admin, with no GTM tag for it | Page views and confirmed bookings only |

To measure the booking steps in GA4, use the GTM option.

The Meta Conversions API is switched on separately and needs the Pixel ID in admin, even when the pixel itself runs through GTM. In that case the pixel is also loaded directly, so do not add a second pixel tag in GTM.

**Search Console:** verify the domain with the DNS (TXT record) method at the domain provider, then submit `/sitemap.xml`. No website change is needed.

## Website events

| Event | Fires when | Details it carries |
|---|---|---|
| `view_landing_page` | The first page of a visit opens. On a campaign page (`/lp/...`) it fires for that page | `page`. On a campaign page also `landingPage` and `variant` |
| `view_key_page` | A theatre, occasion, package, gallery, offers or rewards page opens | `category`, `page` |
| `select_occasion` | The occasion is chosen or changed | `occasion` |
| `select_guest_count` | The number of guests or kids changes | `guests`, `kids` |
| `start_booking` | The visitor enters the booking steps | `guests`, `date` |
| `check_availability` | Slots are shown for a theatre and date, or the search page is used | `theatreId`, `date`, `slots`, `available` |
| `select_theatre` | A theatre is chosen | `theatreId` |
| `select_date_time` | A date and time slot are chosen | `date`, `slotId` |
| `view_addons` | The cake step or the add-ons step opens | `category` (`cake` or `addons`) |
| `add_addon` | An add-on or cake is added | `itemId`, `item`, `category`, `quantity`, `recommended`; value = its price |
| `apply_coupon` | A coupon code is accepted | `code` |
| `submit_customer_details` | The booking details form is accepted and the mobile number is verified (before the cake and add-on steps) | `guests` |
| `begin_checkout` | The review-and-pay step opens | `addons`, `coupon`; value = booking total |
| `payment_initiated` | The visitor starts a payment | `payFull`, `provider`; value = amount being paid |
| `click_to_call` | Any phone link on the site is clicked | `page`, `label` |
| `click_whatsapp` | Any WhatsApp link on the site is clicked | `page`, `label` |
| `view_referral_code` | The customer's own referral code is shown | `code`, `page` |
| `copy_referral_code` | The referral link is copied | `code` |
| `share_referral_code` | The referral link is shared from the phone's share sheet | `code` |

`click_to_call` and `click_whatsapp` cover every `tel:` and WhatsApp link on the site, including ones added later.

## Outcome events

| Event | Recorded when | Value | Details |
|---|---|---|---|
| `submit_enquiry` | An enquiry form is saved as a lead | None | Lead ID, `source` |
| `request_callback` | A "Get a call back" form on a campaign page is saved. `submit_enquiry` is recorded too | None | Lead ID, `source` |
| `qualified_lead` | Staff give the lead the status **Qualified** in Sculpx CRM (status code `QUALIFIED`) | None | Lead ID, `source` |
| `payment_success` | A payment is recorded on a booking, online or by staff | The amount of that payment | Payment reference, `method`, booking number |
| `booking_confirmed` | A booking becomes confirmed | Booking total | Booking number, date, guests, add-on value, coupon |
| `booking_cancelled_or_refunded` | A booking is cancelled, or a refund is completed | Cancelled: booking total. Refunded: the refund amount | `kind` (`cancelled` or `refunded`), amount paid |
| `booking_completed` | Staff mark the celebration as completed | Booking total | Booking number |
| `referral_applied` | A friend's booking is made through a referral link | None | `code` |
| `reward_issued` | Points are given for a completed booking, a regular-customer bonus or a referral | None | `type`, `points` |

**Booking value** is the booking total after discounts, with GST included. It is the same figure on every event that uses it.

## What every event carries

| Field | Meaning |
|---|---|
| Event ID | Unique per event. A refresh or a repeated request is stored once |
| Time | When it happened |
| Session ID | One per browser tab visit. A random ID, not personal data |
| Anonymous ID | One per browser. A random ID, not personal data |
| Customer | Filled in when the visitor is signed in |
| Lead or booking | Filled in when the event belongs to one |
| Page | The address of the page |
| Occasion and theatre | When known |
| Value and currency | For events with money. Stored in paise, sent to GTM in rupees |
| First visit and latest visit | Source, medium, campaign, term, content, click IDs, referrer, landing page |
| Campaign page | The landing page and A/B version the visitor came through, if any |
| Consent | Whether cookies were accepted when the event was sent |

No name, mobile number or email is stored on a tracking event or sent to GTM.

## What GTM receives

Each website event is pushed to the `dataLayer` like this:

```js
{
  event: 'add_addon',
  event_id: 'web:3f1c…',
  itemId: '…', item: 'Fog entry', category: 'effects', quantity: 1, recommended: true,
  value: 499, currency: 'INR',
  occasion: 'birthday', theatre: 'Gold',
  channel: 'campaign', utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'birthday_dec_2026',
  landing_page: 'birthday-offer', landing_variant: 'B'
}
```

Four outcomes are also pushed from the browser, once each, after the backend has confirmed them:

| Event | Pushed from | `event_id` | `transaction_id` |
|---|---|---|---|
| `submit_enquiry` | The enquiry form, after the lead is saved | `<lead id>:submit_enquiry` | Lead ID |
| `request_callback` | The campaign page form, after the lead is saved | `<lead id>:request_callback` | Lead ID |
| `payment_success` | The booking confirmation page | `<booking number>:payment_success` | Booking number |
| `booking_confirmed` | The booking confirmation page | `<booking number>:booking_confirmed` | Booking number |

The backend stores the same ID on its own copy of the event (`adEventId`). When bookings are later sent to Google or Meta from a server, using this ID lets the platform match the browser copy and the server copy, so one booking is not counted twice.

## Suggested GA4 setup in GTM

| GA4 item | Use |
|---|---|
| Key events (conversions) | `booking_confirmed`, `payment_success`, `submit_enquiry` |
| Revenue | `value` and `currency` on `booking_confirmed` |
| Transaction ID | `transaction_id` |
| Funnel steps | `start_booking` → `select_theatre` → `select_date_time` → `submit_customer_details` → `begin_checkout` → `payment_initiated` → `booking_confirmed` |
| Audiences for remarketing | Visitors with `view_key_page`, `select_occasion`, `start_booking` or `view_addons` and no `booking_confirmed` |

To use GA4's standard purchase reports, map `booking_confirmed` to GA4's `purchase` event in the GTM tag.

## Consent

| Visitor's choice | BOB backend | GTM and ad platforms |
|---|---|---|
| Accepted cookies | Receives website events | Receives website events |
| No choice yet | Receives website events | Tags load with consent denied; no events are pushed |
| Declined cookies | Nothing from the browser | Nothing |

Outcome events are business records, so the backend records them in every case.

## Not covered by these events

| Item | Why |
|---|---|
| A call that connected, was missed, or its length | Reported by Sculpx CRM and shown in **Admin → Reports → Marketing → Calls**, not as a website event |
| An inbound WhatsApp conversation | Needs the WhatsApp Business provider. Only the click is recorded here |
| Google ad clicks on iPhones that carry only `gbraid` or `wbraid` | Google's file format documents no column for them. They are saved on the booking, but are not in the Google Ads files |
| Cancellations and refunds sent to Meta | Meta has no way to take a purchase back. They are in our own reports |
| Ad spend, impressions and clicks | Come from Google and Meta, not from the website. Upload their CSV exports in **Admin → Reports → Marketing** |
| Bookings taken by phone | They have a source only when staff link the booking to its enquiry |

## Checking an event

1. Open the site in a private window with a tagged link, for example `?utm_source=test&utm_medium=cpc&utm_campaign=check`.
2. Accept cookies.
3. In GTM, open **Preview** and watch the events appear as you go through a booking.
4. In the admin panel, open the lead or the booking and look at **Source & campaign**.
