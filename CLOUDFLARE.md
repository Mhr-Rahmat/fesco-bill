# Cloudflare Workers deployment

This is a full-stack Next.js 16 app, not a static export or Cloudflare Pages app. The supported deployment path here is OpenNext on Workers with Node compatibility. Keep the Next.js `proxy.ts`: it sets the English/Urdu document language and text direction. Do not convert the app to `output: 'export'` or remove API routes to make deployment pass.

## GitHub to Workers Builds

Commit these source files to the repository connected to Cloudflare. In **Workers & Pages → fesco-bill → Settings → Build**, use:

| Setting | Value |
| --- | --- |
| Worker name | `fesco-bill` |
| Root directory | Directory containing this project's `package.json` and `wrangler.jsonc` |
| Production branch | Your existing production branch |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npm run deploy` |
| Build environment variable | `NODE_VERSION=24` |

The repository contains one authoritative Wrangler file. Do not pass `--name`, `--env`, or another `--config` in the dashboard commands: that can change the deployed name without updating its self binding. Vercel's `vercel.json` is retained for Vercel deployments and is not consumed by Workers.

`npm run build` remains the normal Next.js build because OpenNext invokes it internally. Setting that script to `opennextjs-cloudflare build` would cause recursion. A plain Next.js `.next` build alone is insufficient for Workers: the adapter must produce `.open-next/worker.js` and `.open-next/assets`.

### Cloudflare build tools and the npm lockfile

The project keeps its existing, consistent application `package-lock.json` so Cloudflare's automatic `npm ci` continues to work. `build:cloudflare` runs `setup:cloudflare` to install the optional, exact-version build tools (`@opennextjs/cloudflare@1.20.3`, `wrangler@4.167.0`) with `--no-save --package-lock=false --include=dev`. The bootstrap does not rewrite the application's manifest or lockfile. It requires access to the npm registry; third-party transitive tool dependencies are resolved during this step. It then type-checks the OpenNext configuration separately and builds the Worker. Ordinary local Next.js development does not require these tools.

For a completely locked toolchain instead, on a registry-connected machine run:

```sh
npm install --save-dev --save-exact @opennextjs/cloudflare@1.20.3 wrangler@4.167.0
```

Commit both updated package files, and replace the `setup:cloudflare` script with `npm ci --include=dev`. Do not add only dependency names to `package.json` without updating `package-lock.json`: that breaks `npm ci` before the build starts.

## Bindings

| Binding | Target | Purpose |
| --- | --- | --- |
| `ASSETS` | `.open-next/assets` | Built browser bundles and existing public images/fonts |
| `WORKER_SELF_REFERENCE` | `fesco-bill` | OpenNext's supported reference to the same Worker |
| `IMAGES` | Cloudflare Images | Preserve the existing Next Image optimization endpoint |

The self reference is intentional and is supported by OpenNext; it is not a dependency on a second Worker. Do not rename its target to a project display name, hostname, `production`, or a separate nonexistent Worker. No Supabase service binding is needed: the backend uses HTTPS requests to Supabase. No R2, D1, KV or Durable Object resources are required by this site's dynamic rendering and no-store database requests.

If deployment still reports a service-binding error, read the failed binding's **name and target** in the log. This source only defines `WORKER_SELF_REFERENCE → fesco-bill`. A different target indicates another commit/configuration, an environment/name override, or a dashboard binding that needs to be corrected. Do not delete an unrelated production service without establishing what uses it. Confirm the Workers Builds API token can edit this Worker in the same Cloudflare account. A local dry run bundles and validates configuration; it cannot prove remote service existence or account permissions.

Cloudflare Images availability and billing depend on the account. Enable the Images binding for the account if the platform reports that it is unavailable; do not remove it silently and break blog images.

## Variables and secrets

Under **Settings → Build → Build variables and secrets**, set:

- `NEXT_PUBLIC_SITE_URL`: the actual HTTPS site origin, without a trailing slash. Set this before building, so canonical URLs, sitemap URLs, language alternates and contact-origin validation use the correct site.
- `NEXT_PUBLIC_SITE_NAME`: retain your existing site name.
- `NEXT_PUBLIC_CONTACT_EMAIL`: optional operator address, if already used.
- `NODE_VERSION=24`.

Under **Settings → Variables & Secrets**, set the same three public settings and these private runtime secrets:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RATE_LIMIT_SECRET`: at least 32 characters
- `CRON_SECRET`: a different secret of at least 32 characters

