# Backlog: form submissions by email

_Status: **built and approved; waiting for the client secret and a real email from the live site** (email through Microsoft Graph decided 2026-12-24; approval reported by the project lead 2026-12-28, not tested yet). Last updated: 2026-12-28._

## Decisions

- Every form submission is emailed to **info@powerleaguegaming.com**: Home enquiry, Contact enquiry and job
  applications with the CV attached ([backlog-cv-upload.md](backlog-cv-upload.md)). No HubSpot integration.
- **Emails are sent only through PLG's Microsoft 365** (Microsoft Graph), from the mailbox info@powerleaguegaming.com.
  No other email service, and no DNS records.
- Entra app **"PLG Website Mailer"** (single tenant, registered 2026-12-24): client ID
  `a98475f2-a124-466e-9a57-d2eb9834da95`, tenant ID `b956ee5f-7733-44f5-ad5f-c3351a57ce52`.

## What is built

- `integrations/email.ts`: Payload email adapter over Graph `sendMail`, on when all four `GRAPH_*` settings are filled
  in; otherwise Payload prints emails to the console. CMS password resets use it too.
- `lib/formEmail.ts`: plain text + HTML table, visitor text escaped, "Sent from" link, To = `FORMS_NOTIFY_TO` (default
  info@powerleaguegaming.com), Reply-To = visitor, CV attached.
- `app/(frontend)/actions.ts` saves the Form message first, then emails. If the email fails: without a CV the visitor
  sees success, because the message is saved, and the failure is logged (`[form email] not sent`); with a CV the
  applicant sees "Sorry, something went wrong. Please try again.", form kept (a retry may leave a second Form message).
- Live site with a `GRAPH_*` setting missing: treated as a failed email, and start-up logs an error.
- **Real test 2026-12-24**: Home, Contact, Join Us without and with a CV, sent from info@ to our own address; Microsoft
  accepted all four. The test signed in as the info@ user, because the app itself isn't approved yet.

## To finish

1. ~~**PLG's Microsoft 365 admin**~~ **Approved (reported 2026-12-28).** Still check that it is limited to this one mailbox. It should allow the app to send from info@ only, with Exchange RBAC for Applications (role
   *Application Mail.Send*, scope = that mailbox). Don't grant tenant-wide `Mail.Send` in Entra: it lets the app send
   as anyone in the company.
2. Create a client secret (Entra > App registrations > PLG Website Mailer > Certificates & secrets), put it in the host's
   secret settings as `GRAPH_CLIENT_SECRET`, and note its expiry date: emails stop when it expires.
3. Send one form of each kind from the live site (there is no test site) with `FORMS_NOTIFY_TO` set to our own address, then to info@. The other
   `GRAPH_*` settings are already in `.do/*.yaml`.
4. In the app's Authentication settings, turn off "Allow public client flows" (only the test sign-in needed it), and
   remove the delegated `Mail.Send` permission.

## Acceptance criteria

- Each form sends one email to info@powerleaguegaming.com per submission; Reply goes to the visitor.
- The app can't send from any other mailbox.
- Form messages are still saved in the CMS. The website never deletes them: PLG removes them when needed
  (**Inbox → Form messages**, decided 2026-12-28).
- Local development works with no email settings (emails printed to the console).
