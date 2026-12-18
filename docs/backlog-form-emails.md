# Backlog: form submissions by email

_Status: **built 2026-12-18, waiting for the Resend account** (decided 2026-12-17/18). Replaces "form submissions to HubSpot" (2026-12-08). Last updated: 2026-12-18._

## What was built (2026-12-18)

- `integrations/email.ts`: Resend adapter when `RESEND_API_KEY` is set, else SMTP (`SMTP_HOST`), else Payload's
  console output. `emailServiceOn()` tells the two apart.
- `lib/formEmail.ts` (`sendFormEmail`): plain text + simple HTML table, visitor text escaped, "Sent from" link,
  To = `FORMS_NOTIFY_TO` (default info@powerleaguegaming.com), Reply-To = visitor, attachments as base64. Without an
  email service it also prints `[form email] to … · reply-to … · "subject" · attached: file (bytes)`.
- `app/(frontend)/actions.ts`: `submitEnquiry` ("Website enquiry from {name}"), `submitContact` ("Contact enquiry
  from {name}, {company}"), `submitApplication` ("Job application: {role} – {name}", CV attached) save the Form
  message first, then email. If the email fails: "Sorry, something went wrong. Please try again.", form kept
  (a retry may leave a second Form message).
- `lib/siteEnv.ts`: an email service counts as "deployed" (localhost site address refused in production); warns
  when `EMAIL_FROM_ADDRESS` is missing.
- Tested 2026-12-18 (production build, headless Chrome): all three forms email once (double click included);
  with an invalid Resend key (dev server) Resend answered 401 and the visitor saw the error with the form and CV
  kept. **Not tested yet: a real delivery** (needs the account below).

## To finish (go-live)

1. Create the Resend account with powerleaguegaming@gmail.com; add our login as a team member.
2. Add the domain `mail.plgacachet.com` in Resend and its DNS records in GoDaddy (DKIM `resend._domainkey`, MX +
   TXT on `send`, DMARC); wait for "Verified".
3. Hosting settings: `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS=website@mail.plgacachet.com`,
   `EMAIL_FROM_NAME=PLG Acachet Website`, `FORMS_NOTIFY_TO=info@powerleaguegaming.com`.
4. Send one form of each kind (staging can point `FORMS_NOTIFY_TO` at our own address first); check it arrives,
   isn't in spam, Reply answers the visitor and the CV opens. Then remove backlog items 1–2.

## Decision (client, 2026-12-17)

- Every form submission is emailed to **info@powerleaguegaming.com**: Home enquiry (`submitEnquiry`), Contact
  detailed enquiry (`submitContact`) and job applications (`submitApplication`, CV attached:
  [backlog-cv-upload.md](backlog-cv-upload.md)).
- **No HubSpot integration.** (HubSpot tracking and chat still load through PLG's Google Tag Manager container,
  which is not an integration we build.)

What already exists: the forms save every message to **Inbox → Form messages** (kept as a backup: if an email is
lost, the message is still in the CMS). `integrations/email.ts` sends Payload's emails over SMTP when `SMTP_HOST`
is set; nothing sends a notification for a form yet.

## Email service: Resend (decided 2026-12-18)

**Resend** (HTTPS API, Payload adapter `@payloadcms/email-resend`), free plan: 3,000 emails a month, 100 a day, one
sending domain. The account is created with **PLG's Google account (powerleaguegaming@gmail.com)**, so PLG owns it;
add our own login as a team member. Why: our GoDaddy access is "Domains Only", so PLG's Microsoft 365 mail (behind
info@) can't be reached or set up for sending, and the client questionnaire no longer asks about it (1.6 is
decided). Check [resend.com/pricing](https://resend.com/pricing) before go-live.

Also:

- It plugs into `integrations/email.ts` behind env vars, and local dev keeps working with none set (emails printed
  to the console).
- Hosting will most likely be Option B (DigitalOcean), which restricts outgoing SMTP, so prefer a service that
  sends over HTTPS.
- Any DNS records it needs go on the sending domain; we have PLG's GoDaddy DNS access. Read the current
  MX/SPF/DMARC records first so nothing existing is overwritten, and never touch the MX records of
  powerleaguegaming.com (info@ must keep receiving).
- Sending domain (decided 2026-12-18): the subdomain **`mail.plgacachet.com`**, sender
  **`PLG Acachet Website <website@mail.plgacachet.com>`** (no mailbox; replies go to the visitor via Reply-To).
  plgacachet.com is registered in PLG's GoDaddy account with no email set up; a subdomain keeps Resend's records
  apart from any email PLG adds to the main domain later. Covered by the free plan (one domain). Resend's records: DKIM TXT `resend._domainkey`, MX + TXT on the `send`
  subdomain, DMARC TXT `_dmarc` (`p=none` to start). Our delegate access covers the domains' DNS.
- Risk on the free plan: the 100-a-day cap. A spam burst could use it up (messages are still saved in Form
  messages); reCAPTCHA + the honeypot make this unlikely. If it happens, move to the paid plan (about US$20/month).

## Implementation plan (as decided; built 2026-12-18, see above)

1. **Integration**: the chosen service's adapter in `integrations/email.ts`, else SMTP when `SMTP_HOST` is set, else
   Payload's console logging. New env vars documented in `.env.example`, including `FORMS_NOTIFY_TO` (default
   info@powerleaguegaming.com); `EMAIL_FROM_ADDRESS` / `EMAIL_FROM_NAME` exist. Add them to `checkProductionEnv()`
   only as warnings.
2. **Sending**: a helper in `app/(frontend)/actions.ts` (or `lib/formEmail.ts`) called by the three actions after
   the Form messages save: subject like "New enquiry: <name>, <company>" / "Job application: <role>, <name>",
   plain-text + simple HTML body with every field, **Reply-To = the visitor's email**, a link to the message in
   `/admin`. Escape every value in the HTML body.
3. **Failure**: if sending fails, log it and still show the visitor success for enquiries (the message is saved);
   for applications with a CV, show an error so the applicant can retry (the CV exists only in the email).
4. **Privacy**: the Privacy Policy should name the email service if it is a third party (for PLG's counsel).
5. **Docs**: editor guide (where form messages arrive), architecture.md (integrations, env vars), local-setup.md,
   `.env.example`, technical-documentation, CLAUDE.md; remove item 2 from `backlog.md`.

## Acceptance criteria

- Each of the three forms sends one email to info@powerleaguegaming.com per submission (double clicks still send
  once); Reply goes to the visitor.
- Emails pass SPF/DKIM/DMARC (check the headers of a test message) and arrive in the inbox, not spam.
- Form messages still saved in the CMS.
- Local dev works with no email variables (emails printed to the console).