Build variables are not automatically runtime variables. Never prefix private keys or secrets with `NEXT_PUBLIC_`, commit `.env.local`/`.dev.vars`, or put secrets in URLs. The config uses `keep_vars: true` to preserve dashboard-managed runtime variables during deployments. Apply `supabase/migrations/001_initial.sql` and retain the existing administrator setup and content seed described in README.md. Public starter content works without Supabase; contact submissions, admin and feed synchronization require it.

## Scheduled backend

The custom entry point `cloudflare/worker.mjs` preserves the generated OpenNext fetch handler and adds a scheduled handler. The Wrangler Cron Trigger uses the existing `0 */6 * * *` schedule. It calls `/api/cron/sync` through the generated handler **inside the same Worker**, with the private bearer secret, and awaits completion. This preserves existing authorization, database locking, feed imports and sync history without a second Worker or public scheduled HTTP request. Failed or unconfigured syncs report a failed event instead of silently succeeding.

Vercel's `maxDuration` setting does not configure Workers execution limits. The Cloudflare scheduled-event limits and the account's plan apply. Check the first production Cron Trigger invocation and the admin sync history after deployment. Paused sources remain paused.

## Local validation

Run on a registry-connected machine using Node 24. OpenNext recommends Linux/WSL for Windows builds.

```sh
npm ci
npm run typecheck
npm test
npm run check:cloudflare
npm run build:cloudflare
npm run validate:cloudflare
npm run preview:cloudflare
```

`validate:cloudflare` checks the production routes and runs Wrangler with `--dry-run`: it does not publish anything. `preview:cloudflare` serves the built app in the Workers runtime. Set local test configuration in `.env.local` and check both `/en` and `/ur`, a blog post, `/sitemap.xml`, `/robots.txt`, contact and admin routes. Keep the existing bill-form tests: checking a reference or customer number must still open a direct browser POST to PITC rather than sending identifiers through this Worker.

Only after a successful build and dry run, `npm run deploy` publishes the built Worker. Workers Builds runs that command automatically after its build command. No Cloudflare account, GitHub repository access, or production credentials are included in this checkout; dashboard configuration and a successful remote deploy cannot be verified from source alone.

## Verification in this checkout (2026-11-26)

- Passed: `npm run typecheck`, all 24 unit tests, and `npm run check:cloudflare`.
- Passed: `npm run build` with Next.js 16.4.6, including every existing API route and the locale proxy.
- Passed: the browser suite against `next start` on port 3307: English/Urdu routes, desktop/mobile navigation, blog search, FAQs, sitemap and protected APIs. Bill lookup tests intercepted PITC and confirmed both identifier types, exact POST behavior and that identifiers never reached this application's server. No live customer account was queried.
- Blocked: `npm run build:cloudflare` reached the toolchain installation, but this workspace denied the npm registry request with `EACCES`. No Worker artifact was produced. `npm run validate:cloudflare` correctly stopped at the missing artifact guard before invoking Wrangler. The Workers adapter build, its separate configuration type check, Workers-runtime preview, Wrangler schema/bundle validation and remote deployment remain unverified.
- The original Cloudflare failure log and account settings were not supplied. No claim is made that the exact remote failure has been reproduced or that a deployment has succeeded. Run the Workers checks above in a registry-connected environment and verify the dashboard settings before retrying deployment.

References: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [supported Next.js versions and proxy support](https://opennext.js.org/cloudflare), [custom scheduled Worker](https://opennext.js.org/cloudflare/howtos/custom-worker), [build versus runtime variables](https://opennext.js.org/cloudflare/howtos/env-vars), [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).
