import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProject, validateWorkerConfig } from '../scripts/validate-cloudflare.mjs';
import { runScheduledSync } from '../cloudflare/scheduled.mjs';

const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));

test('the committed Workers source configuration is consistent', () => {
  validateProject({ sourceOnly: true });
});

test('rejects missing, mismatched, external and environment-specific service targets', () => {
  for (const services of [undefined, [],
    [{ binding: 'WORKER_SELF_REFERENCE', service: 'old-worker' }],
    [...config.services, { binding: 'BACKEND', service: 'missing-worker' }],
    [{ binding: 'WORKER_SELF_REFERENCE', service: 'fesco-bill', environment: 'production' }],
  ]) assert.throws(() => validateWorkerConfig({ ...config, services }));
  assert.throws(() => validateWorkerConfig({ ...config, name: 'different-worker' }));
  assert.throws(() => validateWorkerConfig({ ...config, env: { preview: {} } }));
});

test('cron invokes the existing authenticated backend inside the Worker and waits for completion', async () => {
  const env = { CRON_SECRET: 'test-only-cron-secret-at-least-32-characters' };
  const ctx = {};
  let calls = 0;
  let consumed = false;
  await runScheduledSync({ async fetch(request: Request, receivedEnv: typeof env, receivedCtx: unknown) {
    calls++;
    assert.equal(new URL(request.url).pathname, '/api/cron/sync');
    assert.equal(request.method, 'GET');
    assert.equal(request.headers.get('authorization'), `Bearer ${env.CRON_SECRET}`);
    assert.equal(receivedEnv, env);
    assert.equal(receivedCtx, ctx);
    return { ok: true, async arrayBuffer() { consumed = true; } };
  } }, env, ctx);
  assert.equal(calls, 1);
  assert.equal(consumed, true);
});

test('cron fails visibly on missing secrets or a failed backend response', async () => {
  let calls = 0;
  const handler = { async fetch() { calls++; return new Response('unavailable', { status: 503 }); } };
  for (const env of [{}, { CRON_SECRET: 'too-short' }]) {
    await assert.rejects(runScheduledSync(handler, env, {}), /Configure CRON_SECRET/);
  }
  assert.equal(calls, 0);
  await assert.rejects(runScheduledSync(handler, { CRON_SECRET: 'test-only-cron-secret-at-least-32-characters' }, {}), /HTTP 503/);
  assert.equal(calls, 1);
});
