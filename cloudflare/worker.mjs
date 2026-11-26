import handler from '../.open-next/worker.js';
import { runScheduledSync } from './scheduled.mjs';

export default {
  ...handler,
  async scheduled(_controller, env, ctx) {
    await runScheduledSync(handler, env, ctx);
  },
};
