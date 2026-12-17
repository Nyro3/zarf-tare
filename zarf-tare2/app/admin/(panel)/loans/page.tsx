import { createClient } from '@/lib/supabase/server';
import { loadLoans } from '@/lib/admin-data';
import { getSettings } from '@/lib/queries';
import { LoansView } from '@/components/admin/loans';

type SP = { new?: string; borrower?: string; type?: string; days?: string; req?: string };

export default async function AdminLoans({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sb = await createClient();
  const [loans, settings, { data: bors }, { data: devs }] = await Promise.all([
    loadLoans(sb),
    getSettings(),
    sb.from('borrowers').select('id,code,name').order('created_at', { ascending: false }),
    sb.from('devices').select('id,name,code,deposit,condition'),
  ]);
  const activeIds = new Set(loans.filter((l) => !l.returned_at && l.device_id).map((l) => l.device_id as string));
  const free = ((devs as any[]) ?? [])
    .filter((d) => ['new', 'used'].includes(d.condition) && !activeIds.has(d.id))
    .map((d) => ({ id: d.id, name: d.name, code: d.code, deposit: +d.deposit }));

  return (
    <main className="page">
      <LoansView
        loans={loans}
        renewDays={settings.renew_days}
        loanDays={settings.loan_days}
        borrowers={(bors as any[]) ?? []}
        freeDevices={free}
        openNew={sp.new === '1'}
        prefill={{
          borrower: sp.borrower,
          type: sp.type,
          days: sp.days ? Number(sp.days) : undefined,
          req: sp.req,
        }}
      />
    </main>
  );
}
