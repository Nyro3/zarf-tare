import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/queries';
import SettingsView from '@/components/admin/settings';

export default async function AdminSettings() {
  const v = await requireAdmin();
  const sb = await createClient();
  const [settings, { data: admins }] = await Promise.all([
    getSettings(),
    sb.from('admins').select('id,username,is_main').order('created_at'),
  ]);
  return (
    <main className="page">
      <SettingsView settings={settings} admins={(admins as any[]) ?? []} myId={v.userId} />
    </main>
  );
}
