# PLG Acachet: Proposed Hosting Architecture

_Local copy of the Google Doc "PLG Acachet: Proposed Hosting Architecture", prepared 12 November 2026._
_Source: https://docs.google.com/document/d/14CcWwoTUNQkkwt1IuCfE7VIPfJSv9roqHMVf5_4o5S4/edit_
_Copied 13 November 2026; Option B added 21 November 2026 and replaced with the DigitalOcean setup on 22 November 2026, the video section shortened and "Visitors and bandwidth" and "Test (staging) site" sections added the same day (in the Google Doc and here). If the Google Doc changes, update this copy and `docs/architecture.md` Part B._

> **Status:** this is the production architecture the project is being built for. Decisions may change later; the application keeps every external service (storage, CDN invalidation, email) behind environment variables so it can be switched without code changes.

---

## Goal

Fast loading of images and videos for visitors in the UAE and the wider region, on a stack that is easy to manage. The website is built with Next.js, with Payload CMS for content management.

**Hosting region:** AWS Middle East (UAE), `me-central-1`. This is the AWS region closest to Dubai.

## Components

| # | Component | Service | Purpose |
|---|---|---|---|
| 1 | DNS | Amazon Route 53 | Domain management and routing |
| 2 | SSL certificate | AWS Certificate Manager | Free HTTPS certificate with automatic renewal |
| 3 | Content delivery network (CDN) | Amazon CloudFront | Caches the whole site (pages, images, videos) on servers close to visitors, including locations in the UAE |
| 4 | Application server | Amazon EC2 | Runs the website (Next.js) and the content management system (Payload CMS) |
| 5 | Database | Amazon RDS for PostgreSQL | Stores CMS content, with automated daily backups |
| 6 | Media storage | Amazon S3 | Stores images, videos and documents uploaded through the CMS |
| 7 | Security (optional) | AWS WAF | Firewall against bots and common attacks |
| 8 | Monitoring | Amazon CloudWatch | Uptime, performance and error alerts |

## Option B: DigitalOcean managed setup

Option B runs the same website on DigitalOcean's managed services, with Cloudflare in front. DigitalOcean runs and maintains the servers, and the monthly cost is lower.

| # | Component | Service | Purpose |
|---|---|---|---|
| 1 | DNS | Cloudflare (free plan). The domain stays registered at GoDaddy; only its nameservers point to Cloudflare | Domain management and routing |
| 2 | SSL certificate | Cloudflare and DigitalOcean App Platform (included) | Free HTTPS certificates with automatic renewal |
| 3 | Content delivery network (CDN) | Cloudflare (free plan) and the DigitalOcean Spaces CDN (included) | Caches pages, images and videos on servers close to visitors, including locations in the UAE |
| 4 | Application server | DigitalOcean App Platform | Runs the website (Next.js) and the content management system (Payload CMS). Restarts automatically if it fails, and updates go live without downtime |
| 5 | Database | DigitalOcean Managed PostgreSQL | Stores CMS content. Daily backups, restore to any point in the last 7 days, and security updates handled by DigitalOcean |
| 6 | Media storage | DigitalOcean Spaces | Stores images, videos and documents uploaded through the CMS. 250 GB included |
| 7 | Security | Cloudflare (free plan) | Firewall and protection against bots and DDoS attacks |
| 8 | Monitoring | DigitalOcean alerts and an external uptime monitor | Uptime, performance and error alerts by email |

## Test (staging) site

A test site is a private copy of the website on its own address, for example a staging subdomain of the website's domain. PLG can review new pages, content and updates there before they go live, without affecting visitors.

- **Setup:** its own small DigitalOcean app, and a separate database on the same database server as the live site, so test content never mixes with live content.
- **Cost:** about US$5 to US$12 per month on top of Option B. The US$45 for Option B covers the live site only, so with the test site the total is about US$50 to US$57 per month.
- **Optional:** the test site can be switched off when it is not needed, and added again later.

## How Option B keeps the site reliable

- **Visitors:** pages, images and videos load from CDN servers near the visitor, so loading speed matches the setup above. DigitalOcean has no UAE data centre: the website runs in Frankfurt or Bangalore, which only adds a fraction of a second to CMS editing and form sending.
- **App failure:** the platform restarts the website automatically, usually within minutes, and moves it to new hardware if needed. No one has to step in.
- **Database failure:** DigitalOcean restores the database from its backups. A standby database (about US$15 per month more) can be added to switch over in about a minute. Content deleted by mistake can be restored to any point in the last 7 days.
- **Updates:** each release goes live without downtime and can be rolled back to the previous version in one step.
- **Storage:** the site uses less than 10 MB of media today and is expected to grow by about 0.5 GB a year. The 250 GB included lasts for many years, and more can be added at any time.
- **Cost:** about US$45 per month at current list prices, billed monthly with no contract. This covers up to about 100,000 visitors a month.

## How images and videos load fast

- **Images:** the CMS automatically creates several sizes of each uploaded image in modern formats (WebP/AVIF). Each visitor's device downloads only the size it needs, served from the CDN.
- **Videos:** the site's videos are short background clips, so they are stored as optimised MP4 files on S3 and delivered through the CDN. Phones get a lighter mobile version, and a preview image shows instantly while the video loads.
- **Pages:** pages are pre-built and cached at the CDN, so most visits never have to wait for the server.

## Video hosting

We reviewed the current site's media. It has two video files, both short:

| Video | Length | Resolution | Size | Used as |
|---|---|---|---|---|
| Homepage hero reel | 50.5 seconds | 960 × 540 | 4.7 MB | Muted background loop on Home and Our Work |
| UCI case-study clip | 2.2 seconds | 1280 × 720 | 0.6 MB | Case-study clip (background loop and with player controls) |

For now, these videos are stored with the other media in the storage service of the chosen setup (Amazon S3, or DigitalOcean Spaces in Option B) and delivered through its CDN, so no separate video service is needed. If the site later needs to handle more or longer videos, for example full case-study films with a player, we will consider a video service such as Bunny Stream.

## Visitors and bandwidth

Both setups include about 1 TB of data transfer each month at no extra cost. A typical visit uses about 8 MB, most of it the homepage video, so the current plan handles up to about 100,000 visitors a month without buying more bandwidth. If the site gets more than 100,000 visitors a month, we will need to consider buying more bandwidth, which is billed by usage.

To check the current site's monthly visitors in Google Analytics:

1. Sign in at analytics.google.com and open the property for the current website.
2. In the left menu, go to Reports, then Acquisition, then Traffic acquisition.
3. At the top right, set the date range to one month, for example last month or the busiest month of the year.
4. Read the totals at the top of the table: Users (visitors) and Sessions (visits).
5. Only if either number is above 100,000, please send us the monthly figures for the last 12 months.

## Next steps

- Check monthly visitors in Google Analytics (see Visitors and bandwidth). Only if they are above 100,000 a month, send us the figures so we can plan extra bandwidth.
