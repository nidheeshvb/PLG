# PLG Acachet Website — Architecture

_Last updated: 28 December 2026 · Covers Phase 1, steps 1–9 (foundation and every page: Home, About, Our Story, The Team, Join Us, Services, Our Work, Contact and Legal) and the proposed AWS production setup_

This document describes **how the application is built** (Part A) and **how it is hosted** (Part B).
It contains no secrets and can be shared with the client. Diagrams use Mermaid (they render on GitHub, GitLab and most Markdown viewers).

- **Decided** = built and in use. **Proposed** = recommended, waiting for a client decision (mainly hosting).

---

# Part A — Application architecture

## A1. System context

```mermaid
flowchart LR
  V[Website visitors] -->|HTTPS| APP
  E[Content editors] -->|HTTPS /admin| APP
  subgraph APP[PLG Acachet application · one Next.js deployment]
    W[Public website]
    C[Payload CMS: admin UI + API]
  end
  APP --> DB[(PostgreSQL)]
  APP --> M[(Media storage)]
  APP -. later .-> X[Email / CRM]
```

The website and the CMS are **one application** (Next.js with Payload CMS embedded). There is no separate CMS server, no headless-CMS subscription and no extra network hop between them: the website reads content through Payload's in-process Local API.

## A2. Technology stack (decided)

| Layer | Choice | Version |
|---|---|---|
| Runtime | Node.js | 22.23.5+ (22 line; or 24.22.3+ / 26.13.1+) |
| Web framework | Next.js, App Router, React Server Components | 16.4 |
| UI | React, TypeScript (strict), CSS Modules | React 19.2 |
| CMS | Payload CMS (admin UI, REST/GraphQL API, Local API) | 3.94 |
| Rich text | Lexical editor (restricted toolbar for editors) | via Payload |
| Database | PostgreSQL via `@payloadcms/db-postgres` (Drizzle) | PG 14+ |
| CMS plugins | Nested docs (page tree + breadcrumbs), SEO (meta tab) | 3.94 |
| Images | `next/image` + `sharp` (responsive WebP/AVIF) | |
| Live preview | `@payloadcms/live-preview-react` + Next.js draft mode | |
| Media storage | `@payloadcms/storage-s3` (Amazon S3), local disk when not configured | 3.94 |
| CDN refresh | `@aws-sdk/client-cloudfront` (invalidation on publish) | |
| Email | Microsoft Graph `sendMail` (own adapter, no package) | v1.0 |

## A3. Layered structure

```mermaid
flowchart TB
  subgraph Presentation
    R["Route: app/(frontend)/[[...slug]]/page.tsx<br/>Layout: header, footer, global behaviours"]
    RB["RenderBlocks: blockType → component<br/>+ page context (breadcrumbs, section-menu items)"]
    B["Blocks: Banner, Section menu, Lead paragraph, Text with image, Cards, ... (config + component + CSS)"]
    UI["UI primitives: Button, CMSLink, Media, RichText,<br/>SectionHeader, Section, Slider, Marquee, Parallax,<br/>WordReveal, cursor, reveal"]
  end
  subgraph Content
    F["Reusable CMS field groups: link, section header,<br/>section settings, rich text, media, slug, call to action"]
    COL["Collections & globals: Pages, Case studies, Partners,<br/>Team members, Open roles, Media, Form messages, Users · Header & footer"]
  end
  subgraph Data
    L["lib/payload.ts: the only data-access module"]
    P[Payload Local API]
  end
  R --> RB --> B --> UI
  B -. fields defined by .-> F
  F --> COL
  R --> L --> P --> PG[(PostgreSQL)]
```

**Rules that keep it maintainable**
1. UI primitives know nothing about the CMS; blocks combine primitives; pages only list blocks.
2. Every block is assembled from the same field groups, so all sections edit the same way.
3. All database reads go through `src/lib/payload.ts`; components receive data as props.
4. New pages reuse blocks first, then add a variant to an existing block, and only then add a new block.

## A4. Source layout (`web/src`)

| Path | Responsibility |
|---|---|
| `app/(frontend)/` | Website: root layout, the single page route, form server action, preview routes, sitemap, 404 |
| `app/(payload)/` | Payload admin UI and REST/GraphQL API (generated) |
| `app/robots.ts` | robots.txt |
| `blocks/<Name>/` | One folder per section type: `config.ts` (CMS fields), `Component.tsx`, `Component.module.css` |
| `blocks/index.ts`, `blocks/RenderBlocks.tsx` | Block registry for the CMS and for rendering |
| `blocks/context.ts` | Page context handed to every block (page title/path/breadcrumbs, section-menu items derived from the sections) |
| `collections/`, `globals/` | Content model |
| `fields/` | Reusable CMS field groups |
| `access/` | Permission rules (admin / editor / public) |
| `components/layout/`, `components/ui/` | Header, footer, logo; UI primitives |
| `hooks/` | Shared scroll loop (`useRafScroll`), reduced-motion |
| `lib/` | Data access, link resolution, preview URL, revalidation, fixed routes |
| `styles/` | Global design tokens, reset, shared typography |
| `seed/` | Imports prototype content into the CMS |
| `migrations/` | Versioned database schema changes |
| `payload.config.ts`, `payload-types.ts` | CMS configuration; generated TypeScript types |

