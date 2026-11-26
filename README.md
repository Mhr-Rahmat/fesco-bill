# FESCO Bill Guide

A responsive English/Urdu website built with Next.js, TypeScript, Tailwind CSS, and Supabase. Public pages work without database credentials. Contact submissions, admin authentication, editorial changes, and automated official updates require the Supabase setup below.

## Run locally

Use Node.js 22.18+ (Node 24 recommended).

```powershell
npm.cmd install
Copy-Item -LiteralPath .env.example -Destination .env.local
npm.cmd run dev
```

Open the **Local** address printed by Next.js; it may select another port if 3000 is occupied. Set `NEXT_PUBLIC_SITE_URL` to that exact origin when configuring `.env.local`, for example `http://localhost:3001`. Restart the server after changing environment variables.

On macOS/Linux use `npm` in place of `npm.cmd` and copy `.env.example` using your usual file manager or `cp`. No global package installation is required.

## Connect Supabase

1. Create a Supabase project. Open its SQL Editor and execute `supabase/migrations/001_initial.sql` once.
2. Add the project URL, **legacy JWT anon key**, and **legacy JWT service_role key** to `.env.local` using the names in `.env.example`. These keys are used only by server code. Never prefix the service-role key with `NEXT_PUBLIC_`.
3. Generate two independent random secrets of at least 32 characters, one for `RATE_LIMIT_SECRET` and one for `CRON_SECRET`. For example, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` separately for each and save the output directly into your private environment settings.
4. In Supabase Authentication, create a confirmed administrator user with an email and password. Add its actual UUID using the SQL Editor:

```sql
insert into public.admins(user_id) values ('YOUR-AUTH-USER-UUID');
```

5. Publish the starter guides:

```powershell
npm.cmd run seed
```

6. Restart Next.js, open `/admin`, and sign in with that Supabase user's credentials. Public registration is not part of the website; disable sign-ups in Supabase if not otherwise needed. An authenticated user without an entry in `admins` cannot access administration.

Seeding is safe to repeat: existing slugs, content, and publication dates are preserved. Configured databases are the source of published articles; seed before connecting a blank database to production. Without a database, the six complete bilingual guides are served from source files with no invented publication dates. When the database is temporarily unavailable, static guides remain available; the site reports the update-service problem.

## What the website includes

- English and Urdu homepages, illustrated guide, download/print instructions, About, Contact, Help, FAQs, Privacy, Terms, and Disclaimer.
- A direct bill-check form for 14-digit reference numbers and 10-digit customer IDs, with automatic detection or explicit search modes, pasted separators and Urdu/Arabic digits, and preserved leading zeros.
- A labelled SVG bill diagram containing no actual customer information.
- Six complete bilingual starter articles, full-text search, counted type filters, date/title sorting, shareable filter URLs, and paginated guide/update listings.
- Home and all main pages in responsive navigation, a custom document logo, article contents links, estimated reading time, copy-link and print controls.
- Searchable FAQs with expand/collapse controls, device-specific download instructions, and contextual next-step links across public pages.
- A server-validated contact form with honeypot, minimum completion time, bounded request size, origin validation, and database-backed rate limiting.
- A private admin inbox, message handling/deletion, bilingual article editor, publication controls, approved-feed management, and sync history.
- Metadata, language alternates, dynamic sitemap, robots rules, accessible FAQs, focus states, and reduced-motion support.

The operator contact email is optional. Set `NEXT_PUBLIC_CONTACT_EMAIL` to an address you actually control to display it. The contact form saves to the admin inbox; it does not send email. Reply through your own email client. No automatic email or messaging service is included.

## Bill-check behavior

The main form uses the browser POST from the user-supplied `fesco-bill-checker-updated (1).html`. It submits directly to `https://bill.pitc.com.pk/fescobill/general` in a new tab, with `refno` for a 14-digit reference number or `appno` for a 10-digit customer ID in the query string. The POST body is empty, matching that HTML. Automatic mode identifies the number by length; the two explicit modes validate their selected format. Leading zeros are preserved. Invalid letters, suffixes and overlong values are rejected rather than silently truncated.

Once the bill appears on PITC, use that tab's Print button or browser print command to print or save a PDF. The website cannot access or print a cross-origin PITC document itself. If a bill does not appear, the form offers the official portal and a copy-number fallback so the user can complete the current official form or verification manually. Lookup values are sent directly to PITC, appear in its URL and may be retained in browser history. They are never sent to this website's server, database, analytics, or logs. There is no bill proxy, account-data scraping, CAPTCHA bypass, payment collection, automatic third-party fallback, or fabricated bill result.

The live PITC service could not be reached from this development environment. Local browser tests intercept the outbound POST and verify the URL, method, both identifier types, validation and new-tab behavior without querying a real account. Actual bill retrieval and the portal's print controls still need a live check from your connection. The representative diagram is educational and is clearly labelled; it is not valid for payment.

## Automatic official updates

The implementation imports **RSS/Atom feeds**, not AI-generated news. No usable official feed could be verified from this environment; none is fabricated or pre-enabled.

