# Hosting setup on DigitalOcean (Option B)

_Last updated: 28 December 2026 · Status: settings prepared and tested locally; nothing created on DigitalOcean yet_

For developers. The settings are in [`.do/app.staging.yaml`](../.do/app.staging.yaml) (test site) and [`.do/app.yaml`](../.do/app.yaml) (live site). They hold no secrets.

| | Test site | Live site |
|---|---|---|
| Address | staging.plgacachet.com | plgacachet.com |
| Git branch | `dev`, released on every push | `main`, released by hand (**Deploy** button) |
| Size | 1 GB, US$10/month | 2 GB, US$25/month |
| Database (same server) | `plg_test` | `plg_live` |
| Spaces bucket (one US$5 subscription) | `plg-acachet-test-media` | `plg-acachet-media` |
| Search engines | blocked | allowed |
| Tracking and cookies | none: no Google Analytics, Tag Manager or other tags | after consent, once the cookie banner is built |

**Location: Frankfurt** (`fra`, `fra1`) for everything. New Spaces buckets are switched off in Bangalore (seen in the account, 28 Dec 2026).

## Order of work

Costs start when a service is created, so create them only when the step before is ready.

1. **GitHub access.** App Platform needs someone with the Owner or Maintainer role on `nidheeshvb/PLG` to connect it.
2. **Database.** PostgreSQL 17, Standard edition, Basic 1 GB / 10 GB, Frankfurt, storage autoscaling off, name `plg-acachet-db` (US$15.15/month).
   - Add users `plg_test` and `plg_live`, then databases with the same names (cluster > **Users & Databases**).
   - As `doadmin`, make each user the owner of its own database only, or migrations can't create tables:
     `ALTER DATABASE plg_test OWNER TO plg_test;` and `ALTER DATABASE plg_live OWNER TO plg_live;`
     (if refused, first `GRANT plg_test TO doadmin;` and the same for `plg_live`).
3. **Spaces.** The two buckets above, Standard storage, CDN on. Create one access key per bucket, limited to that bucket.
4. **Test app.** Create it from `.do/app.staging.yaml`. Enter the secrets in DigitalOcean: `PAYLOAD_SECRET`, `PREVIEW_SECRET` (new random values, different for each app), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `GRAPH_CLIENT_SECRET` (created in PLG's Microsoft Entra, see [backlog-form-emails.md](backlog-form-emails.md)). Check the monthly price shown before confirming.
5. **DNS.** Add the `staging` CNAME that DigitalOcean shows, in PLG's GoDaddy DNS.
6. **Trusted sources.** On the database, allow only the apps (plus our own address while loading content).
7. **First content, once.** Merge the December design update into `dev` first. Then, from a developer machine, run `npm run seed` with the test site's database and Spaces settings, and for the accounts:
   - `SEED_ADMIN_NAME=PLG`, `SEED_ADMIN_EMAIL=powerleaguegaming@gmail.com`, `SEED_ADMIN_PASSWORD` = a new strong password (never in chat, docs or git);
   - `SEED_EDITOR_EMAIL` and `SEED_EDITOR_PASSWORD` set to empty, so no test account is created.

   **Never run the seed again after PLG starts editing: it puts the original page content back over their changes.** Releases don't touch content.
8. **Check** `/next/health`, every page, `/admin`, an image upload, a publish, one form of each kind (email arrives at info@, Reply goes to the visitor), a CMS password reset, and memory and database connections under **Insights**.
9. **Launch.** PLG writes the final content on the test site, so the live site starts from a copy of it, not from the seed:
   1. Agree a time when PLG stops editing.
   2. Merge `dev` into `main`.
   3. Copy the database `plg_test` to `plg_live` (`pg_dump --no-owner --no-privileges`, restored as `plg_live`) and every file from the test bucket to the live bucket (same `media/` folder).
   4. Delete the test entries in **Form messages** on the live copy.
   5. Create the live app from `.do/app.yaml`; check pages, images and sign-in. From here PLG edits only the live site.
   6. Switch DNS through Cloudflare. Turn off Cloudflare's own Email Address Obfuscation for the domain.

## Why the settings are what they are

| Setting | Reason |
|---|---|
| `BUILD_WITHOUT_DB=on` | DigitalOcean's build machines can't reach a database that has trusted sources on. Pages are made on their first visit after a release instead |
| `CDN_PAGE_CACHE=off`, `disable_edge_cache` | Next.js tells CDNs to keep pages for up to a year. DigitalOcean's CDN is only cleared by a new release, so a publish might not show. The app's own page cache stays on |
| `DATABASE_CA_CERT` | DigitalOcean signs database certificates with its own authority; without it Node refuses the connection |
| `DATABASE_POOL_MAX` 5 and 4 | The 1 GB plan allows 22 connections; both sites releasing at once need 18 |
| `S3_ACL=public-read` | Files in Spaces are private by default, and its CDN then refuses them |
| `disable_email_obfuscation` | Rewriting addresses in the pages would break the Contact page |
| `start:hosted` | Applies migrations, then starts. If a migration fails, the previous version stays live |
| `engines.node` `^22.23.5` | The earlier wider range let the host pick Node 26, which we haven't tested |
| `instance_count: 1` | Each copy has its own page cache; a publish refreshes only the copy it ran on |

## Tested locally (28 December 2026)

- Production build with no database.
- `start:hosted` on an empty PostgreSQL 17 with a private certificate authority: refused without `DATABASE_CA_CERT`; with it, all 7 migrations applied and the health check passed. The database user owned only its own database.
- All 11 pages with 4 connections: all correct, cached from the second visit, and not cacheable by a CDN. Next's own files keep their one-year cache.
- A publish showed on the page at once; 6 saves at the same time finished without errors.

**Not tested until the services exist:** real emails sent by the app itself, the copy from test to live, Spaces uploads and its CDN, the settings files on DigitalOcean itself, memory use there, and whether 1 GB is enough for the test site.
