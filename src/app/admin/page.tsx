import { requireAdmin } from '@/lib/server/auth';
import { contactConfigured } from '@/lib/server/db';
import { AdminDashboard } from '@/components/admin-dashboard';
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  let email: string | null = null;
  try { const admin = await requireAdmin(); email = admin.email || 'Administrator'; } catch {}
  return <main className="container admin-shell" id="main"><h1>Website administration</h1><p>Manage bilingual guides, verified official sources, and website enquiries.</p><AdminDashboard initialEmail={email} configured={contactConfigured()}/></main>;
}
