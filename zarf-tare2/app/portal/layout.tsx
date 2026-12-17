import { requireBorrower } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getAvailability, getSettings } from '@/lib/queries';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import Chatbot from '@/components/Chatbot';
import { DeliverAlert, type DeliverAlertItem } from '@/components/portal';
import { loanStates } from '@/lib/renewals';
import type { RenewalRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

const TABS = [
  { href: '/portal', icon: '🏠', label: 'الرئيسية' },
  { href: '/portal/devices', icon: '🦽', label: 'الأجهزة' },
  { href: '/portal/request', icon: '📝', label: 'طلب استعارة' },
  { href: '/portal/my', icon: '📋', label: 'طلباتي' },
  { href: '/portal/profile', icon: '👤', label: 'بروفايلي' },
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const v = await requireBorrower();
  const sb = await createClient();
  const [settings, avail, { data: reqs }, { data: loans }, { data: rens }] = await Promise.all([
    getSettings(),
    getAvailability(),
    sb
      .from('requests')
      .select('device_type,status,reply')
      .eq('borrower_id', v.borrower.id)
      .order('created_at', { ascending: false })
      .limit(3),
    sb.from('loans').select('id,device_name,due_date').eq('borrower_id', v.borrower.id).is('returned_at', null),
    sb.from('renewal_requests').select('*').eq('borrower_id', v.borrower.id),
  ]);
  const alerts: DeliverAlertItem[] = loanStates((loans as any[]) ?? [], (rens as RenewalRow[]) ?? [])
    .filter((x) => x.kind === 'rejected' || x.kind === 'overdue' || x.kind === 'soon')
    .map((x) => ({
      key: x.loan.id + ':' + x.kind + ':' + x.loan.due_date,
      device: x.loan.device_name,
      kind: x.kind as 'rejected' | 'overdue' | 'soon',
      due: x.loan.due_date,
      loanId: x.loan.id,
    }));

  return (
    <div className="shell has-nav">
      <TopBar name={v.borrower.name} subtitle="خدمة طبية — مؤسسة أصدقاء الملائكة" />
      {children}
      <DeliverAlert items={alerts} whatsapp={settings.whatsapp} />
      <Chatbot
        name={v.borrower.name}
        whatsapp={settings.whatsapp}
        loanDays={settings.loan_days}
        renewDays={settings.renew_days}
        terms={settings.terms}
        avail={avail.map((a) => ({ name: a.name, deposit: a.deposit, available: a.available }))}
        requests={(reqs as any[]) ?? []}
      />
      <BottomNav tabs={TABS} />
    </div>
  );
}
