# BOB Talkies: UTM naming guide

This guide is for anyone who creates a link for an ad, a post, an influencer, a QR code, a WhatsApp message or an email. A link built this way lets us see which campaign each enquiry and booking came from.

## What a tagged link looks like

```
https://bobtalkies.com/lp/birthday-offer?utm_source=google&utm_medium=cpc&utm_campaign=birthday_dec_2026&utm_content=video_a
```

Everything after the `?` is the tag. The website reads it when the visitor arrives and keeps it with their enquiry or booking.

You do not need to type these by hand for a campaign page. Open **Admin → Campaigns**, open the landing page, fill in the **Campaign link** section and press **Copy**.

## Influencers, posters and partners: make the link in the admin panel

Open **Admin → Campaigns → Links & QR codes** and press **New link**. You get a short link (`/q/…`) and a QR code to download, and the page shows scans, sessions, enquiries and bookings for each one. Print or share that short link, not the long tagged address: scans are only counted on the short link.

## The five tags

| Tag | What it says | Needed? | Example |
|---|---|---|---|
| `utm_source` | Where the link is shown | Always | `google`, `meta`, `instagram` |
| `utm_medium` | The kind of traffic | Always | `cpc`, `paid_social`, `influencer` |
| `utm_campaign` | Which campaign | Always | `birthday_dec_2026` |
| `utm_content` | Which ad, creative or placement | When there is more than one | `video_a`, `carousel_2` |
| `utm_term` | The search keyword | Search ads only | `private_theatre_hyderabad` |

## Writing rules

Follow these every time. The same campaign written two ways is counted as two campaigns.

1. **Lowercase only.** Write `google`, never `Google`.
2. **No spaces.** Use an underscore: `birthday_dec_2026`.
3. **Letters, numbers and underscores only.** No `&`, `/`, `%`, or emoji.
4. **Use the values from the lists below.** Do not invent a new source or medium without agreeing it first.
5. **Never put a customer's name, phone number or email in a tag.**
6. **Do not use `ref=`.** It is reserved for customer referral codes.

## Source: use one of these

| Where the link is shown | `utm_source` |
|---|---|
| Google Ads (Search, Performance Max, Demand Gen, YouTube) | `google` |
| Facebook and Instagram ads bought in Meta Ads Manager | `meta` |
| Instagram, unpaid (bio link, story link, influencer post) | `instagram` |
| Facebook, unpaid post | `facebook` |
| YouTube, unpaid (video description) | `youtube` |
| WhatsApp message or broadcast | `whatsapp` |
| Email | `email` |
| Printed poster, standee, flyer, table card | `offline` |
| Partner or affiliate website | The partner's short name, e.g. `bookmyevent` |
| Google Business Profile website button | `google_business` |

## Medium: use one of these

| Kind of traffic | `utm_medium` |
|---|---|
| Paid search ad | `cpc` |
| Performance Max | `pmax` |
| Demand Gen and YouTube ads | `demand_gen` |
| Paid ad on Facebook or Instagram | `paid_social` |
| Unpaid social post or bio link | `social` |
| Influencer post or story | `influencer` |
| QR code | `qr` |
| WhatsApp broadcast or message | `message` |
| Email | `email` |
| Partner or affiliate link | `affiliate` |
| Business listing | `listing` |

## Campaign: how to name it

Use this pattern:

```
<occasion or theme>_<month>_<year>
```

Examples: `birthday_dec_2026`, `valentines_feb_2027`, `corporate_q1_2027`, `brand_always_on`.

- Use the **same campaign name on every platform** for the same campaign. `birthday_dec_2026` on Google and on Meta lets us add them together.
- For Google Search, keep brand and non-brand apart: `brand_search` and `generic_search_dec_2026`.

## Content: how to name it

Use it when one campaign has several ads, people or places.

| Case | `utm_content` |
|---|---|
| Different creatives | `video_a`, `video_b`, `carousel_1` |
| Influencers | The handle without `@`, e.g. `foodie_hyd` |
| QR codes and posters | The place, e.g. `kphb_mall_standee`, `table_card` |
| Email or WhatsApp | The button or message, e.g. `reminder_2` |

One influencer, poster or partner gets one link of their own. That is how their scans, enquiries and bookings are told apart.

## Ready-made examples

| Channel | Link ending |
|---|---|
| Google Search, generic | `?utm_source=google&utm_medium=cpc&utm_campaign=generic_search_dec_2026&utm_term=private_theatre_hyderabad` |
| Google Search, brand | `?utm_source=google&utm_medium=cpc&utm_campaign=brand_search` |
| Performance Max | `?utm_source=google&utm_medium=pmax&utm_campaign=birthday_dec_2026` |
| Demand Gen | `?utm_source=google&utm_medium=demand_gen&utm_campaign=birthday_dec_2026&utm_content=video_a` |
| Meta ad | `?utm_source=meta&utm_medium=paid_social&utm_campaign=birthday_dec_2026&utm_content=carousel_1` |
| Influencer | `?utm_source=instagram&utm_medium=influencer&utm_campaign=birthday_dec_2026&utm_content=foodie_hyd` |
| QR on a poster | `?utm_source=offline&utm_medium=qr&utm_campaign=birthday_dec_2026&utm_content=kphb_mall_standee` |
| WhatsApp broadcast | `?utm_source=whatsapp&utm_medium=message&utm_campaign=birthday_dec_2026` |
| Email | `?utm_source=email&utm_medium=email&utm_campaign=birthday_dec_2026&utm_content=button_top` |

## What the website does on its own

You do not have to add any of these.

- **Ad click IDs.** Google and Meta add their own ID to an ad click (`gclid`, `gbraid`, `wbraid`, `fbclid`). The website saves it. Keep **auto-tagging** switched on in Google Ads.
- **First visit and latest visit.** The website remembers how a person first found us and never overwrites it. It also keeps the latest campaign they came through. Both are saved with the enquiry and the booking.
- **Visits with no tag.** These are sorted by evidence only:
  - **Organic**: came from a search engine.
  - **Referral**: came from another website, or through a customer's referral link.
  - **Direct**: typed the address or used a bookmark.
  A campaign is never guessed.
- **Coming back later.** A person who clicks an ad today and comes back directly next week still counts for the ad.

Even with auto-tagging on, **still add the UTM tags to Google Ads links**. The click ID tells Google which click it was; the UTM tags tell our own reports and the CRM which campaign it was.

## Campaign phone numbers

A campaign can have its own phone number. In **Admin → Campaigns → Phone numbers**, add the number and the source, medium or campaign it belongs to. Visitors who arrive with a matching link see that number everywhere on the website.

The values typed there must match the link exactly. If the link says `utm_source=google`, the rule must say `google`.

## Check every link before launch

1. Open the link in a private browser window.
2. Check that the right page opens.
3. Send a test enquiry from it.
4. In the admin panel, open the lead and look at **Source & campaign**. Source, medium and campaign must read exactly as you typed them.
5. For a QR code, scan the printed code with a phone, not the screen preview.

## Common mistakes

| Mistake | What goes wrong |
|---|---|
| `Google` in one link and `google` in another | The reports can show them as two sources |
| `Birthday Dec` with a space | Browsers turn the space into `%20` or `+`, which breaks the name |
| A different campaign name on each platform | The campaign cannot be added up across platforms |
| A link with no tags in a paid ad | The visit is counted as direct or referral, not as the campaign |
| Changing a tag in the middle of a campaign | Results are split between the old and the new name |
| Putting tags on links inside our own website | The visitor's real source is overwritten |
