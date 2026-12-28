# CRM field dictionary

What the BOB Talkies website sends to Sculpx CRM, and what the CRM sends back. Every message is signed, and a repeated one is counted once.

## Lead

Sent when someone enquires, leaves a booking unfinished (with a full mobile number), or calls a campaign's own phone number. One phone number is one lead.

| CRM field | What it holds | Enquiry | Unfinished booking | Campaign call |
|---|---|---|---|---|
| Full name | As typed. For a call, the CRM shows the number until staff add a name | Yes | If typed | No |
| Phone | With country code, e.g. `+919876543210` | Yes | Yes | Yes |
| Email | | If given | If typed | No |
| Notes | The message, or that a booking was left unfinished | Yes | Yes | No |
| Came from (`bob_source`) | Contact form, campaign page, unfinished booking, phone ... | Yes | Yes | Yes |
| Occasion (`occasion`) | | If given | If chosen | No |
| Date wanted (`booking_date`) | `YYYY-MM-DD` | If given | If chosen | No |
| Theatre (`theatre`) | Theatre name | If given | If chosen | No |
| Guests (`guests`) | Number of people | If given | If chosen | No |
| WhatsApp updates (`whatsapp_ok`) | Yes or No | Yes | No tick box | No |
| Decoration, Coupon, Got to step, Last activity | | No | Yes | No |

**Set in the CRM by staff:** status, owner, priority, next follow-up date.

## Campaign fields (on leads and bookings)

| Field | What it holds |
|---|---|
| UTM source, medium, campaign, term, content | The latest source |
| Referrer, landing page | Where the latest visit came from and started |
| First visit | How the customer first found BOB Talkies. Written once, never replaced |
| Latest visit | The latest source before the enquiry or booking |
| `gclid`, `gbraid`, `wbraid`, `fbclid` | Google and Meta click IDs |

## Booking (a deal in the bookings pipeline)

| CRM field | What it holds |
|---|---|
| Booking no. (`booking_no`) | e.g. `BT8K2M4Q` |
| Stage | Awaiting confirmation, Awaiting payment, Slot held, Payment pending, Confirmed, Completed, Cancelled / lost |
| Lost reason | Cancelled, no-show, or payment not completed |
| Amount | Total after discounts, GST included, in rupees |
| Date, Time (`slot_date`, `slot_time`) | The slot |
| Venue, Guests, Occasion | |
| Amount paid, Balance due, Payment status | |
| Booked via (`booking_source`) | Website, phone, walk-in ... |
| Payment link, Payment code | For a booking offered from the CRM |

Each payment is added to the deal with its amount, method, date and reference.

## Sent back by the CRM

| Message | What it holds | Used for |
|---|---|---|
| Lead updated | Status, owner, priority, follow-up date, link to the lead | Lead page and reports. Status code `QUALIFIED` counts as a qualified lead |
| Note added | Text, author, time | Lead timeline |
| Message status | Delivered, read or failed | WhatsApp automations and broadcasts |
| Button reply | The button the customer tapped | Booking offers |
| Call ended | Customer's number, number dialled, answered or missed, seconds talked, start time | Reports > Marketing, and the campaign of a new caller |

The CRM sends these only when **Connected apps > BOB Talkies > Send CRM changes back** has the address shown in **Admin > Settings > CRM**.

Call recordings and WhatsApp chats stay in the CRM. They are never sent to the website, Google or Meta.
