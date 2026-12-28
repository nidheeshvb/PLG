# Hosting setup on DigitalOcean (Option B)

_Last updated: 28 December 2026 · Status: settings prepared and tested locally; nothing created on DigitalOcean yet_

For developers. **There is no test site** (user, 28 Dec 2026): the current version is deployed straight to the live site. The settings are in [`.do/app.yaml`](../.do/app.yaml). They hold no secrets.

| | Live site |
|---|---|
| Address | plgacachet.com |
| Git branch | `main`, released by hand (**Deploy** button) |
| Size | 2 GB, US$25/month |
| Database | `plg_live` |
| Spaces bucket (one US$5 subscription) | `plg-acachet-media` |
| Search engines | blocked for now (`SITE_INDEXING=off`), until the final content is in |
| Tracking and cookies | none until the cookie banner is built; then only after consent |

**Location: Frankfurt** (`fra`, `fra1`) for everything. New Spaces buckets are switched off in Bangalore (seen in the account, 28 Dec 2026).

## Order of work

Costs start when a service is created, so create them only when the step before is ready.

1. **GitHub access.** App Platform needs someone with the Owner or Maintainer role on `nidheeshvb/PLG` to connect it.
2. **Database.** PostgreSQL 17, Standard edition, Basic 1 GB / 10 GB, Frankfurt, storage autoscaling off, name `plg-acachet-db` (US$15.15/month).
   - Add the user `plg_live`, then a database with the same name (cluster > **Users & Databases**).
   - As `doadmin`, make the user the owner of the database, or migrations can't create tables:
     `ALTER DATABASE plg_live OWNER TO plg_live;` (if refused, first `GRANT plg_live TO doadmin;`).
3. **Spaces.** The bucket above, Standard storage, CDN on. Create one access key, limited to that bucket.
4. **Code.** Merge `dev` into `main` (only when the user says so) and push: the live app builds from `main`.
5. **Live app.** Create it from `.do/app.yaml`. Enter the secrets in DigitalOcean: `PAYLOAD_SECRET`, `PREVIEW_SECRET` (new random values), `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `GRAPH_CLIENT_SECRET` (created in PLG's Microsoft Entra, see [backlog-form-emails.md](backlog-form-emails.md)). Check the monthly price shown before confirming. The first start creates the database tables.
6. **Trusted sources.** On the database, allow only the app (plus our own address while loading content).
7. **First content, once.** From a developer machine, run `npm run seed` with the live site's database and Spaces settings, and for the accounts:
   - `SEED_ADMIN_NAME=PLG`, `SEED_ADMIN_EMAIL=powerleaguegaming@gmail.com`, `SEED_ADMIN_PASSWORD` = a new strong password (never in chat, docs or git);
   - `SEED_EDITOR_EMAIL` and `SEED_EDITOR_PASSWORD` set to empty, so no test account is created.

   Afterwards release once more (**Deploy**), so pages cached while the database was empty are made again.

   **Never run the seed again after PLG starts editing: it puts the original page content back over their changes.** Releases don't touch content.
8. **Check on the free `.ondigitalocean.app` address, before the domain points at it:** `/next/health`, every page, images and videos, and memory and database connections under **Insights**. Links, sign-in to `/admin` and the forms expect plgacachet.com, so check those in step 10.
9. **DNS.** Point plgacachet.com at the app through Cloudflare. Turn off Cloudflare's own Email Address Obfuscation for the domain. **From here the site is public.**
10. **Check on plgacachet.com, right away:** `/admin` sign-in, an image upload, a publish, one form of each kind (email arrives at info@, Reply goes to the visitor), a CMS password reset. Then delete the test entries in **Form messages**.
11. **PLG enters the final content directly on the live site** (see the next section), then:
    1. Allow search engines: set `SITE_INDEXING` to `""` in `.do/app.yaml` **and** in the app on DigitalOcean, then release. It is fixed into the build, so a restart is not enough. Check that `/robots.txt` no longer says `Disallow: /` and that `/sitemap.xml` lists the pages.
    2. Forward powerleaguegaming.com ([backlog-old-domain-redirect.md](backlog-old-domain-redirect.md)). Not before step 1: the old addresses would lead Google to pages it may not list.

## Placeholders the public will see

The current version still has placeholder content. Without a test site, it is public from step 9 until PLG replaces it in the CMS:

- the three legal pages (outline and placeholder text, with a notice saying so), while the forms already collect personal data and CVs;
- the G42 pictures ([backlog-g42-visuals.md](backlog-g42-visuals.md));
- "[to confirm]" facts in the case studies, shown in orange;
- team social links that open the social networks' home pages, and job openings without descriptions;
- the "Manage Cookie Preferences" button, which shows a "not connected yet" note.

Search engines are kept out meanwhile: the site is hosted with `SITE_INDEXING=off` (user, 28 Dec 2026). The pages stay open to anyone with the address.

## Trying changes without a test site

Run them on a developer machine with a production build (`npm run build`, `npm run start`, see [local-setup.md](local-setup.md)) before merging to `main`. A failed migration or start leaves the previous version live, but a mistake that starts normally is public at once: roll back in DigitalOcean (**Activity** > earlier deployment > **Rollback**). A rollback doesn't undo database migrations.

## Why the settings are what they are

| Setting | Reason |
|---|---|
| `BUILD_WITHOUT_DB=on` | DigitalOcean's build machines can't reach a database that has trusted sources on. Pages are made on their first visit after a release instead |
| `CDN_PAGE_CACHE=off`, `disable_edge_cache` | Next.js tells CDNs to keep pages for up to a year. DigitalOcean's CDN is only cleared by a new release, so a publish might not show. The app's own page cache stays on |
| `DATABASE_CA_CERT` | DigitalOcean signs database certificates with its own authority; without it Node refuses the connection |
| `DATABASE_POOL_MAX` 5 | The 1 GB plan allows 22 connections; a release runs the old and new copy together, so up to 10 |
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

**Not tested until the services exist:** real emails sent by the app itself, Spaces uploads and its CDN, the settings file on DigitalOcean itself, and memory use there. These are first tried on the live app, so leave time between steps 5 and 9.
