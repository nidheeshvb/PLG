# Backlog: CV upload on the Join Us application form

_Status: **built 2026-12-18**, waiting for the Resend account to test a real delivery: the CV is attached to the application email sent to info@powerleaguegaming.com (decided 2026-12-17; replaces the HubSpot decision of 2026-12-08). Built together with the form emails ([backlog-form-emails.md](backlog-form-emails.md)). Last updated: 2026-12-18._

**Built 2026-12-18.** The CV input is `name="cv"`. `lib/cvRules.ts` (import-free) holds the rules for both sides:
.pdf/.doc/.docx, not empty, at most 10 MB. The browser checks on pick and on send (error under the drop zone,
`aria-invalid` + `aria-describedby`, focus on the field); `submitApplication` checks again, reads the file in
memory, checks its real content (`%PDF`, OLE `D0 CF 11 E0`, ZIP `PK`), cleans the file name and attaches it to the
email. The Form message keeps only **CV file** ("name.pdf, 1.2 MB"; migration
`20261218_040212_form_submissions_cv_file`). `serverActions.bodySizeLimit` is 11 MB. Tested (production build,
headless Chrome): PDF, .doc, .docx and no CV send; a 10 MB+ file and a .txt are refused in the browser; a renamed
non-PDF and a 10 MB+ file hidden from the browser check are refused by the server with the form kept.

> Risk until this is built: applicants may think their CV was sent. Consider a short note under the field
> (e.g. "CV uploads are coming soon; add your LinkedIn link above") if the page goes live before this is done.

## What the prototype shows

- A "CV" field under the link field: a dashed drop zone that says "Upload your CV" and "PDF or Word, up to 10 MB".
- It accepts `.pdf`, `.doc` and `.docx` files, by click or drag-and-drop.
- After a file is chosen, it shows the file name and size, with "choose again to replace".
- The field is optional. Only name, email and discipline are required.

## Decisions (client questionnaire, `docs/client-action-items.md` §1)

| Topic | Decision |
|---|---|
| Where CVs go | **Attached to the application email** sent to info@powerleaguegaming.com (2026-12-17, client). No HubSpot connection |
| Stored on the website? | **No.** The application's text is saved to Form messages as today; the file is only in the email |
| File types and size | PDF or Word (`.pdf`, `.doc`, `.docx`), **up to 10 MB** (2026-12-18, was 2 MB): the prototype's drop zone text "up to 10 MB" stays as it is. Sized to the email limits, see below |
| Who can open them | Whoever reads the info@powerleaguegaming.com mailbox |
| How long they are kept | As long as PLG keeps the email. The website deletes nothing itself |
| Spam protection | Google reCAPTCHA v2 Invisible on every form, switchable per form in the CMS (built 2026-12-18, separate from this item) |

Why 10 MB: an attachment grows by about a third when it is put in an email (base64). Resend accepts up to 40 MB per
email after that encoding; Microsoft 365 mailboxes (info@) receive up to 35 MB by default (Gmail 25 MB). 10 MB
becomes about 13.5 MB, well under all three, with room for the message text. Don't go above about 18 MB (≈ 25 MB
encoded) without checking the receiving mailbox's limit. Check Resend's current limit when building.

History: 2026-11-16 private S3 + 6-month auto-delete (never built) → 2026-12-08 HubSpot Files API → 2026-12-17 email attachment.

## What we need

- The form emails ([backlog-form-emails.md](backlog-form-emails.md)): Resend, decided 2026-12-18 (questionnaire 1.6).
- No private S3 bucket and no HubSpot access: the CV is never stored on our hosting.

## Proposed implementation

1. **Form**:
   - Give the input in `blocks/Form/ApplicationForm.tsx` `name="cv"`, add browser checks for type and 10 MB with an
     error line (the drop zone hint already says 10 MB).
   - `submitApplication` (`app/(frontend)/actions.ts`) checks size, type and the file's magic bytes on the server
     (`%PDF`, OLE `D0 CF 11 E0` for .doc, ZIP `PK` for .docx), saves the text fields to Form messages, then sends
     the email with the file attached (base64, kept in memory only, never written to disk).
   - If the email can't be sent, the visitor sees an error and can try again (the Form messages copy is kept, so
     nothing is lost); never report success when the email failed.
   - `serverActions.bodySizeLimit` in `next.config` to about 11 MB (Next's default is 1 MB). Check the host's request
     size limit too (Cloudflare free: 100 MB).
2. **Abuse protection**: honeypot (exists) + reCAPTCHA (built 2026-12-18; the application form sends its token like the others).
3. **Docs**: editor guide (CVs arrive by email, not in the CMS), architecture.md, technical-documentation,
   CLAUDE.md, and remove this item from `backlog.md`.

## Acceptance criteria

- An applicant can attach one PDF/Word file up to 10 MB. Wrong types or sizes show a clear message in the
  browser and are also rejected on the server.
- The application email reaches info@powerleaguegaming.com with the CV attached and opens correctly.
- No CV is stored on the website's server, in the database or in the media bucket.
- The site works locally with the email variables unset (the email, attachment included, is logged to the console).