## A5. Content model

```mermaid
erDiagram
  PAGES ||--o{ PAGES : "parent (nested pages)"
  PAGES ||--o{ SECTION : "layout (ordered)"
  SECTION }o--o{ MEDIA : "images / videos"
  SECTION }o--o{ CASE_STUDIES : "Case study showcase"
  SECTION }o--o{ PARTNERS : "Logo strip"
  SECTION }o--o{ PAGES : "button links"
  CASE_STUDIES }o--|| MEDIA : "cover image / video"
  PARTNERS }o--|| MEDIA : "logo"
  SITE_SETTINGS }o--o{ PAGES : "menu, sub-menu, footer & call-to-action links"
  SITE_SETTINGS }o--o| MEDIA : "call-to-action image"
  USERS ||--o{ PAGES : "edits (versions)"
  FORM_SUBMISSIONS }o--|| WEBSITE_FORM : "created by"
```

| Entity | Key fields | Notes |
|---|---|---|
| Pages | title, slug, parent, path (computed), forwardTo, footerStyle (standard / As About Us), layout (sections), meta (SEO) | Drafts, autosave, versions (no scheduled publish) |
| Section (block) | blockType + its fields + Section settings (anchorId, navLabel, theme, hideSection) | Stored inside the page |
| Case studies | title, slug, cardTitle, summary, client, services[], image, video, autoplayClip, heroImage, wide, keyVisualPending, market, year, brief, approach, results[], points[], gallery[] (≤5), still, film, filmPoster, captions, metaDescription, sortOrder | Tiles (Home, Our Work) and the full case study at `/our-work#case-<slug>`; `[brackets]` = to be confirmed |
| Partners | name, logo, height, mobileHeight, sortOrder | |
| Team members | name, jobTitle, photo, group (management / creative / staff), department (top / commercial / delivery / operations), headOfDepartment, accountOwner, bio, linkedin, instagram, x, sortOrder | The Team page directory; org chart derived from department + head |
| Open roles | title, team (commercial / delivery / creative / analytics), location, employmentType, summary, points[], isOpen, sortOrder | Join Us "Open roles" list and the application form's role list (only `isOpen`) |
| Media | file, alt, focal point | Images, SVG, MP4/WebM |
| Form submissions | form (enquiry / application), name, email, phone, company, interests, consent, role, discipline, profileLink, message, page | Created only by the website. Application fields shown only for job applications. No CV file yet: the form shows the CV field, but the file is not sent (backlog) |
| Users | email, password, name, role (admin / editor; defaults to admin and is hidden: everyone PLG adds has full access) | |
| Site settings (global) | headerLinks (+ subLinks for the mobile menu), mobileMenuNote, cta (site-wide call to action), company (name, email, address, phone), footerLinks, legalLinks (each with an optional short text for the Home and About Us style footers), social, copyright, recaptcha (siteKey, secretKey: the forms' Google reCAPTCHA keys, tab "Spam check"; the secret is readable only by signed-in users) | |

**Page addresses** are computed, not typed: `home` → `/`; other pages → their nested path (e.g. `/about/our-story`, `/legal/terms`), stored in `path` and used for lookups. Our Story, The Team and Join Us are children of About.

**Derived, never typed by editors:** breadcrumbs (from the nested-docs page tree), section-menu links (from each section's Section ID + "Name in section menu", or from the main menu's sub-links for the group containing the page, plus a "Back to <parent>" link), card numbers (from order), the Team org chart (from each member's position and column head) and filter options with counts (from member groups), the Join Us role filter buttons with counts (from each role's team), service numbers ("02 / 04") and alternating bands (from the order of Service detail sections), the current-page highlight in the header (from the URL).

**Sections available (step 9):** Banner (`hero`: showreel / page, with headline size, larger/smaller-on-phones + photo style options), Section menu (`sectionNav`: sections / menu; bar / sticky numbered), Lead paragraph (`leadText`: text size, orange words tail / particular words / phrase, diagrams "merge", "weave" and "cross", details row with labelled list, heading, notes, grey band, closing line), Text with image (`mediaText`: fade / card), Cards (`cardCarousel`: service / pillar), Stacking panels, Side-by-side statements (`statements`), Text over image (`backgroundText`), Key numbers, Logo strip (optional label → slim look), Case study showcase (optional per-tile photo), Case study grid (`caseStudyGrid`: sticky filter, tiles, full case study view by URL hash), Group structure (`ownership`), Team directory (`teamDirectory`: reads Team members; grid / org chart, filter, profile panel), Group chain (`groupScale`), Open roles (`openRoles`: reads Open roles; team filter, expandable rows, "Apply" prefills the form), Statement (centered / band), Link tiles (`linkTiles`: standard / tall / numbered), Service detail (`serviceDetail`: nested content pieces photo / highlight / list / collage; number and band from position), Call to action banner (`ctaBanner`, site-wide default in Site settings with per-page override), Form (enquiry / detailed enquiry / application), Office (`offices`: photo, live local time, contact rows with copy / directions), Legal document (`legalDocument`: header, switcher between legal pages, numbered contents, sections with cookie table / contact card / preferences button). Pages can forward to another page (`forwardTo`: `/legal` → `/legal/terms`, excluded from the sitemap).

## A6. Request lifecycle (public page)

```mermaid
sequenceDiagram
  participant V as Visitor
  participant CDN as CDN / edge cache
  participant N as Next.js server
  participant P as Payload Local API
  participant DB as PostgreSQL
  V->>CDN: GET /about
  alt page already built
    CDN-->>V: static HTML (fast)
  else first request or revalidated
    CDN->>N: render
    N->>P: find page where path = "/about"
    P->>DB: query (published only)
    DB-->>P: page + sections (+ related media, case studies)
    P-->>N: typed data
    N-->>CDN: HTML (cached)
    CDN-->>V: HTML
  end
  V->>CDN: images / video (/api/media/file/…, optimised by next/image)
```

- All published pages are generated at build time (`generateStaticParams`) and served as static HTML.
- Images are resized and converted per device by `next/image`; files come from media storage. A photo cropped to fill a box narrower than itself (banners on phones, tall tiles) asks for a file as wide as the photo is drawn, worked out from the photo's own shape (`Media` `CoverSize`).
- A page linked from another page (buttons, tiles, menus, the legal switcher) is loaded with only its name, address and breadcrumbs (`defaultPopulate` on Pages), not its sections, which keeps each page's HTML small (Home 111 KB).

## A7. Editing and publishing lifecycle

```mermaid
sequenceDiagram
  participant E as Editor
  participant A as CMS admin (/admin)
  participant DB as PostgreSQL
  participant PV as Preview pane (draft mode)
  participant S as Public site
  E->>A: edit a section
  A->>DB: autosave draft (every ~0.6 s)
  A-->>PV: "saved" event
  PV->>DB: re-render page with draft content
  E->>A: Publish changes
  A->>DB: save published version
  A->>S: revalidate that page's path (header/footer/logos/case studies/team/roles/images, or the page's address, name, forwarding or published state changed: whole site)
  S-->>S: next request rebuilds the page
```

- Preview opens `/next/preview?path=…&secret=…`, which turns on Next.js **draft mode** for that browser only. Visitors never see drafts.
- Draft mode can be turned off at `/next/exit-preview`.

## A7b. Case study view (Our Work)

```mermaid
sequenceDiagram
  participant V as Visitor
  participant G as Case study grid (browser)
  participant W as Case study view
  V->>G: click a tile (or open /our-work#case-kfc)
  G->>G: location.hash = case-<slug>
  G->>W: hash → open case study (all case studies were loaded with the page)
  W->>W: lock page scroll, set tab title + description, pause banner video, focus ×
  V->>W: Esc / × / Next
  W->>G: replace hash with #cases (no jump), restore title, focus the tile
```

All case study content is part of the statically built Our Work page, so opening one needs no server request.

The banner of an open case study is its **Banner image** if set, else its clip, else its key visual. The gallery shows up to five photos: a full five-photo gallery on its own, a shorter one after the key visual. A tile clip plays on hover (on phones, when the tile is on screen); with **autoplayClip** it plays whenever a quarter of the tile is on screen. The film after the impact shows **filmPoster** (else the key visual) as its cover; a case study with neither film nor clip shows that picture instead.

## A8. Form submission flow

```mermaid
sequenceDiagram
  participant V as Visitor
  participant F as Form (browser)
  participant SA as Server action submitEnquiry / submitContact / submitApplication
  participant DB as PostgreSQL
  participant M as Microsoft Graph (PLG's Microsoft 365)
  participant G as Google reCAPTCHA
  V->>F: fill in + submit
  F->>F: check name, email (application: discipline, CV type and 3 MB)
  F->>G: reCAPTCHA (invisible): token, rarely a picture puzzle
  F->>SA: POST form data + token (application: CV file)
  SA->>SA: honeypot check, validate again, trim lengths
  SA->>G: verify the token (siteverify), unless Spam check is off for that form
  SA->>SA: application: CV size, ending and real content (PDF / Word signature), read in memory
  SA->>DB: application only: look up the posted role, keep it only if open
  SA->>DB: create Form message (server-only permission; CV file name and size only)
  SA->>M: email to FORMS_NOTIFY_TO (info@), Reply-To = visitor, CV attached
  SA-->>F: ok / field errors / "Sorry, something went wrong" if an email with a CV failed
  F-->>V: "Sent" + thank-you message (or the error, with the form kept)
```

**Spam check (built 18 Dec 2026):** Google reCAPTCHA v2 **Invisible** (`integrations/recaptcha.ts`, `blocks/Form/useRecaptcha.tsx`). **The keys are edited in the CMS** (Header & footer → Spam check, added 18 Dec 2026): PLG pastes or replaces them and saves; no rebuild or deploy. The site key is not written into the pages: the browser asks `/next/recaptcha` for it (never cached) the first time a visitor focuses a form, so a new key applies at once, even where the CDN still holds an older copy of a page. The secret key is readable only by signed-in users (never in the public API or in page data: `getSiteSettings` leaves the keys out, `getRecaptchaKeys` is server-only). Saving checks that both keys are filled in (or both empty) and look like reCAPTCHA keys; Google can't confirm a secret key without a real visitor token, so the admin text asks for one test message after a change. Both CMS fields empty → `RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET_KEY` on the server (fallback), else off. If Google gives the browser no answer for 15 s (wrong site key, domain missing from the key, Google blocked; time with the picture puzzle open doesn't count), the form stops waiting, the server refuses with the message below and logs a hint to check the keys; a wrong secret key is logged as an error and the message let through. No tick box, so the forms keep the prototype's look; Google's badge sits in the bottom-right corner of pages with a form and a picture puzzle appears only for suspicious visitors. Google's script loads the first time the visitor focuses a form (not on page load), after the site key has been fetched; no key → Google never loads. Each Form section has a **Spam check** switch (default on); the server requires a valid token unless every Form section of that type on the sending page has it switched off (unknown page: required). A refused check returns "We couldn't confirm this was sent by a person. Please try again." with the form kept; if Google can't be reached from the server, the send is let through (logged) rather than refusing real visitors. Keys: type "v2 Invisible reCAPTCHA badge", created in PLG's Google account for plgacachet.com (questionnaire 1.5); a separate test key for localhost/staging.

