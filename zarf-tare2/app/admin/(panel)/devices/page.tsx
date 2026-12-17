import { createClient } from '@/lib/supabase/server';
import { getCategories } from '@/lib/queries';
import DevicesView, { type DeviceView, type History } from '@/components/admin/devices';
import { deviceState } from '@/lib/utils';
import type { Device } from '@/lib/types';

export default async function AdminDevices({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const sb = await createClient();
  const [cats, { data: devData }, { data: loanData }] = await Promise.all([
    getCategories(),
    sb.from('devices').select('*').order('code'),
    sb
      .from('loans')
      .select('device_id,start_date,returned_at,created_at,borrower:borrowers(name)')
      .not('device_id', 'is', null)
      .order('created_at', { ascending: false }),
  ]);

  const loans = (loanData as any[]) ?? [];
  const activeIds = new Set(loans.filter((l) => !l.returned_at).map((l) => l.device_id as string));
  const devices: DeviceView[] = ((devData as Device[]) ?? []).map((d) => ({
    ...d,
    deposit: +d.deposit,
    state: deviceState(d, activeIds),
  }));

  const history: History = {};
  for (const l of loans) {
    const h = (history[l.device_id] = history[l.device_id] || []);
    if (h.length < 4) h.push({ who: l.borrower?.name || '-', start: l.start_date, end: l.returned_at });
  }

  return (
    <main className="page">
      <DevicesView devices={devices} cats={cats} history={history} initialCat={cat} />
    </main>
  );
}
