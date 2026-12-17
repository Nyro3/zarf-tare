import { createClient } from '@/lib/supabase/server';
import RequestsView, { type ReqView, type RenewalView } from '@/components/admin/requests';
import { getSettings } from '@/lib/queries';

export default async function AdminRequests() {
  const sb = await createClient();
  const [{ data }, { data: ren }, settings] = await Promise.all([
    sb.from('requests').select('*, borrower:borrowers(id,name,phone,code)').order('created_at', { ascending: false }),
    sb
      .from('renewal_requests')
      .select('*, loan:loans(id,device_name,device_code,due_date,returned_at), borrower:borrowers(id,name,phone)')
      .order('created_at', { ascending: false }),
    getSettings(),
  ]);
  return (
    <main className="page">
      <RequestsView requests={(data as ReqView[]) ?? []} renewals={(ren as RenewalView[]) ?? []} renewDays={settings.renew_days} />
    </main>
  );
}