On Join Us, "Apply for this role" in the Open roles section sends a browser event that the application form listens for; it selects that role and its discipline and the link scrolls to the form.

**Every submission is emailed to info@powerleaguegaming.com, with the CV attached to job applications; no HubSpot integration** (decided 17 Dec 2026, replacing the HubSpot decision of 8 Dec; built 18 Dec 2026: `lib/formEmail.ts`, `lib/cvRules.ts`; backlog items 1–2 until a real email arrives). After saving the Form message, the same server actions send the email through the email integration (Microsoft Graph, from PLG's own mailbox), with Reply-To set to the visitor. The CV (PDF/Word, up to 3 MB, checked in the browser and again on the server, including its real content) is read in memory and attached, never written to our server, the database, the media bucket or the CDN; the Form message keeps only its name and size (**CV file**). If the email fails and a CV was attached, the applicant sees an error and can send again (a retry may leave a second Form message), because the CV exists only in the email. Without a CV the visitor sees success: the message is in Form messages, and the failure is logged. A live site with no email service counts as a failed email. Server action uploads are allowed up to 5 MB (`serverActions.bodySizeLimit`). Without an email service (local) each send prints a `[form email]` line.

## A9. Rendering model

| Concern | Approach |
|---|---|
| Server vs client | Server components render markup; small client components add behaviour (menu, sliders, carousels, scroll effects, forms) |
| Scroll effects | One shared, frame-batched scroll loop (`useRafScroll`): all layout reads, then all style writes, at most once per frame |
| Reveal on scroll | One global observer adds `.in` to elements marked `data-reveal` (fade/slide in) or `data-inview` (no styling; blocks start their own animations, e.g. diagram lines, report bars, nested frames) |
| Page context | `RenderBlocks` passes each block the page (title, path, breadcrumbs) and the section-menu items, so the Banner breadcrumb and the Section menu need no editor input |
| Styling | Global tokens + shared typography; everything else in per-component CSS Modules |
| Header tone | Sections with white backgrounds mark themselves `data-nav-tone="light"`; the header reads that while scrolling |
| Accessibility | Reduced-motion respected everywhere; keyboard menu; labelled controls; sideways-scrolling rows (sliders, cookie table) focusable; form errors marked on the field, linked to it and announced; no heading level skipped |
| Long text | Button labels stay on one line and are clipped when the button reaches its column or the screen edge (as in the design); diagram labels and long words wrap; nothing editable pushes the page wider; one-line titles stay on one line until they reach the screen edge |

## A10. Security model

| Area | Measure |
|---|---|
| Authentication | Payload auth (hashed passwords, signed sessions via `PAYLOAD_SECRET`) |
| Authorisation | Admin (every account PLG creates): everything. Editor role kept in code, unused. Public: published pages and media only |
| Drafts | Readable only by signed-in users; preview route protected by `PREVIEW_SECRET` |
| Form messages | API create/update disabled; only the server action can create them. Kept until PLG deletes them in the CMS (decided 28 Dec 2026) |
| Secrets | Environment variables only; `.env` never committed |
| Indexing | `/admin`, `/api`, `/next` disallowed in robots.txt. `SITE_INDEXING=off` (staging, test sites) keeps the whole site out of search engines: robots.txt `Disallow: /`, noindex on every page, `X-Robots-Tag` header, empty sitemap |
| Response headers | Set by the app on every response (`next.config.ts`): HSTS (1 year), `X-Frame-Options: SAMEORIGIN` + CSP `frame-ancestors 'self'` (the CMS live preview frames the site), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, Permissions-Policy (camera, microphone, location, payment, USB off), Content Security Policy in **report-only** mode until staging shows no reports; no `X-Powered-By` |
| Cross-site requests | Payload's CSRF and CORS lists hold only the site's own address (`NEXT_PUBLIC_SITE_URL`): the sign-in cookie is ignored on requests from any other site |
| Links | Every link field (buttons, menus, rich text, social profiles) accepts only `https://`, `http://`, `mailto:`, `tel:`, site paths and `#sections`, so no `javascript:` links |
| API | Related content is never loaded more than 3 levels deep (`maxDepth`) |
| Forms | Server-side validation; a send lock stops double submissions; Contact choices are checked against the form's own list; honeypot field; Google reCAPTCHA v2 Invisible checked on the server (switch per form, A8). The forms post themselves (not through React's automatic form action), so a refused send keeps what the visitor typed |
| Settings check | In production the app stops at start-up with a clear message when `DATABASE_URL`, `PAYLOAD_SECRET` or `NEXT_PUBLIC_SITE_URL` is missing, or when the site address is still localhost while S3, CloudFront or email is switched on |

