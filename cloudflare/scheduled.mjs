// Call the existing authenticated Next.js endpoint inside this Worker.
// No public HTTP request or second Worker is needed for a Cron Trigger.
export async function runScheduledSync(handler, env, ctx) {
  const secret = env.CRON_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('Configure CRON_SECRET (at least 32 characters) for scheduled updates.');
  }
  const request = new Request('https://fesco-bill.internal/api/cron/sync', {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const response = await handler.fetch(request, env, ctx);
  // Consume the response so the complete sync finishes before the event ends.
  await response.arrayBuffer();
  if (!response.ok) {
    throw new Error(`Scheduled feed sync returned HTTP ${response.status}. Check backend configuration and sync history.`);
  }
}
