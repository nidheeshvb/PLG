# Backlog: CV upload on the Join Us application form

_Status: **decided, not built**: CVs go to PLG's HubSpot with each application (decided 2026-12-08). Waiting for the HubSpot set-up (private app token, target form). Last updated: 2026-12-08._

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
| Where CVs go | **PLG's HubSpot account**, attached to the job application (2026-12-08). Every form submission goes to HubSpot (backlog item 2) |
| File types and size | PDF or Word (`.pdf`, `.doc`, `.docx`), **up to 2 MB**. The drop zone text "up to 10 MB" must change to 2 MB (the one visible change from the prototype) |
| Who can open them | Whoever PLG gives access in HubSpot |
| How long they are kept | Depends on how HubSpot handles files (see below). The website no longer deletes CVs itself |
| Spam protection | Google reCAPTCHA on every form, switchable per form in the CMS (separate task) |

## How HubSpot handles files (checked 2026-12-08)

From HubSpot's Files API documentation and community answers (no current HubSpot knowledge-base article on form uploads):

- **Native HubSpot forms** have a file upload field. Files uploaded through it are stored privately in a hidden
  `/form-uploads/` folder of the File Manager and opened from the contact record through temporary signed links.
- **Our forms are our own** (custom design, server action), so the file can't simply be posted with the form
  submission: HubSpot's Forms submission API takes a file field only as a **URL**, and doesn't copy the file in.
  The usual route is: upload the file with the **Files API** (`access: PRIVATE`), then link it to the
  submission or contact (file property, or a note on the contact with the file attached).
- **Retention:** HubSpot keeps files until someone deletes them; there's no automatic deletion. A deleted file is
  only fully erased through HubSpot's GDPR delete.

## What we need

- Access to PLG's HubSpot account (asked in `client-action-items.md` §6) to create a **private app** with the
  files, forms and contacts scopes. Its token goes in an env var (`HUBSPOT_ACCESS_TOKEN`), never in the code.
- In HubSpot: the form (or forms) the website submits to, and the contact property or pipeline PLG wants
  applications in.
- No private S3 bucket is needed any more: the CV is never stored on our hosting.

## Proposed implementation (when unblocked)

1. **Integration** `integrations/hubspot.ts`, switched on by `HUBSPOT_ACCESS_TOKEN` (+ `HUBSPOT_PORTAL_ID` and
   form ids). Unset locally: forms keep working and only save to Form messages.
2. **Form**:
   - Give the input in `blocks/Form/ApplicationForm.tsx` `name="cv"`, add browser checks for type and 2 MB with an
     error line, and change the drop zone hint to 2 MB.
   - `submitApplication` (`app/(frontend)/actions.ts`) checks size, type and the file's magic bytes on the server,
     uploads the file to HubSpot (private, hidden folder), then submits the application to HubSpot with the file
     linked. If HubSpot refuses, the visitor sees an error and can try again; nothing is half-sent silently.
   - `serverActions.bodySizeLimit` in `next.config` to about 3 MB.
3. **Form messages**: keep saving the text fields as today, without the file (to confirm: whether PLG still wants
   the copy in the CMS once HubSpot works).
4. **Abuse protection**: honeypot (exists) + reCAPTCHA (decided).
5. **Docs**: editor guide (CVs are in HubSpot, not the CMS), architecture.md (B9 integrations, env vars),
   local-setup.md §11, technical-documentation, `.env.example` and CLAUDE.md.

## Acceptance criteria

- An applicant can attach one PDF/Word file up to 2 MB. Wrong types or sizes show a clear message in the
  browser and are also rejected on the server.
- The application and its CV appear in PLG's HubSpot; the file is private there (no public link).
- No CV is stored on the website's server or in the media bucket.
- The site works locally with the HubSpot variables unset.