## A11. Build and release pipeline

```mermaid
flowchart LR
  G[Git push] --> CI["CI: install → lint → typecheck → build"]
  CI --> MIG[Run database migrations on target]
  MIG --> DEP[Deploy new version]
  DEP --> SMK[Smoke check: home page, /admin login]
```

| Command | Purpose |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | Quality gates |
| `npm run migrate:create -- <name>` | Generate a migration after a schema change (committed to git) |
| `npm run migrate` | Apply migrations to a database |
| `npm run seed` | Load prototype content (development / first setup only) |
| `npm run generate:types` | Regenerate TypeScript types from the CMS config |

---

# Part B — Server architecture

The production plan is the **AWS Middle East (UAE) architecture** in [`hosting-architecture.md`](hosting-architecture.md) (prepared 12 November 2026). Development proceeds on that basis. It may change later, so every external service is connected through environment variables and can be swapped without code changes (section B9).

**Option B (DigitalOcean managed setup), in the hosting doc since 22 November 2026.** It replaced the 21 November AWS cost-optimised option. **Chosen on 27 December 2026**; the AWS setup below stays as the alternative.

| Area | Option B |
|---|---|
| App | DigitalOcean App Platform: one always-on Node app (`next start`), the same as on EC2. Automatic restart, zero-downtime deploys from GitHub, one-click rollback. Size 2 GB (1 GB to test) |
| Database | DigitalOcean Managed PostgreSQL (UTF-8): daily backups, 7-day point-in-time restore. Optional standby node (~US$15/month) for about 1-minute failover |
| Media | DigitalOcean Spaces with its CDN, through the existing S3 adapter (`S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`, `MEDIA_PUBLIC_URL`). 250 GB + 1 TB transfer included. A separate private bucket for CVs later |
| CDN, DNS, firewall | Cloudflare free plan in front of the app. **DNS decided 2026-11-22 (Route 1):** PLG's domain stays registered at GoDaddy, and only its nameservers move to Cloudflare. Before the switch, check every imported record against GoDaddy (email MX/SPF/DKIM, other subdomains, verification records). The old site keeps running until launch day, when one record changes. A `staging.` record can be added at any time. Videos and media are served from the Spaces CDN, not proxied through Cloudflare (Cloudflare's free-plan terms on serving video) |
| Region | No UAE data centre: Frankfurt or Bangalore. App, database and Spaces in the same region, so first-time image optimisation reads the originals quickly |
| Cost | About US$45/month at list prices, monthly, no contract (live site only): App Platform 2 GB $25, PostgreSQL 1 GB $15.15, Spaces $5 (checked 27 Dec 2026). Cloudflare Free and UptimeRobot Free: $0 |
| Staging | Optional own small App Platform app plus a separate database in the same managed PostgreSQL cluster: about US$5–12/month extra (total about US$50–57). Can be switched off when not needed |

