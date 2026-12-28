# Backlog: features waiting for a decision

_Last updated: 28 December 2026_

**Client-facing version:** [client-action-items.md](client-action-items.md) is the plain-language list PLG answers (reviewed with the user on 2026-11-19): the forms and CVs (decided 2026-12-17: emailed to info@powerleaguegaming.com, no HubSpot), reCAPTCHA, the free cookie banner, Google Analytics and Tag Manager, footer social links, the first CMS account, blog posts, the HubSpot chat (through Tag Manager) and the website address (powerleaguegaming.com forwards to the new site).

**Rule:** when a section or feature is pending or waiting for a decision, we still build its **UI exactly as designed**, skip only the logic behind it, and list it here. Nothing blocked is dropped from a page, and nothing deferred is forgotten.

Each item links to a detail doc. That doc covers what is built, what is skipped, the open questions, the proposed implementation and the acceptance criteria. Remove an item only when it is fully done, and update the docs listed in `CLAUDE.md` when you do.

| # | Feature | Where | UI on the site | What is skipped | Waiting for | Detail |
|---|---|---|---|---|---|---|
| 1 | CV upload | Join Us → "Send us your profile" form | ✅ Drop zone; the CV is checked (PDF/Word, 3 MB) and attached to the application email | Live sending (needs item 2) | **Built 2026-12-18** (decided 2026-12-17): the CV is attached to the application email to info@powerleaguegaming.com, never stored; Form messages keep its name and size. Remove once a real application email with a CV has arrived | [backlog-cv-upload.md](backlog-cv-upload.md) |
| 2 | Form submissions by email | All forms (Home enquiry, Contact detailed enquiry, job application) | ✅ Every form sends an email (printed to the log until an email service is set) and saves to Inbox → Form messages | Live sending: approved by PLG's Microsoft 365 admin (reported 2026-12-28); needs `GRAPH_CLIENT_SECRET` and the live site | **Built 2026-12-18** ; through Microsoft Graph since 2026-12-24, sent from info@, Reply-To = visitor. Remove once a real email reaches info@ | [backlog-form-emails.md](backlog-form-emails.md) |
| 3 | Cookie consent and tracking | Whole site; Legal → Cookies | ✅ "Manage Cookie Preferences" button and cookie table on the Cookies page (button shows a "not connected yet" note); no consent banner (not in the prototype) | Consent banner, opening the preferences panel, Google Tag Manager and its tags, the real cookie list | **Decided 2026-12-18:** Cookiebot free plan (Google Consent Mode v2), account created with PLG's Google account; replaces the self-hosted banner (2026-12-17) and CookieYes. Same GTM container as the current site. Waiting for access to the GTM container; the live site goes up without any tracking until this is built (there is no test site, 2026-12-28) | [backlog-cookie-consent.md](backlog-cookie-consent.md) |
| 6 | Case study tile labels (accessibility, WCAG 2.5.3) | Our Work → case study tiles | ✅ Tiles exactly as the prototype (nothing visible would change) | The hidden screen-reader label doesn't contain the tile's visible text ("Explore Project", client); voice-control commands may not work. Raised by the dev team from the 20 Nov axe scan (E2E-8-5) | **Decided 2026-11-20 by the project lead: keep the prototype markup.** Revisit if PLG asks for an accessibility audit/certification | [backlog-case-tile-labels.md](backlog-case-tile-labels.md) |
| 7 | Forward powerleaguegaming.com to the new site | Go-live (DNS/Cloudflare, not the app) | — (nothing on the pages) | Redirect rules, old → new page map | **Decided 2026-12-17:** the old domain forwards (301) page by page; its email keeps working. New domain: plgacachet.com (decided 2026-12-18). Waiting for the blog decision (§5) | [backlog-old-domain-redirect.md](backlog-old-domain-redirect.md) |
| 8 | G42 case study visuals | Our Work → G42 (tile and case study) | ✅ Built as the prototype shows it, with its placeholder visuals and no "Key visual to come" label | Real project photos | PLG: photos (and a film, if any) of the G42 programme, ideally before launch | [backlog-g42-visuals.md](backlog-g42-visuals.md) |
| 9 | Search engines (indexing) | Whole live site | — (nothing on the pages) | Hosted with `SITE_INDEXING=off`: hidden from Google and other search engines | PLG's final content. Then empty the setting and release again, **before** the old domain is forwarded | [hosting-setup.md](hosting-setup.md) step 11 |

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
