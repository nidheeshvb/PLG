# Backlog: cookie consent banner and tracking

_Status: **decided, not built**. **Cookiebot free plan** (2026-12-18), account created with PLG's Google account (powerleaguegaming@gmail.com). Replaces the free self-hosted banner (2026-12-17), CookieYes (2026-12-02) and the first Cookiebot plan (2026-11-19). Last updated: 2026-12-28._

## What is built

- The **Cookies** page (`/legal/cookies`) with its cookie table (CMS field, `legalDocument` → `cookieTable`) and the
  "Manage Cookie Preferences" button, which only shows a "not connected yet" note.
- No banner (the prototype has none) and no tracking tags.
- **The live site deploys without tracking** until this is built, and without waiting for the Tag Manager and Analytics
  access. There is no test site (user, 2026-12-28). Tracking needs its own env setting, left empty on developer machines.

## Decision

- Client asked for a **free cookie tool** instead of CookieYes (its free plan stops the banner after 5,000 page
  views a month).
- Tracking stays as found on the current site: **Google Tag Manager GTM-WM428M8L**, which loads GA4
  (G-7FR4DY27YH), Google Ads, Meta Pixel, LinkedIn Insight, HubSpot tracking + chat, Clarity, FullStory. All only
  after consent (questionnaire §2.2).
- Keep the current site's settings: GDPR opt-in, the same five categories (CookieYes's: necessary, functional,
  analytics, performance, advertisement), choice kept for one year.

## Chosen tool: Cookiebot free plan (decided 2026-12-18)

We create the Cookiebot account with **PLG's Google account (powerleaguegaming@gmail.com)**, so PLG owns it; add
our own login as a user. Free for one domain (plgacachet.com) with up to 50 subpages: if the ~76 blog posts move
to the new site (questionnaire §5) it needs a paid plan, so decide the blog before go-live. Check the current
free-plan terms on cookiebot.com when setting it up.

Implementation:

1. Load Cookiebot's script (`uc.js` with `data-cbid`, `data-blockingmode="auto"` off if GTM handles blocking)
   and its Google Consent Mode default **before** GTM, in `(frontend)/layout.tsx`, behind an env var
   (`COOKIEBOT_ID`, integration in `integrations/`, off locally).
2. GTM container GTM-WM428M8L as below (Consent Mode v2; consent checks for tags without built-in support).
3. "Manage Cookie Preferences" button on the Cookies page → `Cookiebot.renew()`; remove the "not connected" note.
4. Cookie list: Cookiebot's monthly scan. Either embed its cookie declaration on the Cookies page or keep the CMS
   cookie table filled from the scan (decide when building; the prototype shows the table).
5. Banner look: Cookiebot's settings (colours, position, texts) matched to the site's tokens as far as it allows.
6. CSP: add `consent.cookiebot.com` / `consentcdn.cookiebot.com` (and the GTM hosts) to the report-only CSP.
7. Settings to copy from the current site: GDPR opt-in, consent kept 12 months.

## Fallback: vanilla-cookieconsent v3 (decided 2026-12-17, replaced 2026-12-18)

Kept in case Cookiebot's free plan stops fitting (more than 50 pages, terms change).

[orestbida/cookieconsent](https://github.com/orestbida/cookieconsent) (`vanilla-cookieconsent` on npm): MIT,
no account, no page-view limit, no external requests (bundled with the site, so no CSP change for it), categories
and services, a preferences modal, translations, and CSS variables to match the site.

Differences from CookieYes, told to the client (questionnaire §2.1):

- **No automatic cookie scan**: the Cookies page table is filled in by us before launch (from the GTM tags) and
  updated by PLG in the CMS.
- **No central consent log**: the choice is a first-party cookie in the visitor's browser. If PLG's counsel needs
  proof of consent, add a small endpoint that stores an anonymous consent id + choices + time (a follow-up).

**Cookiebot free plan was offered as a second option on 2026-12-17 and chosen on 2026-12-18** (see above). Free for one domain with up to 50 subpages (a moved blog would push the site over: paid plan);
monthly cookie scan fills the cookie list; consent log; Google Consent Mode v2; limited styling. PLG creates the
account and adds us. If chosen: load Cookiebot's script (with its Consent Mode default) before GTM instead of the
built-in banner, wire the preferences button to `Cookiebot.renew()`, use Cookiebot's cookie declaration or keep
the CMS table, and add its hosts to the CSP. Check the current free-plan terms on cookiebot.com before setting it up.

## Fallback implementation (vanilla-cookieconsent, only if Cookiebot is dropped)

1. **Component** `components/CookieConsent` (client, in `(frontend)/layout.tsx`): `CookieConsent.run()` with the
   five categories (necessary read-only), `cookie.expiresAfterDays: 365`, revision number (bump to ask again when
   the categories change). Banner text and category descriptions editable in Site settings (new tab
   "Cookies"), with defaults in the seed.
2. **Look**: the prototype has no banner, so style it with the site's tokens (dark panel, pill buttons like
   `Button`) and **get the design approved** before launch. "Accept all" and "Reject all" equally visible (GDPR).
3. **Google Consent Mode v2**: before GTM loads, `gtag('consent', 'default', { ad_storage, ad_user_data,
   ad_personalization, analytics_storage: 'denied', functionality_storage / security_storage: 'granted' })`;
   on consent and on change, `gtag('consent', 'update', …)` mapped from the categories, plus a
   `dataLayer.push({ event: 'cookie_consent_update' })`.
4. **GTM**: load the container on every page (`GTM_ID` env var, integration in `integrations/`, off locally).
   Tags without built-in consent support (Meta, LinkedIn, HubSpot, Clarity, FullStory) need consent checks in the
   container (Additional consent checks, or triggers on `cookie_consent_update`): needs access to the container
   (asked in §2.2).
5. **Preferences button** on the Cookies page calls `CookieConsent.showPreferences()`; remove the "not connected"
   note. A small "Cookie settings" link could also go in the footer (design decision; not in the prototype).
6. **CSP**: add the GTM-loaded hosts to the report-only CSP in `next.config.ts`.
7. **Docs**: editor guide (banner texts, cookie table), architecture.md, technical-documentation, `.env.example`,
   local-setup.md, CLAUDE.md; remove item 3 from `backlog.md`.

## Acceptance criteria

- First visit shows the banner; no tracking cookie and no tag request before a choice (check DevTools → Network
  and Application → Cookies).
- Accept / reject / per-category choices apply at once and are remembered for a year; the preferences button and
  the banner's own link reopen them.
- GA4 receives consented visits (Realtime) with Consent Mode signals; Meta/LinkedIn/Clarity/FullStory/HubSpot load
  only with their category.
- Works with JavaScript off (no banner, no tags) and locally with `GTM_ID` unset.
