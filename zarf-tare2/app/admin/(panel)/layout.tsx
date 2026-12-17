import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import AdminRealtime from '@/components/AdminRealtime';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const v = await requireAdmin();
  const sb = await createClient();
  const [{ count: c1 }, { count: c2 }] = await Promise.all([
    sb.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    sb.from('renewal_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ]);
  const nr = (c1 || 0) + (c2 || 0);

  const tabs = [
    { href: '/admin', icon: '🏠', label: 'الرئيسية' },
    { href: '/admin/devices', icon: '🦽', label: 'الأجهزة' },
    { href: '/admin/loans', icon: '🔄', label: 'الاستعارات' },
    { href: '/admin/borrowers', icon: '👥', label: 'المستعيرون' },
    { href: '/admin/requests', icon: '📥', label: 'الطلبات', badge: nr },
    { href: '/admin/search', icon: '🔎', label: 'بحث' },
    { href: '/admin/settings', icon: '⚙️', label: 'الإعدادات' },
  ];

  return (
    <div className="shell has-nav">
      <TopBar name={v.username} subtitle="لوحة المشرفين" install />
      <AdminRealtime newCount={nr} />
      {children}
      <BottomNav tabs={tabs} />
    </div>
  );
}