- **One app instance:** Next.js keeps its page cache per instance, and `revalidatePath` only refreshes that instance's copy. Scaling to two instances would need a shared cache handler.
- **Settings prepared 28 December 2026:** `.do/app.yaml` (live), `.do/app.staging.yaml` (test site); steps and reasons in [`hosting-setup.md`](hosting-setup.md). PLG writes the final content on the test site; at launch its database and media are copied to the live site. No tracking on the test site. Location: Frankfurt (new Spaces buckets are switched off in Bangalore).
- **App work for Option B:**
  - set the Spaces endpoint for media (no code change expected; to verify);
  - a Cloudflare version of `integrations/cdn.ts` if Cloudflare is to cache whole pages (otherwise it only caches static files and media);
  - ~~an App Platform spec with the health check `/next/health`~~ done 28 Dec 2026;
  - check that 1 GB of memory is enough and that sharp works on the platform;
  - email: Microsoft Graph over HTTPS from PLG's Microsoft 365 mailbox (`GRAPH_*` settings), decided 24 Dec 2026; no DNS records needed;
  - powerleaguegaming.com added to Cloudflare too, with redirect rules forwarding it page by page to the new domain (decided 17 Dec 2026, `docs/backlog-old-domain-redirect.md`), keeping its mail records.
- **Storage measured on 22 November 2026:**
  - media is 6.8 MB (41 files; the Home video is 4.5 MB of it);
  - the database is well under 100 MB, and page history is capped at 30 versions per page;
  - expected growth is about 0.5 GB a year (about 5 GB a year with heavy use).