In `/admin` → **Official sources**, add an actual feed URL on an approved official host. It must pass an online fetch and RSS/Atom parse before being enabled. Allowed hosts are exact FESCO, PITC, and NEPRA hosts listed in `src/lib/feeds.ts`; redirects and article links must also remain on that list. Homepages and arbitrary third-party URLs are rejected. If a provider offers no usable official feed, leave it unconnected; announcements can still be written and source-linked manually through the editor. An HTML-page importer is not included.

The importer checks up to 10 sources and the first 30 items per feed. It preserves original dates, deduplicates by canonical source URL, and imports at most 25 source words as an explicitly attributed excerpt. It does not pretend these excerpts are independently written articles. Urdu source text is retained when present; English-only official items are labelled as unavailable in Urdu instead of receiving an invented translation. Editors can add an Urdu version.

Missing descriptions, invalid dates, or future dates hold new items as drafts for review. Missing source dates stay missing. Changed feed items update the existing record; an editor's saved changes make an item manually managed so future syncs cannot overwrite it. Paused or failed feeds leave published items intact. Removing a source does not delete its articles. To remove a published item from the public site, edit it to Draft.

Run a check from `/admin` → **Sync status**. The dashboard reports the outcome and each source's last successful check. A private database lock prevents concurrent checks and expires after 15 minutes if a process is interrupted. The latest 100 sync runs are retained.

## Deploy to Cloudflare Workers

Use the complete [Cloudflare deployment guide](CLOUDFLARE.md). The Worker is named `fesco-bill`; in Cloudflare Workers Builds set **Build command** to `npm run build:cloudflare`, **Deploy command** to `npm run deploy`, and **NODE_VERSION** to `24`. Add the public SEO settings at build time and the Supabase/private secrets at runtime as documented. The OpenNext adapter preserves the dynamic website, multilingual proxy, backend APIs, image optimization and six-hour scheduled feed sync.

## Deploy to Vercel and connect your domain

1. Upload the project to your own Git repository and import it into Vercel as a **Next.js** project. Use the project root, `npm run build`, and Node 24.
2. Add the `.env.example` variables to Vercel's Production environment. Set `NEXT_PUBLIC_SITE_URL` to your real HTTPS domain with no trailing slash. Use distinct Supabase projects or credentials for previews if you want to keep preview data separate.
3. Keep `CRON_SECRET`, `RATE_LIMIT_SECRET`, and both Supabase keys private in environment settings. Never commit `.env.local`.
4. Deploy, open the supplied Vercel URL, and confirm `/en`, `/ur`, `/admin`, and `/sitemap.xml` work. If the contact form is unavailable, check all database settings and `RATE_LIMIT_SECRET`.
5. In Vercel → Project → Settings → Domains, add the domain you purchased. At your registrar, enter the DNS records Vercel displays. DNS values are assigned by Vercel; do not invent or reuse unrelated records. Set your preferred domain as primary and redirect the alternative hostname to it.
6. Confirm HTTPS, canonical URLs, language links, actual operator contact details, and an end-to-end contact submission after DNS resolves. The operator should review the published policies against their actual identity and hosting arrangements.

`vercel.json` schedules `/api/cron/sync` at `0 */6 * * *`: 00:00, 06:00, 12:00 and 18:00 UTC, or 05:00, 11:00, 17:00 and 23:00 Pakistan time. Vercel supplies `Authorization: Bearer CRON_SECRET` automatically.

**The six-hour cron requires Vercel Pro or a suitable external scheduler.** Hobby cron jobs are limited to once per day and reject this expression during deployment. See [Vercel's current limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing). To use a different scheduler, remove the `crons` entry from `vercel.json` and configure that scheduler to call the same endpoint every six hours with the private Authorization header. Do not put the secret in a URL. See [Vercel cron authentication](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs).

Scheduled execution is configured code, not proof of a running job. Verify the first successful production invocation in Vercel and the admin sync history. No Vercel account, Supabase project, domain name, or production credentials were supplied during implementation, so these external connections have not been made.

## Verification

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

For Chrome browser tests, start the website, then run:

```powershell
$env:TEST_BASE_URL='http://localhost:3001'
npm.cmd run test:e2e
```

The browser script uses installed Chrome or Edge on Windows, or Playwright's Chromium if present. On another machine, set `CHROME_PATH` to an installed Chromium browser or install the browser with `npx playwright install chromium` when network access permits. Screenshots are saved to `.local-cache/screenshots/`.

The API integration suite starts an isolated Next.js server and a local simulated Supabase service; it uses no real account, private data, or production database:

```powershell
npm.cmd run test:integration
```

Tests cover identifier handling, feed validation, source URL restrictions, original dates, bilingual publication rules, route rendering, mobile overflow, navigation, lookup privacy, article search, FAQs, protected endpoints, contact persistence, authorization, and sync locking. Local mocks verify application behavior; they do not certify Supabase RLS or real official feed availability. Apply the migration and check those in your actual project before production.

Admin sessions use a Supabase-issued access token in an HTTP-only, SameSite Strict cookie. The token is validated with Supabase on each protected request and checked against the private administrator table. Production cookies are Secure. Sessions last up to one hour; there is no custom token signing or refresh-token storage. Rate limiting trusts Vercel's overwritten client-address header on Vercel; other deployments deliberately share a bucket until you configure a trusted reverse proxy.
