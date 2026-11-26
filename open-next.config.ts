import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// The site uses dynamic SSR and no-store Supabase requests, not ISR.
// Do not add R2, D1, queues or other Worker dependencies without using them.
export default defineCloudflareConfig({});