## B1. Hosting requirements

The application is a **long-running Node.js server** (not a static export): the CMS admin, API, form handling, preview and on-demand page rebuilds need a running server. That fits Amazon EC2.

| Component | Requirement |
|---|---|
| Application | Node.js 22.23.5+, 2 GB RAM recommended (image resizing and the CMS admin build), 2 vCPU |
| Database | PostgreSQL 14+, managed (Amazon RDS), automated backups and point-in-time recovery |
| Media storage | Amazon S3 bucket (application uses it when `S3_BUCKET` is set) |
| CDN | Amazon CloudFront in front of the site and the media bucket |
| TLS | AWS Certificate Manager certificate on the client's domain |
| Email | Form emails to info@powerleaguegaming.com and CMS password resets, sent from PLG's Microsoft 365 through Microsoft Graph (HTTPS), decided 24 Dec 2026 |

## B2. Environments

| Environment | Purpose | Database | Media | Status |
|---|---|---|---|---|
| Local development | Building and testing | Embedded PostgreSQL started by `npm run db` (port 5433, data in `web/.postgres`) | Local `web/media/` folder | **In use** |
| Staging | Client review of each step | RDS PostgreSQL (separate database or small instance) | Separate S3 bucket or prefix | Planned (same AWS setup, smaller sizes) |
| Production | Live website | RDS PostgreSQL | S3 bucket + CloudFront | Planned |

Each environment has its own database, bucket and secrets. Once live, content is entered in production; staging can be refreshed from a production snapshot.

## B3. Production topology (AWS me-central-1)

```mermaid
flowchart LR
  U[Visitors & editors] --> R53[Route 53 · DNS]
  R53 --> CF["CloudFront · CDN + TLS (ACM)<br/>optional AWS WAF"]
  CF -->|"pages, /_next/*, /admin, /api"| EC2["EC2 · Next.js + Payload CMS<br/>(Node 22, process manager)"]
  CF -->|"media files"| S3[(S3 · media bucket)]
  EC2 --> RDS[(RDS for PostgreSQL)]
  EC2 -->|uploads| S3
  EC2 -->|"invalidate on publish"| CF
  EC2 -. email .-> GRAPH[Microsoft Graph]
  EC2 -. logs & metrics .-> CW[CloudWatch]
```

| # | Component | AWS service | Role in this application |
|---|---|---|---|
| 1 | DNS | Route 53 | Domain → CloudFront |
| 2 | Certificate | ACM | HTTPS on the domain (certificate for CloudFront is issued in us-east-1, as CloudFront requires) |
| 3 | CDN | CloudFront | Caches pages, images and videos at edge locations including the UAE |
| 4 | Application | EC2 | Runs `next start` (website + CMS) |
| 5 | Database | RDS for PostgreSQL | All CMS content, users, form messages |
| 6 | Media | S3 | Every upload from the CMS |
| 7 | Firewall (optional) | WAF | Bot and common-attack protection on CloudFront |
| 8 | Monitoring | CloudWatch | Logs, metrics, alarms, health check on `/next/health` |

### CloudFront behaviours (recommended)

| Path | Origin | Caching |
|---|---|---|
| `/_next/static/*` | EC2 | Cache long (files are content-hashed) |
| `/_next/image*` | EC2 | Cache, include query string in the cache key |
| `/admin*`, `/api/*`, `/next/*` | EC2 | **No caching**; forward cookies, headers and query strings |
| Media path (e.g. `media.<domain>/*` or `/media/*`) | S3 (Origin Access Control) | Cache long |
| Default (`/*`, pages) | EC2 | Cache using the origin's headers; forward the draft-mode cookie so previews bypass the cache |

When an editor publishes, the application clears the changed page from both Next.js's cache and CloudFront (`CreateInvalidation`; whole site for header/footer changes, and when a logo, case study, team member or open role is changed or deleted, and when a page is moved, renamed, unpublished or deleted, because other pages link to it).

## B4. How images and videos are delivered

| Media | Delivery |
|---|---|
| Images | Uploaded to S3. `next/image` serves each device a resized AVIF/WebP version; those versions are cached on the server and at CloudFront |
| Background videos | Optimised MP4 files in S3, delivered through CloudFront. The banner supports a separate lighter **mobile video** (≤900px) and shows the poster image instantly |
| Logos (SVG) | Served as-is from S3 via CloudFront |
| More or longer videos | Not needed at launch: the short videos (two page banners, five case study films of 3–8 MB) are stored with the other media (S3, or Spaces in Option B) and delivered through the CDN. If more or longer videos (e.g. full films with a player) are needed later, consider a video service such as Bunny Stream; the rest of the architecture stays the same |

## B5. Data, backups and migrations

| Concern | Approach |
|---|---|
| Schema changes | Versioned migrations in `web/src/migrations`, applied with `npm run migrate` before each release. One `initial` migration creates the full schema on an empty database (tested 2026-11-18: identical to the development schema). Each new migration is tested on an empty UTF-8 database before release. The database must be created as UTF-8 |
| Database access | RDS in a private subnet, reachable only from the EC2 security group; TLS connections (`?sslmode=require` in `DATABASE_URL`) |
| Backups | RDS automated daily backups with point-in-time recovery (7–35 days); snapshot before each release |
| Media | S3 versioning on; bucket private, read through CloudFront Origin Access Control |
| Restore drill | Restore an RDS snapshot to staging before go-live |

