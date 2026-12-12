import { createClient } from '@/lib/supabase/server';
import SearchView from '@/components/admin/search';
import { deviceState } from '@/lib/utils';

export default async function AdminSearch() {
  const sb = await createClient();
  const [{ data: devs }, { data: bors }, { data: loans }] = await Promise.all([
    sb.from('devices').select('id,name,code,condition'),
    sb.from('borrowers').select('id,name,phone,code,national_id,email'),
    sb
      .from('loans')
      .select('id,no,device_id,device_name,device_code,start_date,returned_at,deposit,borrower:borrowers(name)')
      .order('created_at', { ascending: false }),
  ]);
  const L = (loans as any[]) ?? [];
  const active = new Set(L.filter((l) => !l.returned_at && l.device_id).map((l) => l.device_id as string));
  return (
    <main className="page">
      <SearchView
        devices={((devs as any[]) ?? []).map((d) => ({ ...d, state: deviceState(d, active) }))}
        borrowers={(bors as any[]) ?? []}
        loans={L.map((l) => ({
          id: l.id, no: l.no, device_name: l.device_name, device_code: l.device_code,
          borrower_name: l.borrower?.name || '', start_date: l.start_date, returned_at: l.returned_at, deposit: +l.deposit,
        }))}
      />
    </main>
  );
}
