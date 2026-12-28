# BOB Talkies tracking, CRM and campaign requirements: status

Checked against the code on 28 December 2026, line by line, using the document with the additions of 22 December 2026.

| Status | Meaning |
|---|---|
| **Done** | Built and working in the code |
| **New** | Built on 28 December 2026. Tested on a local copy; still to be checked on the live site |
| **Set up** | Built, but needs an account, key or setting before it works |
| **Open** | Not built, or needs a decision |

Screenshots use made-up sample customers.

## 1. Essential tracking

| Requirement | Status | Where / note |
|---|---|---|
| GTM on every page and booking step | Set up | Admin > Settings > Website > Tracking tags |
| GA4, Google Ads tag, Meta Pixel | Set up | Same place. Loaded with consent denied until the visitor accepts |
| Meta Conversions API | Set up | Needs the access token |
| Search Console | Done | Verification tag is live on bobtalkies.com. Submit `/sitemap.xml` |
| Traffic sources kept apart | Done | Admin > Reports > Website |
| Event-tracking plan | Done | `event-tracking-matrix.md` |

**Admin Panel > Settings > Website > Tracking tags**

![Tracking tags](screenshots/15-tracking-tags.png)

**Admin Panel > Reports > Website**

![Website report](screenshots/16-website-report.png)

## 2 and 8. Customer actions and event list

All events in the minimum list exist, on the website or from the backend. Clicks are kept apart from results. `qualified_lead` is **New**. An inbound WhatsApp conversation is recorded in Sculpx CRM, not as a website event.

## 3. UTM tracking

| Requirement | Status | Where / note |
|---|---|---|
| UTM tags, landing page, referrer, GCLID, GBRAID, WBRAID, fbclid | Done | Saved with the lead, unfinished form and booking |
| First and last source; kept through payment and later visits | Done | First source is never overwritten |
| Booked later by phone: original source kept | Done | When staff link the booking to its enquiry |
| Naming guide and link builder | Done | `utm-naming-guide.md`; Admin > Campaigns |
| Missing source is never guessed | Done | Direct, organic, referral or unattributed |

## 4 and 10. CRM

| Requirement | Status | Where / note |
|---|---|---|
| Every enquiry and booking in the CRM, one lead per number | Done | |
| Campaign data visible to staff | Done | CRM > Lead page and lead filters |
| Name, phone, email, occasion, guests, date, theatre, owner, status, follow-up date | Done | `crm-field-dictionary.md`. Preferred theatre on enquiry forms is **New** |
| Everything about a customer in one place | Partly | On one lead page, but in tabs (activity, WhatsApp, email, notes), not one combined timeline |
| Lead statuses New to Completed, with Invalid, Duplicate, Lost | Set up | Statuses are configurable. Add any that are missing in CRM > Lead statuses. **Qualified must have the code `QUALIFIED`** or qualified leads are not counted |
| Roles and activity log | Done | |
| Approved WhatsApp templates: booking, payment, reminder, follow-up, feedback | Set up | One automation and one approved template per message |
| Replying STOP to marketing messages | **New** | STOP adds the number to the CRM opt-out list, START removes it. Booking messages still go |
| Office24by7: replace, connect or run both | Open | Decision for management. Moving old leads and call logs, and the reconciliation report, wait for it |

## 5. Bookings back to Google and Meta

| Requirement | Status | Where / note |
|---|---|---|
| Confirmed bookings to Meta, matched with the browser copy | Set up | Admin > Settings > Website > Meta Conversions API |
| Qualified leads to Meta | **New** | Same switch |
| Confirmed bookings to Google Ads from the server | **New** | Google Ads collects a file daily. See screenshot 8 |
| Cancellations and refunds corrected in Google Ads | **New** | Second file: withdrawn, or value reduced |
| Value and currency; one ID per booking; consent respected | Done | Value = total after discounts, GST included, minus refunds |
| Clicks with only GBRAID / WBRAID | Open | Not in Google's documented file format. Needs a direct Google Data Manager connection |
| Cancellations to Meta | Not supported | Meta offers no way to withdraw a purchase |

![Google Ads conversions](screenshots/08-google-ads-conversions.png)

## 6. Marketing dashboard

**Admin Panel > Reports > Marketing**

| Section | Status | Note |
|---|---|---|
| Spend and traffic: spend, impressions, reach, clicks, CTR, CPC, visits, conversion | **New** | Ad figures come from uploaded Google / Meta files, not a live link |
| Enquiries: forms, call clicks, WhatsApp clicks, leads | **New** | |
| Booking funnel | **New** | Qualified leads to completed visits |
| Commercial results | **New** | Cost per lead, qualified lead and booking; revenue; ROAS; average booking |
| Campaign comparison and campaign type filter | **New** | Generic, Brand, Performance Max, Demand Gen, Meta, influencer, QR and more |
| Filters, drill-down to lead and booking, CSV | Done | |
| Platform figures labelled apart from verified ones; date and delay shown | **New** | |
| Call quality: answered, missed, time talked, genuine, invalid, reached later | **New** | Counted from the day this version goes live; needs the CRM's callback address |
| Drill-down to a campaign's calls | **New** | Select a campaign. Recordings and chats stay in the CRM |