## B6. Caching layers

| Layer | What | Cleared by |
|---|---|---|
| CloudFront | Page HTML, `/_next/*` assets, optimised images, media files | Publish (automatic invalidation); deploys for assets (new file names) |
| Next.js server | Pre-rendered pages (all published pages built at deploy) and optimised images | `revalidatePath` on publish; a saved or deleted image or video refreshes the whole site |
| Browser | Content-hashed assets | New deploy |

## B7. Security

- HTTPS only (CloudFront redirect). The app already sends HSTS, frame, content-type, referrer and permissions headers and a report-only Content Security Policy on every response (A10); on staging, switch the CSP to enforced once it reports nothing, or move the headers into a CloudFront response-headers policy so S3 media gets them too.
- EC2 accepts web traffic only from CloudFront (CloudFront managed prefix list in the security group); SSH via AWS Systems Manager Session Manager instead of an open port.
- RDS private, TLS; S3 private with Origin Access Control.
- EC2 IAM role with least privilege: `s3:GetObject/PutObject/DeleteObject/ListBucket` on the media bucket, `cloudfront:CreateInvalidation` on the distribution, CloudWatch logs.
- Secrets (`PAYLOAD_SECRET`, `DATABASE_URL`, `PREVIEW_SECRET`, `GRAPH_CLIENT_SECRET`) in AWS Secrets Manager or SSM Parameter Store, loaded into the process environment.
- Optional AWS WAF managed rules (bot control, common attacks, rate limiting on `/admin` and `/api`).
- Staging: build with `SITE_INDEXING=off` so it stays out of search engines (or put it behind a password / IP allow-list).

## B8. Monitoring and operations

| Need | Approach |
|---|---|
| Uptime | CloudWatch Synthetics canary or Route 53 health check on `/next/health` (returns 200 when app and database are reachable) |
| Logs | Application stdout/stderr shipped to CloudWatch Logs (CloudWatch agent) |
| Alarms | EC2 CPU/memory/disk, RDS CPU/connections/storage, CloudFront 5xx rate, health check failures |
| Process | Node process kept alive by a process manager (systemd or PM2) or run as a Docker container; restarts on failure and on reboot |

## B9. Configuration (environment variables)

Integrations switch on when their variables are set, so the same code runs locally (all off) and on AWS (all on). Full list with comments: `web/.env.example`.

| Variable | Purpose | Production value (example) |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | RDS endpoint, `?sslmode=require` |
| `DATABASE_POOL_MAX` | Most connections one copy of the app opens (default 10) | Option B: 5 live, 4 test site |
| `DATABASE_CA_CERT` | CA certificate of the hosted database; turns on verified encryption | Option B: `${db.CA_CERT}` |
| `BUILD_WITHOUT_DB` | `on` = the build doesn't use the database; pages are made on their first visit | Option B: `on` |
| `CDN_PAGE_CACHE` | `off` = CDNs keep no copies of pages. **Fixed into the build** | Option B: `off`; empty with CloudFront |
| `PAYLOAD_SECRET` | Signs CMS sessions | long random string |
| `NEXT_PUBLIC_SITE_URL` | Public site address: canonical links, sitemap, robots.txt, share images, the CMS CSRF/CORS list. **Fixed into the build** | `https://www.<domain>` |
| `SITE_INDEXING` | `off` keeps the site out of search engines (robots.txt, noindex, `X-Robots-Tag`). **Fixed into the build** | empty on production, `off` on staging |
| `PREVIEW_SECRET` | Protects the preview route | long random string |
| `S3_BUCKET`, `S3_REGION`, `S3_PREFIX` | Media storage on S3 (unset = local disk) | bucket name, `me-central-1`, `media` |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Only outside AWS (EC2 uses its IAM role) | — |
| `S3_ENDPOINT` | Only for S3-compatible services other than AWS | Option B: `https://fra1.digitaloceanspaces.com` with `S3_REGION=us-east-1` |
| `S3_ACL` | `public-read` = uploaded files are public, as the Spaces CDN needs | Option B: `public-read`; empty on AWS |
| `MEDIA_PUBLIC_URL` | Media URLs point at the CDN instead of the app | `https://media.<domain>` |
| `CLOUDFRONT_DISTRIBUTION_ID` | Clear CDN cache on publish | distribution ID |
| `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `GRAPH_MAILBOX` | Outgoing email through PLG's Microsoft 365 (any one unset = printed to console) | Entra app "PLG Website Mailer"; mailbox `info@powerleaguegaming.com` |
| `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | Fallback for the forms' Google reCAPTCHA keys, used only when both CMS fields (Header & footer → Spam check) are empty | Usually unset: PLG's keys go in the CMS |
| `FORMS_NOTIFY_TO` | Address that receives form emails (default info@powerleaguegaming.com) | `info@powerleaguegaming.com` |

