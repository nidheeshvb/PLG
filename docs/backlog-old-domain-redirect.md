# Backlog: forward powerleaguegaming.com to the new site (go-live)

_Status: **decided, not built** (client, 2026-12-17). Done at go-live, outside the app code. Last updated: 2026-12-17._

## Decision

When the new site goes live, **powerleaguegaming.com** (the current WordPress site; the client wrote
"powerleaguegamin.com", a typo) forwards to the **PLG Acachet domain, plgacachet.com** (decided 2026-12-18). Email on powerleaguegaming.com
(info@powerleaguegaming.com receives the form emails) keeps working.

Replaces the 2026-11-19 decision "no old-site redirects for now".

## Waiting for

- The blog decision (questionnaire §5): move the ~76 posts, or forward each to the closest new page.

## How (Option B, likely hosting)

- powerleaguegaming.com's DNS is at GoDaddy (we have access). GoDaddy's own domain forwarding is limited
  (no per-page mapping), so: **add powerleaguegaming.com to Cloudflare's free plan too** (nameservers → Cloudflare;
  Cloudflare imports the existing records). Before switching, export and compare every record, especially
  **MX, SPF, DKIM, DMARC and any verification TXT**, so email and other services are untouched.
- Then Cloudflare **Redirect Rules / Bulk Redirects** (301, keep query strings): a list of old path → new path for
  the known pages and blog posts, then a catch-all `powerleaguegaming.com/*` and `www.` → new home page.
  Check the free plan's limits against the number of URLs (~90).
- The domain needs a proxied DNS record (e.g. `A @ 192.0.2.1`, proxied) for the rules to run.
- The app doesn't need `@payloadcms/plugin-redirects` for this (different domain). Add it only if old paths must
  also work on the new domain.
- After switching: Google Search Console "Change of address" from the old property to the new one; update the
  reCAPTCHA keys' domain list (new keys in PLG's Google account, questionnaire §1.5).

## Old → new page map (draft, confirm with the current sitemap)

Build it from the current site's `sitemap.xml` before go-live: home → `/`, about → `/about`, services →
`/services`, work/case studies → `/our-work`, contact → `/contact`, careers → `/about/join`, privacy/terms/cookies →
`/legal/…`, blog posts → per §5.

## Acceptance criteria

- Every old URL in the sitemap returns one 301 to a working new page (no chains, no 404).
- Mail to info@powerleaguegaming.com still arrives after the DNS move (send a test before and after).