![Marketing dashboard](screenshots/06-marketing-dashboard.png)

## 7. Campaign features

| Requirement | Status | Where / note |
|---|---|---|
| Landing pages with A/B versions and results | Done | Admin > Campaigns |
| Offer codes with dates, limits and reports | Done | Admin > Offers; Reports |
| Influencer links and QR codes with scans | Done | Admin > Campaigns > Links & QR codes |
| Abandoned booking recovery | Done | See 14 and 15 |
| Remarketing audiences | Set up | Events are sent; the audiences are made in GA4 and Meta |
| Add-on views, selections, revenue and attach rate by campaign and occasion | **New** | Reports > Marketing |
| Referral rewards only after a completed booking | Done | Admin > BOB Points |
| Campaign calendar against results | Done | Admin > Campaigns > Calendar |
| Phone number per campaign | Done | Admin > Campaigns > Phone numbers |

**Admin Panel > Campaigns > Landing pages**

![Landing pages](screenshots/09-landing-pages.png)

**Admin Panel > Campaigns > Links & QR codes**

![Links and QR codes](screenshots/10-links-and-qr-codes.png)

**Admin Panel > Campaigns > Calendar**

![Campaign calendar](screenshots/12-campaign-calendar.png)

**Admin Panel > Offers**

![Offer codes](screenshots/13-offers.png)

**Admin Panel > BOB Points**

![Points and referrals](screenshots/14-bob-points.png)

## 9. Calls

| Requirement | Status | Where / note |
|---|---|---|
| Call log, duration, agent, recording | Done | CRM > Calling (Plivo) |
| Missed-call alert and callback task | **New** | The owner is alerted and a call back is due in 15 minutes. The call back shows in the lead's activity |
| Call linked to its campaign | **New** | By the number dialled, when it is under Admin > Campaigns > Phone numbers and rings through the CRM's Plivo account. A new caller becomes a lead with that campaign |
| Recording notice, consent and automatic deletion | Open | Needs the notice wording and how long to keep recordings |
| Google Business Profile calls kept apart | Open | Needs its own phone number |

![Phone number per campaign](screenshots/11-campaign-phone-numbers.png)

## 11 to 13. Security, launch and sign-off

| Requirement | Status | Note |
|---|---|---|
| HTTPS, signed webhooks, roles, audit log, no duplicates | Done | |
| Admin access to all accounts; recurring costs; backups and data retention | Open | To be filled in by Sculpx and BOB Talkies |
| Event matrix, UTM guide, CRM field dictionary | Done | In this folder |
| Admin training, signed test report | Open | |
| Test on the live site with real ads, calls and payments | Open | After launch of this version |

## 14. Abandoned booking capture

All points are **Done**: saved while the visitor types, the four statuses, filters, time since they left, CSV, and one row when the same number books later. The form has one number, used for calls and WhatsApp. Unfinished forms are deleted after 90 days.

**Admin Panel > Abandoned bookings**

![Abandoned bookings](screenshots/01-abandoned-bookings.png)

## 15. WhatsApp and email

| Requirement | Status | Where / note |
|---|---|---|
| Booking confirmed, WhatsApp and email | Set up | Add-ons can now be shown with `{{addons}}` |
| Payment failed, with a link to try again | **New** | Sent when the slot hold (10 minutes by default) ends unpaid |
| Abandoned reminders at 1 and 24 hours, changeable, on / off | Set up | Admin > Settings > Notifications |
| Same WhatsApp channel as the login OTP | Done | No new provider |
| Broadcast to a group, now or later, approved templates only | **New** | Admin > Broadcasts |
| Delivery status per person | **New** | WhatsApp: sent, delivered, read, failed. Email servers report only sent or failed |

**Admin Panel > Settings > WhatsApp automations > New automation**: make the broadcast template once.

![Broadcast template](screenshots/02-broadcast-template.png)

**Admin Panel > Broadcasts > New broadcast**

![New broadcast](screenshots/03-new-broadcast.png)

**Admin Panel > Broadcasts > (a broadcast)**

![Delivery status](screenshots/04-broadcast-delivery.png)

**Admin Panel > Settings > Notifications > Customer messages > Payment failed**

![Payment failed message](screenshots/07-payment-failed-email.png)

## How the data flows

```mermaid
flowchart LR
  V[Visitor] --> W[Website]
  W -- after consent --> G[GTM / GA4 / Pixel]
  W -- events, forms, bookings --> B[BOB backend]
  P[Payment gateway] -- signed webhook --> B
  B -- signed events --> C[Sculpx CRM]
  C -- status, delivery reports --> B
  C --> X[WhatsApp]
  I[Plivo calls] --> C
  B -- Conversions API --> M[Meta]
  A[Google Ads] -- collects files daily --> B
  B --> D[Admin panel and reports]
```