Code locations: `web/src/integrations/database.ts` (connection), `storage.ts` (S3), `cdn.ts` (CloudFront), `email.ts` (Microsoft Graph), `recaptcha.ts` (Google reCAPTCHA).

## B10. Deployment on EC2 (outline)

1. Provision RDS, the S3 bucket, CloudFront distribution (behaviours as in B3), ACM certificate, Route 53 records and the EC2 instance with its IAM role.
2. On the instance: install Node.js 22.23.5 or newer (the version Payload 3.94 requires); check out the release; `npm ci`.
3. Provide environment variables (Secrets Manager / Parameter Store → environment). `NEXT_PUBLIC_SITE_URL` and `SITE_INDEXING` are fixed into the build, so they must be set before step 5; the app refuses to start if a required one is missing.
4. `npm run migrate` (applies pending database migrations).
5. `npm run build`, then run `npm run start` under systemd or PM2 (port 3000, behind CloudFront).
6. Check `/next/health`, the home page and `/admin` sign-in; invalidate CloudFront `/*` after the first deploy.
7. First content: run `npm run seed` once against the production database with S3 enabled (uploads go straight to S3), then change the seeded passwords; or enter content in the CMS.

A CI pipeline (e.g. GitHub Actions) can run lint, typecheck and build, then deploy to EC2 via AWS Systems Manager or CodeDeploy.

## B11. Decisions

| Area | Decision | Status |
|---|---|---|
| Application | Next.js + Payload in one deployment | Decided |
| Database engine | PostgreSQL | Decided |
| Local database | Embedded PostgreSQL (no install needed) | Decided |
| Page model | Pages made of reorderable, configurable sections | Decided |
| About sub-pages | Our Story, The Team, Join Us nested under About (`/about/our-story` …), matching the prototype breadcrumb "Home / About Us / Our Story" | Decided (step 2) |
| Call to action | One site-wide "Start a conversation" banner in Header & footer; pages can override | Decided (step 2) |
| Inner-page look | The look shared by every inner prototype page is the default; About's differences (brighter banner photo, fitted headline, tall tiles on black) are options | Decided (step 3) |
| Section menu on About sub-pages | Copies the main menu's About sub-links (one place to edit) | Decided (step 3) |
| Team members | A shared collection (not fields inside the page), so people are edited once and the org chart / filter are derived from each person's group and position | Decided (step 4) |
| Open roles | A shared collection with a "show on the website" switch, read by the Open roles section and the application form | Decided (step 5) |
| CV upload | The CV (PDF/Word up to 3 MB, the limit for emails sent through Microsoft Graph) is attached to the application email to info@powerleaguegaming.com; no CV storage on our hosting | Decided 17 Dec 2026 (replaces HubSpot, 8 Dec); built 18 Dec 2026 with the form emails |
| Cloud & region | AWS, Middle East (UAE) `me-central-1` | **Proposed, development proceeds on it** |
| Server | EC2 running Next.js + Payload | Proposed |
| Database service | RDS for PostgreSQL | Proposed |
| Media | S3 + CloudFront; S3 adapter built in, switched on by `S3_BUCKET` | Proposed; code ready |
| CDN refresh | CloudFront invalidation on publish, switched on by `CLOUDFRONT_DISTRIBUTION_ID` | Proposed; code ready |
| Video | Plain MP4 on S3/CloudFront, optional lighter mobile video; no streaming service at launch | Proposed; code ready |
| Firewall | AWS WAF | Optional |
| Monitoring | CloudWatch, health check `/next/health` | Proposed; endpoint ready |
| Email | Microsoft Graph from PLG's Microsoft 365 mailbox (Entra app "PLG Website Mailer") | Decided and built 24 Dec 2026; approved by PLG (reported 28 Dec 2026); needs a client secret and a real test |
| Server sizing & cost | Base plans cover up to about 100,000 visitors a month (≈8 MB per visit, about 1 TB included transfer on both options). PLG checks Google Analytics and sends figures only if above that (steps in the hosting doc) | Decided 22 Nov 2026; client input only above 100,000/month |
| Hosting option | Proposed AWS setup, or Option B (DigitalOcean App Platform + Managed PostgreSQL + Spaces, Cloudflare in front). Both are in the hosting doc | **Option B, decided 27 Dec 2026** |
| Form destinations | Every form submission emailed to info@powerleaguegaming.com; copy kept in Form messages; no HubSpot | Decided 17 Dec 2026 (replaces HubSpot, 8 Dec); built 18 Dec 2026 |
| Spam check | Google reCAPTCHA v2 Invisible on every form, switchable per form; keys in PLG's Google account | Decided 18 Dec 2026; built 18 Dec 2026; waits for PLG's keys |
| Old domain | powerleaguegaming.com forwards (301, page by page) to the new domain at go-live; its email keeps working | Decided 17 Dec 2026; new domain plgacachet.com (18 Dec 2026) |
| Cookie consent & analytics | Cookiebot free plan (account in PLG's Google account) with Google Consent Mode v2; PLG's existing Google Tag Manager container (GA4, Ads, Meta, LinkedIn, HubSpot, Clarity, FullStory) | Decided 18 Dec 2026: Cookiebot (replaces the self-hosted banner of 17 Dec and CookieYes); waits for GTM access |
