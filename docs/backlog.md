# Backlog: features waiting for a decision

_Last updated: 8 December 2026_

**Client-facing version:** [client-action-items.md](client-action-items.md) is the plain-language list PLG answers (reviewed with the user on 2026-11-19): the forms and CVs (decided 2026-12-08: all go to HubSpot), reCAPTCHA, CookieYes, Google Analytics and Tag Manager, footer social links, the first CMS account, blog posts and the HubSpot chat.

**Rule:** when a section or feature is pending or waiting for a decision, we still build its **UI exactly as designed**, skip only the logic behind it, and list it here. Nothing blocked is dropped from a page, and nothing deferred is forgotten.

Each item links to a detail doc. That doc covers what is built, what is skipped, the open questions, the proposed implementation and the acceptance criteria. Remove an item only when it is fully done, and update the docs listed in `CLAUDE.md` when you do.

| # | Feature | Where | UI on the site | What is skipped | Waiting for | Detail |
|---|---|---|---|---|---|---|
| 1 | CV upload | Join Us → "Send us your profile" form | ✅ Drop zone shown (file name and size after picking) | The file is not sent or stored | **Decided 2026-12-08:** CVs go to PLG's HubSpot with the application (PDF/Word, up to 2 MB; how long they are kept depends on HubSpot). Waiting for the HubSpot set-up (private app token, the form to submit to) | [backlog-cv-upload.md](backlog-cv-upload.md) |
| 2 | Form submissions to HubSpot | All forms (Home enquiry, Contact detailed enquiry, job application) | ✅ Forms work; messages saved to Inbox → Form messages | Nothing is sent to HubSpot yet, so nobody at PLG is told about a new message | **Decided 2026-12-08:** every form submission (and every CV, item 1) goes to PLG's HubSpot account. Waiting for the HubSpot set-up: a private app token (questionnaire §6 asks PLG to add us as a user) and the HubSpot form(s) to submit to | Detail doc to write when picked up: `integrations/hubspot.ts` behind `HUBSPOT_ACCESS_TOKEN`, called from the three server actions; see the HubSpot notes in [backlog-cv-upload.md](backlog-cv-upload.md) |
| 3 | Cookie consent and analytics | Whole site; Legal → Cookies | ✅ "Manage Cookie Preferences" button and cookie table on the Cookies page (button shows a "not connected yet" note); no consent banner (not in the prototype) | Consent banner, opening the preferences panel, analytics tags, the real cookie list | **Decided 2026-11-19:** Google Analytics 4 + Cookiebot (free plan), no ad tags. Waiting for PLG to create both accounts and add us (and to name any other tracking tools) | Detail doc to write when picked up (Cookiebot free: 1 domain, ≤50 pages, consent renewed monthly, manual blocking; GA4 through Google Consent Mode) |
| 6 | Case study tile labels (accessibility, WCAG 2.5.3) | Our Work → case study tiles | ✅ Tiles exactly as the prototype (nothing visible would change) | The hidden screen-reader label doesn't contain the tile's visible text ("Explore Project", client); voice-control commands may not work. Raised by the dev team from the 20 Nov axe scan (E2E-8-5) | **Decided 2026-11-20 by the project lead: keep the prototype markup.** Revisit if PLG asks for an accessibility audit/certification | [backlog-case-tile-labels.md](backlog-case-tile-labels.md) |

## Closed

| # | Feature | Closed | Decision |
|---|---|---|---|
| 4 | Extra case study sections | 2026-11-19 | Not built: the approved design keeps them switched off, and the site matches it. See [backlog-case-study-extras.md](backlog-case-study-extras.md) if PLG asks for them later |
| 5 | Footer legal link wording | 2026-11-19, built 2026-12-04 | Each page shows its prototype wording: short names on Home and About (page Footer style *As About Us*), long names elsewhere. See [backlog-footer-legal-wording.md](backlog-footer-legal-wording.md) |

## Adding an item

1. Build the UI as the prototype shows it. Make it inert in a way developers can see: for example, an input without a `name`, or a button with no action, plus a code comment that points to the detail doc.
2. Add a row above and create `docs/backlog-<feature>.md`, using [backlog-cv-upload.md](backlog-cv-upload.md) as the template.
3. Note any risk to visitors (e.g. "applicants may think the CV was sent") in the detail doc.
4. Mention the item in the client-facing docs where relevant (technical documentation, "Items needed from PLG Acachet"; editor guide if editors would notice).
