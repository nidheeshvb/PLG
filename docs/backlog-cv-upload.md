# Backlog: CV upload on the Join Us application form

_Status: **decided, not built**: the CV is attached to the application email sent to info@powerleaguegaming.com (decided 2026-12-17; replaces the HubSpot decision of 2026-12-08). Built together with the form emails ([backlog-form-emails.md](backlog-form-emails.md)). Last updated: 2026-12-17._

The Join Us page ("Send us your profile" form) shows the CV field as designed (drop zone, picked file name and
size, drag highlight), but **the file is not sent or stored**: the `<input type="file">` has no `name`, so it is
not part of the submitted form. Everything else works: name, email, role, discipline, LinkedIn/portfolio link
and message are saved to **Inbox → Form messages** in the CMS.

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
| File types and size | PDF or Word (`.pdf`, `.doc`, `.docx`), **up to 2 MB**. The drop zone text "up to 10 MB" must change to 2 MB (the one visible change from the prototype) |
| Who can open them | Whoever reads the info@powerleaguegaming.com mailbox |
| How long they are kept | As long as PLG keeps the email. The website deletes nothing itself |
| Spam protection | Google reCAPTCHA on every form, switchable per form in the CMS (separate task) |

History: 2026-11-16 private S3 + 6-month auto-delete (never built) → 2026-12-08 HubSpot Files API → 2026-12-17 email attachment.

## What we need

- The form emails ([backlog-form-emails.md](backlog-form-emails.md)): the email service (decided with the client first, questionnaire 1.6).
- No private S3 bucket and no HubSpot access: the CV is never stored on our hosting.

## Proposed implementation

1. **Form**:
   - Give the input in `blocks/Form/ApplicationForm.tsx` `name="cv"`, add browser checks for type and 2 MB with an
     error line, and change the drop zone hint to 2 MB.
   - `submitApplication` (`app/(frontend)/actions.ts`) checks size, type and the file's magic bytes on the server
     (`%PDF`, OLE `D0 CF 11 E0` for .doc, ZIP `PK` for .docx), saves the text fields to Form messages, then sends
     the email with the file attached (base64, kept in memory only, never written to disk).
   - If the email can't be sent, the visitor sees an error and can try again (the Form messages copy is kept, so
     nothing is lost); never report success when the email failed.
   - `serverActions.bodySizeLimit` in `next.config` to about 3 MB.
2. **Abuse protection**: honeypot (exists) + reCAPTCHA (decided).
3. **Docs**: editor guide (CVs arrive by email, not in the CMS), architecture.md, technical-documentation,
   CLAUDE.md, and remove this item from `backlog.md`.

## Acceptance criteria

- An applicant can attach one PDF/Word file up to 2 MB. Wrong types or sizes show a clear message in the
  browser and are also rejected on the server.
- The application email reaches info@powerleaguegaming.com with the CV attached and opens correctly.
- No CV is stored on the website's server, in the database or in the media bucket.
- The site works locally with the email variables unset (the email, attachment included, is logged to the console).
