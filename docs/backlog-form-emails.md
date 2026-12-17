# Backlog: form submissions by email

_Status: **decided, not built** (2026-12-17). Replaces "form submissions to HubSpot" (2026-12-08). Last updated: 2026-12-17._

## Decision (client, 2026-12-17)

- Every form submission is emailed to **info@powerleaguegaming.com**: Home enquiry (`submitEnquiry`), Contact
  detailed enquiry (`submitContact`) and job applications (`submitApplication`, CV attached:
  [backlog-cv-upload.md](backlog-cv-upload.md)).
- **No HubSpot integration.** (HubSpot tracking and chat still load through PLG's Google Tag Manager container,
  which is not an integration we build.)

What already exists: the forms save every message to **Inbox → Form messages** (kept as a backup: if an email is
lost, the message is still in the CMS). `integrations/email.ts` sends Payload's emails over SMTP when `SMTP_HOST`
is set; nothing sends a notification for a form yet.

## Email service: to be decided with the client

Which service sends the emails is **decided with PLG first** (client questionnaire 1.6, asked 2026-12-17). Build
the sending once that answer is in.

Whatever is chosen:

- It plugs into `integrations/email.ts` behind env vars, and local dev keeps working with none set (emails printed
  to the console).
- Hosting will most likely be Option B (DigitalOcean), which restricts outgoing SMTP, so prefer a service that
  sends over HTTPS.
- Any DNS records it needs go on the sending domain; we have PLG's GoDaddy DNS access. Read the current
  MX/SPF/DMARC records first so nothing existing is overwritten, and never touch the MX records of
  powerleaguegaming.com (info@ must keep receiving).

## Proposed implementation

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
