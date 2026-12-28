# PLG Acachet Website — Technical Documentation

_Last updated: 28 December 2026 · Status: Phase 1 complete (every page is built); pre-launch fixes from testing done_

---

## 1. Overview

The PLG Acachet website is being rebuilt from the approved static HTML prototype into a production web application with a content management system (CMS).

- The **website** looks and behaves exactly like the approved prototype, on desktop, tablet and mobile.
- The **CMS** lets PLG Acachet's team update text, images, videos, links and logos, and **add, remove, reorder or hide whole sections of a page**, without a developer.
- Pages are built from a shared library of **sections** (for example "Banner", "Text with image", "Cards", "Key numbers"). New pages reuse the same sections, which keeps the design consistent and lowers the cost of every new page.

## 2. Technology

| Area | Technology | Notes |
|---|---|---|
| Website framework | Next.js 16 (React 19, TypeScript) | Industry-standard, fast, search-engine friendly |
| Content management | Payload CMS 3 | Open source, runs inside the same application (no separate CMS server or licence fees) |
| Database | PostgreSQL | Stores all content, users and form messages |
| Media storage | Amazon S3 with CloudFront CDN in production; local disk in development | Images and videos uploaded through the CMS |
| Styling | CSS Modules | Design ported directly from the prototype |
| Fonts | Inter (Google Fonts, self-hosted by Next.js) | |

Everything is open source; there are no per-seat or licence costs for the CMS.

## 3. How the system fits together

```
 Editors ──► CMS (/admin) ──► PostgreSQL database ◄── Website (public pages)
                 │                                         ▲
                 └── Images & videos ──► Media storage ────┘
```

- The CMS and the website are **one application**, deployed together. The CMS is available at `/admin`.
- Every page of the website is a **Page** in the CMS made of an ordered list of sections. The website renders whatever that list says, top to bottom.
- Pages are pre-built as static HTML for speed. When an editor **publishes** a change, only the affected pages are rebuilt automatically, within seconds.

The full application and server architecture, with diagrams and hosting options, is in the separate **Architecture** document (`docs/architecture.md`).

## 4. Content model

### 4.1 Pages
Each page has:
- **Page name** and **URL name** (the web address is worked out automatically, including nested pages such as `/about/our-story` or `/legal/terms`). Pages can sit under a parent page; the breadcrumb at the top of inner pages is built from this page tree automatically.
- **Sections** — the ordered list of content blocks.
- **Footer style** — *Standard*, or *As About Us* (short legal link names, wider margins, lighter grey), as the design shows on the About Us page.
- **SEO** — page title, description and share image for search engines and social media.
- **Drafts and versions** — changes are saved as drafts automatically, can be previewed live, go live when published, and earlier versions can be restored.

### 4.2 Shared content
| Collection | Used for |
|---|---|
| Case studies | Tiles (Home, Our Work) and the full case study that opens over Our Work: client, services, market, year, brief, approach, 1–4 impact figures, other results, banner image, gallery of up to 5 photos, photo and film (with its own cover picture, or a picture instead of a film), search description, order; a tile clip can play on hover or whenever the tile is on screen. Text in [square brackets] shows highlighted as "to be confirmed" |
| Partner logos | The scrolling logo strip (40 client logos); order and display size per logo on desktop and phone |
| Team members | The Team page: name, job title, photo, filter group, org chart position (and column head), "Senior account owner" label, bio, social links, order |
| Open roles | Join Us job listings: title, team, location, type, description, key points, "show on the website" switch, order. Also fills the application form's role list |
| Images & videos | Every uploaded image, logo and video, with alt text and focal point |
| Form messages | Enquiries and job applications sent from the website's forms (read-only inbox) |
| Header & footer | Menu links (with optional mobile sub-links), the site-wide "Start a conversation" banner, company details (for the legal documents), footer links, legal links (with an optional short name for the Home and About Us footers), social media links, copyright line |

