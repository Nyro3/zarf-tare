import { createClient } from '@/lib/supabase/server';
import RequestsView, { type ReqView } from '@/components/admin/requests';

export default async function AdminRequests() {
  const sb = await createClient();
  const { data } = await sb
    .from('requests')
    .select('*, borrower:borrowers(id,name,phone,code)')
    .order('created_at', { ascending: false });
  return (
    <main className="page">
      <RequestsView requests={(data as ReqView[]) ?? []} />
    </main>
  );
}
