import { createClient } from '@/lib/supabase/server';
import BorrowersView, { type BorrowerHistory } from '@/components/admin/borrowers';
import type { Borrower } from '@/lib/types';

export default async function AdminBorrowers() {
  const sb = await createClient();
  const [{ data: bors }, { data: loans }] = await Promise.all([
    sb.from('borrowers').select('*').order('created_at', { ascending: false }),
    sb
      .from('loans')
      .select('borrower_id,device_name,start_date,returned_at,deposit,returned_late,created_at')
      .order('created_at', { ascending: false }),
  ]);
  const history: BorrowerHistory = {};
  for (const l of (loans as any[]) ?? []) {
    (history[l.borrower_id] = history[l.borrower_id] || []).push({
      device: l.device_name,
      start: l.start_date,
      returned: l.returned_at,
      deposit: +l.deposit,
      late: l.returned_late,
    });
  }
  return (
    <main className="page">
      <BorrowersView borrowers={(bors as Borrower[]) ?? []} history={history} />
    </main>
  );
}