### 4.3 Sections available today
| Section | What it is | Options for editors |
|---|---|---|
| Banner (top of page) | Page-top banner. Styles: *Showreel* (Home, full-screen video) and *Inner page* (automatic breadcrumb, headline with orange last word, intro and buttons) | Style, video, background image, headline (size: wrapping, one line, fitted; slightly larger or smaller on phones), photo dimmed or brighter, intro text, buttons, scroll indicator, brand mark |
| Section menu | Bar of links under the banner | Links generated either from the page's sections (highlighting the one being read) or from the main menu's sub-links (highlighting this page, with a "Back to…" link); optional note; *numbered* look that stays at the top while scrolling with a progress line and gives way to the main menu (Services) |
| Lead paragraph | Large paragraph whose words light up while scrolling, optional diagram, details row and closing line | Text size, orange words (end of paragraph, particular names or a phrase), animation on/off, diagrams "Three into one", "Lanes into one" (rows with photos, lines drawn while scrolling) and "One line across lanes" (columns crossed by one line drawn while scrolling), row with heading, text and a labelled list (Join Us markets), heading above the paragraph, short notes, grey band background, closing line with button |
| Text with image | Heading, text and button beside an image. Styles: *fade* (Home) and *rounded image on grey band* (About "Mujtamae") | Image left or right, shaded title, fade edge, button on/off, list, name on the image, illustrative report card with bars |
| Cards | Row of image cards (swipeable on mobile). Styles: *numbered* and *pillar* | Card style, cards (title, label, text, image, link), note, white or dark background |
| Side-by-side statements | Heading plus 2–3 large statements (Vision & Mission) | Statements, brand mark on/off |
| Text over image | Heading and text over a drifting photo with a scrolling fact strip | Image, text, strip items |
| Group structure | Text, counting key facts and nested company frames (Our Ownership) | Facts, closing line, 1–4 levels with label, detail, description, figure |
| Team directory | Team portraits with a grid / org chart switch, a "Show" filter by group with counts, and a profile panel (The Team) | Intro with orange words, all people or a chosen set, org chart view on/off, filter on/off. People come from Team members; the org chart is built from each person's position |
| Group chain | Statement, a chain of company names and a text link (The Team "Group scale") | 1–5 names (first highlighted), link on/off |
| Open roles | Job list with team filter buttons (with counts); each role opens to its description and an "Apply for this role" button that fills in the application form (Join Us) | Heading, all open roles or a chosen set, filter on/off, button text, form section, empty-list text, line and button under the list. Roles come from Open roles |
| Link tiles | Expanding image tiles linking to other pages | Standard, tall or numbered style (Services categories: automatic 01–04, text opens on hover); up to 4 tiles: title, text, image, destination |
| Service detail | One service (Services page): number, name and buttons in a column that stays in view; photos, a highlight (FUZE), sub-services and photo collages on the right | Name, short headline, intro, 2 buttons; content pieces in any order. Numbering ("02 / 04") and the alternating grey band are automatic |
| Call to action banner | White "Start a conversation" banner | Uses the site-wide content from Header & footer, or page-specific content |
| Stacking panels | Full-screen panels that slide over each other while scrolling | Up to 4 panels with heading, text, image, button |
| Key numbers | Large animated numbers over full-screen images | Numbers, suffix (e.g. "+"), captions, images, seconds per number |
| Logo strip | Continuously scrolling partner logos | Optional label (slimmer strip with the label in the corner); all logos or a chosen set |
| Case study showcase | Large tiles linking to case studies | Choose case studies and order; full-width tiles; optional different photo per tile; button |
| Case study grid | Every case study as large numbered tiles with a filter bar by service that sticks to the top; each tile opens the full case study over the page at its own address (Our Work) | Filter on/off and labels, tile link text, empty-filter text, "next" label, closing button. Tiles and case studies come from Case studies |
| Statement | One large sentence | Look: centred over brand marks or left-aligned on a grey band; orange end of sentence; scroll animation or fade-in; brand marks on/off |
| Form | Website form. Types: *Enquiry* (contact form over a photo), *Detailed enquiry* (Contact: name, company, work email, phone, choices, message, consent, with numbered promises beside it) and *Job application* (name, email, role, discipline, LinkedIn/portfolio link, message, on a white band) | Form type, heading, intro, background photo (enquiry), promises, choices and the note they can show, consent wording, button text, thank-you heading and message, note next to the button (application) |
| Legal document | A legal page (Terms, Privacy Policy, Cookies): dark header with facts, a document switcher that sticks to the top, numbered contents that follow the reader, sections (with optional highlighted box, tag, cookie table, contact card, cookie preferences button), a questions box and links to the other documents | Title, facts, documents in the switcher, notice, introduction, sections, questions box. Contact details from Header & footer → Company details |
| Office | Office photo with the city and a live local-time clock, and email, phone (with Copy), address (with Directions) and hours (Contact) | Heading, intro, photo, label, city, time zone, contact details, opening hours |

Every section also has **Section settings**: a Section ID (so buttons can jump to it), a name for section menus, and **hide on website**.

Every page of the design is built. New sections or styles can be added on request; existing sections gain new styles where possible rather than duplicating them.

## 5. Editing workflow (for the content team)

