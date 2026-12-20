# Contact Form Worker

Small Cloudflare Worker for receiving the site contact form and sending a designed HTML email through Resend.

## Setup

1. Create a Resend account and verify a sending domain.
2. Copy `wrangler.toml.example` to `wrangler.toml`.
3. Update:
   - `CONTACT_TO_EMAIL`
   - `CONTACT_FROM_EMAIL`
   - `ALLOWED_ORIGIN` (for example `https://boau.click`; use commas for more than one domain)
4. Add the Resend API key as a secret:

```sh
wrangler secret put RESEND_API_KEY
```

5. Deploy:

```sh
wrangler deploy
```

6. Copy the deployed Worker URL and set it on the homepage form:

```html
data-contact-endpoint="https://boau-contact.your-subdomain.workers.dev"
```

Until `data-contact-endpoint` is filled in, the homepage keeps using the existing Formspree action as a safe fallback.

## Lead attribution (Mail Music)

The form identifier `boau-homepage` identifies the form, **not** where a visitor came from.
The browser records only the landing and form page, external referrer hostname and four
campaign tags, when available. The optional source answer is separate from this technical
evidence. Missing and conflicting evidence are reported explicitly; none of this
verifies identity or implies the visitor actually intended to order a website.

Proposed footer credit on the challenge site (requires a separate approved change there):

```
בניית האתר: בואו | לאתר הסטודיו לבניית אתרים
https://boau.click/?utm_source=mailmusic&utm_medium=referral&utm_campaign=music_challenge&utm_content=footer_credit
```

Use the whole URL on the studio credit only, not on any game registration control.
Do not put participant IDs, emails, phone numbers or other personal data in the UTM fields.
The untagged challenge referrer is still recognizable when a browser exposes its hostname.

The Worker adds the same searchable `קוד הגעה` to both notification formats:

| Code | Meaning |
| --- | --- |
| `mailmusic_challenge_tagged` | Mail Music tag + agreed challenge campaign |
| `mailmusic_challenge_referrer` | Challenge hostname without a conflicting tag |
| `mailmusic_tagged` | Mail Music UTM source, other/unspecified campaign |
| `mailmusic_referrer` | Other Mail Music hostname |
| `mailmusic_conflicting_tags` | Mail Music referrer with a different UTM source |
| `other_campaign` / `other_referrer` | Other technical source |
| `unknown` | No usable source signal (not equivalent to direct traffic) |

The optional self-report is displayed independently, including when the technical code
is unknown or conflicts. The form does not require this answer.

After an **explicit release approval**, test the Worker and the static pages together.
The challenge site's footer change must also be approved; do not deploy or merge
this branch just to test it. The Worker mock test has no live email/network dependency:

```sh
node --test worker/contact-source.test.mjs
```

For a weekly report after release, group notifications by the stable code, de-duplicate
contacts by normalized email/phone in a private report, and distinguish qualified
website inquiries from unclear or mistaken inquiries. Compare to the number of tagged
visits in the existing Analytics property only if those visit counts are available.
No form field values should be sent to Analytics. Keep reporting on untagged/unknown
arrivals; do not retroactively assign a source to earlier leads.
