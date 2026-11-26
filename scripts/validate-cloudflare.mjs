import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const readJson = path => JSON.parse(readFileSync(resolve(root, path), 'utf8'));

export function validateWorkerConfig(config) {
  assert.equal(config.name, 'fesco-bill', 'Worker name must be fesco-bill.');
  assert.equal(config.main, 'cloudflare/worker.mjs', 'Use the wrapper that preserves the scheduled backend.');
  assert.ok(config.compatibility_flags?.includes('nodejs_compat'), 'Node compatibility is required for Next.js and node:crypto.');
  assert.match(config.compatibility_date || '', /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(config.compatibility_date >= '2024-09-23', 'Use a Node-compatible Workers date.');
  assert.equal(config.assets?.binding, 'ASSETS');
  assert.equal(config.assets?.directory, '.open-next/assets');
  assert.equal(config.images?.binding, 'IMAGES', 'Keep existing Next Image optimization.');
  assert.equal(config.keep_vars, true, 'Preserve runtime settings configured in the Cloudflare dashboard.');
  assert.deepEqual(config.services, [
    { binding: 'WORKER_SELF_REFERENCE', service: config.name },
  ], 'This single-Worker app needs exactly one self binding to fesco-bill, with no foreign service or environment override.');
  assert.equal(config.env, undefined, 'Named Worker environments need their own explicitly reviewed bindings.');
  assert.deepEqual(config.triggers?.crons, ['0 */6 * * *'], 'Preserve the six-hour feed sync.');
  for (const kind of ['r2_buckets', 'd1_databases', 'kv_namespaces', 'queues', 'durable_objects']) {
    assert.equal(config[kind], undefined, `Unexpected ${kind}: the app uses Supabase and does not provision this resource.`);
  }
}

export function validateProject({ sourceOnly = false } = {}) {
  const configs = readdirSync(root).filter(name => /^wrangler\.(jsonc?|toml)$/.test(name));
  assert.deepEqual(configs, ['wrangler.jsonc'], 'Keep one authoritative Wrangler configuration.');
  const config = readJson('wrangler.jsonc');
  validateWorkerConfig(config);
  assert.ok(existsSync(resolve(root, config.main)), 'Missing scheduled Worker entry point.');
  const pkg = readJson('package.json');
  assert.equal(pkg.scripts.build, 'next build --webpack', 'OpenNext invokes build; do not create a recursive build script.');
  assert.ok(pkg.scripts['build:cloudflare'].includes('opennextjs-cloudflare build'), 'Build the Workers adapter, not just .next.');
  assert.ok(pkg.scripts.deploy.includes('opennextjs-cloudflare deploy'), 'Deploy through the adapter.');
  // The optional toolchain bootstrap must not make npm ci reject the app lockfile.
  const locked = readJson('package-lock.json').packages[''];
  assert.deepEqual(pkg.dependencies, locked.dependencies, 'Application dependencies and lockfile differ.');
  assert.deepEqual(pkg.devDependencies, locked.devDependencies, 'Development dependencies and lockfile differ.');

  if (!sourceOnly) {
    for (const path of ['.open-next/worker.js', config.assets.directory]) {
      assert.ok(existsSync(resolve(root, path)), `Missing ${path}. Run npm run build:cloudflare before deployment.`);
    }
    const routes = readJson('.next/server/app-paths-manifest.json');
    for (const path of [
      '/[locale]/page', '/[locale]/[page]/page', '/[locale]/blog/[slug]/page',
      '/admin/page', '/api/contact/route', '/api/admin/session/route',
      '/api/admin/content/route', '/api/cron/sync/route', '/sitemap.xml/route', '/robots.txt/route',
    ]) assert.ok(routes[path], `Required production route is missing: ${path}`);
  }
  console.log(sourceOnly
    ? 'Cloudflare source checks passed: fesco-bill, self binding, assets, images, cron and app lockfile.'
    : 'Cloudflare source and production artifact checks passed.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    validateProject({ sourceOnly: process.argv.includes('--source-only') });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