1. Sign in at **`/admin`**.
2. Open **Pages** and choose a page.
3. Edit text and images inside a section; drag sections to reorder; use **Add Section** to insert a new one; use **Section settings → Hide this section** to take one off the page without deleting it.
4. Click the **eye icon** to see a **live preview** next to the editor (desktop, tablet and mobile sizes). Changes are saved as a draft automatically and are **not public** yet.
5. Click **Publish changes** to put the changes live.
6. **Header & footer** (under Settings) controls menus, footer links and the site-wide "Start a conversation" banner on every page.
7. Messages sent through the website appear under **Inbox → Form messages**.

A detailed, plain-language **Content Editor Guide** (every section and option, buttons, images, publishing, and what each change affects) is provided separately for the content team (`docs/editor-guide.md`).

### User accounts
Every account has full access: all website content, form messages and job applications, and adding or removing other accounts. PLG receives one account and adds the rest.

## 6. Website features

- **Responsive** design matching the prototype at desktop, tablet (sliders become swipeable) and mobile.
- **Motion** from the prototype: showreel intro, scroll reveals, stacking panels, auto-advancing key numbers, word-by-word statement and lead paragraph, custom "View" cursor on case studies, banner and background parallax, drawn diagram lines, counting facts, highlighted group structure, expanding link tiles. All motion respects the visitor's **reduced-motion** setting.
- **Navigation:** the current page is highlighted in the menu; inner pages have an automatic breadcrumb; long pages have a section menu that follows the reader (swipeable on phones).
- **Accessibility:** skip-to-content link, keyboard-operable menu (Escape closes), labelled controls, video pause button, alt text managed in the CMS, form errors read out by screen readers, sideways-scrolling rows reachable by keyboard, a correct heading order on every page.
- **Robust to long text:** headings and long words wrap, and button labels stay on one line as in the design (a label too long for a phone is cut off at the button's edge), so longer text than the design never makes the page wider than the screen, down to 320 px wide.
- **Performance:** static pages, optimised responsive images (WebP/AVIF at the right size for each device), self-hosted fonts, the showreel pauses when off screen, scroll effects batched to once per frame.
- **SEO:** per-page title and description, canonical URLs, Open Graph/Twitter share images, automatic `sitemap.xml` and `robots.txt`.
- **Forms:** validated in the browser and on the server, protected against spam (a hidden trap field and Google reCAPTCHA, invisible to visitors and switchable per form), stored in the CMS inbox and emailed to PLG; a quick double click sends only once, and if a send is refused the visitor keeps what they typed. The job application form only accepts roles that are currently open and offers keyboard-operable dropdowns.
- **Case studies:** filter by service with counts; each case study has its own address (`/our-work#case-…`) that can be shared, closes with Esc, keeps keyboard focus inside while open and updates the browser tab title and page description.
- **Careers:** open roles filter by team with counts and expand in place; "Apply for this role" jumps to the form with the role and discipline filled in.

## 7. Security

- CMS access requires sign-in; passwords are hashed; sessions are signed with a secret key.
- Only signed-in users can change content; everyone PLG adds has full access. Form messages cannot be created or edited through the CMS API, only by the website's form.
- Draft content is visible only to signed-in users (via preview); the public site shows published content only.
- Secrets (database connection, signing keys) are kept in environment variables, never in the code.
- `/admin`, `/api` and preview routes are excluded from search engines; a staging site can be kept out of search engines entirely with one setting.
- Every response carries security headers: HTTPS enforcement (HSTS), protection against being shown inside other websites (clickjacking), content-type and referrer protection, a permissions policy, and a Content Security Policy (in monitoring mode until it is checked on the live site). The server no longer advertises the software it runs.
- The CMS only accepts sign-in cookies on requests from the website's own address (protection against cross-site requests).
- Links entered in the CMS must be web, email, phone or on-site addresses: script links are refused.
- Every form is checked by Google reCAPTCHA on the server (no tick box for visitors; a picture puzzle only for suspicious senders), on top of a hidden trap field for automated spam. It can be switched off per form in the CMS.
- The website checks its essential settings when it starts and stops with a clear message if one is missing.

## 8. Hosting and deployment

### Proposed production setup (AWS, UAE region)
The website is being built for the hosting plan in **PLG Acachet: Proposed Hosting Architecture** (local copy: `docs/hosting-architecture.md`). Hosting region: **AWS Middle East (UAE), me-central-1**, the AWS region closest to Dubai.

| Component | AWS service | Purpose |
|---|---|---|
| DNS | Amazon Route 53 | Domain management and routing |
| SSL certificate | AWS Certificate Manager | Free HTTPS certificate with automatic renewal |
| CDN | Amazon CloudFront | Caches pages, images and videos close to visitors, including locations in the UAE |
| Application server | Amazon EC2 | Runs the website and the CMS |
| Database | Amazon RDS for PostgreSQL | CMS content, with automated daily backups |
| Media storage | Amazon S3 | Images, videos and documents uploaded through the CMS |
| Security (optional) | AWS WAF | Firewall against bots and common attacks |
| Monitoring | Amazon CloudWatch | Uptime, performance and error alerts |

**Chosen setup: Option B** (27 December 2026): the DigitalOcean managed setup described in the hosting document (App Platform, managed PostgreSQL, Spaces for media, Cloudflare in front). The application works on both; the email service below was chosen to suit it.

**Email:** form emails and CMS password resets are sent from PLG's own Microsoft 365 mailbox, info@powerleaguegaming.com, through Microsoft's secure web connection (Microsoft Graph). No other email service or DNS records are needed. PLG's Microsoft 365 administrator has approved the website's app ("PLG Website Mailer") for that one mailbox.

**Ready in the application:** uploads go to S3 once the bucket is configured; media can be served from the CDN; publishing a change clears it from the CDN automatically; email works with PLG's Microsoft 365; a health-check address (`/next/health`) is available for monitoring. Each of these is switched on by configuration at deployment, with no code changes, so the hosting choices can still change.

**Images and videos:** images are delivered in several sizes in modern formats (AVIF/WebP), so each device downloads only what it needs. Background videos are optimised MP4 files on S3 delivered through CloudFront; the banner can also take a lighter video for phones, and a preview image shows instantly while the video loads.

### Configuration (environment variables)
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection (RDS) |
| `PAYLOAD_SECRET` | Signs CMS sign-in sessions |
| `NEXT_PUBLIC_SITE_URL` | Public website address (share images, sitemap, live preview, CMS sign-in protection) |
| `SITE_INDEXING` | `off` keeps the site out of search engines: used while the live site is filled with its final content |
| `PREVIEW_SECRET` | Protects the preview link |
| `S3_BUCKET`, `S3_REGION` | Media storage on Amazon S3 |
| `MEDIA_PUBLIC_URL` | CDN address for media files |
| `CLOUDFRONT_DISTRIBUTION_ID` | Clears the CDN cache when content is published |
| `GRAPH_*` (four settings) | Outgoing email through PLG's Microsoft 365 (form emails, password resets) |
| `FORMS_NOTIFY_TO` | Address that receives the form emails (default info@powerleaguegaming.com) |
| `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | Fallback for the forms' Google reCAPTCHA keys; normally the keys are entered in the CMS (Header & footer → Spam check) |

### Release process
1. Database changes are versioned as **migrations** and applied with `npm run migrate` before a release.
2. `npm run build` produces the optimised site; `npm run start` serves it on the EC2 server.
3. There is one hosted environment, the live site. Changes are checked on a developer's computer before each release.

### Backups
RDS automated daily backups with point-in-time recovery, a snapshot before each release, and versioning on the S3 media bucket.

### Local installation
Developers can run the full website and CMS on their own computer by following `docs/local-setup.md` (requirements, step-by-step installation, database options, troubleshooting). No cloud account is needed for local development.

## 9. Project status and roadmap

| Step | Scope | Status |
|---|---|---|
| 1 | Foundation, CMS, header/footer, **Home page** | ✅ Complete — in review |
| 2 | **About Us** (banner, section menu, overview diagram, pillars, Mujtamae, vision & mission, why the UAE, ownership, more about us, call to action) | ✅ Complete — in review |
| 3 | **Our Story** (banner, section menu, the combination with "lanes into one" diagram, more about us, call to action) | ✅ Complete — in review |
| 4 | **The Team** (banner, section menu, team directory with grid / org chart / filter / profile panel, group scale, more about us, call to action) | ✅ Complete — in review |
| 5 | **Join Us** (banner, section menu, why join with "one line across lanes" diagram and markets, statement, open roles with filter, application form, more about us) | ✅ Complete — in review. **CV upload logic deferred** (see below) |
| 6 | **Services** (banner, numbered section menu that stays at the top, four categories, our approach, four service details, call to action) | ✅ Complete — in review |
| 7 | **Our Work** (video banner with pause button, filter bar, eight case study tiles, full case study view, brand logos, call to action) | ✅ Complete — in review. Extra case study sections from the design kept in the backlog |
| 8 | **Contact** (banner, detailed enquiry form with promises and choices, office with live local time, copy and directions) | ✅ Complete — in review |
| 9 | **Legal** (Terms & Conditions, Privacy Policy, Cookies: header, document switcher, numbered contents, sections, cookie table, questions box). `/legal` opens Terms | ✅ Complete — in review. Wording by counsel still needed; cookie preferences button waits for the consent platform |
| — | **Design update of 16–23 December**: new photos on About (banner, three pillars, Mujtamae with its name on the photo, Why the UAE), on the "More about us" tiles and for the Contact office; a new Our Work banner video; own films with cover pictures for Call of Duty, EA Sports, KFC and Pizza Hut; own visuals for G42 (computer-made placeholders until project photos arrive) | ✅ Done. Compared with the design at desktop, tablet and phone widths |
| — | **New photos from the design team** (3 Dec): own photos for Home (banner video, sections, key numbers, case study tiles), Services (banner, categories, service photos) and seven of the eight case studies (tile, banner, five-photo gallery, photo after the impact); 40 client logos in the logo strip. Case studies gained a banner image and a "play the clip whenever on screen" option. Also taken over: the new Home card photo shape and sliders from 1188 px, new favicons; photo crops now follow the design on every banner and call to action | ✅ Done. Compared with the design at desktop, tablet and phone widths |
| — | **Pre-launch fixes from testing** (20 Nov): security headers, staging kept out of search, start-up settings check, CMS sign-in protection, safe links, forms send once and are accessible, long text wraps, images update every page when changed in the CMS, lighter pages, "Open in a new tab" everywhere | ✅ Done. Also done: Node and CMS upgrade with the latest security updates (no high-severity issues left in the packages). Still to do: a lighter phone version of the Home video |
| 10 | Go-live (Option B, DigitalOcean): hosting, database, media storage, CDN, email (Microsoft 365), domain; cookie banner and Google Tag Manager; powerleaguegaming.com forwarded to the new domain | Planned |

### Decided (17–18 December 2026): form emails and CVs (built), spam check (built), cookie banner, old domain
- **Forms:** every form submission (Home, Contact, job applications) is emailed to **info@powerleaguegaming.com**, with the CV attached to job applications. Pressing Reply answers the visitor. A copy of each message, without the CV, stays in the CMS (**Inbox → Form messages**). There is no HubSpot connection (this replaces the HubSpot decision of 8 December). CVs can be PDF or Word files up to 3 MB and are never stored on the website. **Built on 18 December 2026.** PLG's Microsoft 365 administrator has approved the website's app; live sending starts with the live site. Messages stay in the CMS until PLG deletes them. If an email with a CV can't be sent, the applicant is asked to try again; other messages are always kept in the CMS. Details: `docs/backlog-form-emails.md` and `docs/backlog-cv-upload.md`.
- **Spam check:** Google reCAPTCHA (invisible version) on every form, so visitors see no tick box and the forms look as designed; a small Google badge shows in the bottom-right corner of pages with a form, and only a suspicious sender gets a picture puzzle. It can be switched off per form in the CMS (**Spam check**). We create the keys in PLG's Google account (free, no card). The keys are entered in the CMS (**Header & footer → Spam check**), so PLG can replace them at any time without a developer: the website uses new keys as soon as they are saved. The secret key is never shown on the website. **Built on 18 December 2026**; it starts working once the keys are entered.
- **Cookie banner:** Cookiebot free plan instead of CookieYes (no monthly fee; one domain, up to 50 pages), account created with PLG's Google account (powerleaguegaming@gmail.com). GDPR opt-in, choice kept one year, Google Consent Mode, monthly cookie scan and consent log. PLG's existing Google Tag Manager container loads the same tools as today, each only after consent. Cookiebot fills in the cookie list on the Cookies page. Planned implementation: `docs/backlog-cookie-consent.md`.
- **Old domain:** at go-live, powerleaguegaming.com forwards page by page to the new website; its email addresses keep working. Planned in `docs/backlog-old-domain-redirect.md`.

## 10. Items needed from PLG Acachet

The full list is in the separate document **"What we need from you"** (`docs/client-action-items.md`, also shared as a Google Doc). In short:

- **Cookies and visitor statistics:** access to the existing Google Analytics property and the Google Tag Manager container (the cookie banner needs no account), so the tools the current website uses carry over.
- **Blog posts** on the current website (about 76): move them, or point their old addresses to new pages. Not blocking the launch.

Already decided: no scheduled publishing, no Arabic version, legal wording written by PLG's counsel, and everyone PLG adds to the CMS has full access. Hosting is handled separately. Placeholder content that the design itself marks (team bios and social links, job descriptions, three case study key visuals, gallery photos, "[to confirm]" facts, legal text) is entered by PLG directly in the CMS, on the live website. There is no separate test site, so placeholders are public until they are replaced. The first CMS account is PLG (powerleaguegaming@gmail.com).
