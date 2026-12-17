import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { loadLoans } from '@/lib/admin-data';
import { getCategories, getSettings } from '@/lib/queries';
import { Hero } from '@/components/shared';
import { AlertCard } from '@/components/admin/loans';
import { deviceState, diffDays, money, today } from '@/lib/utils';
import type { Device } from '@/lib/types';

function K({ t, n, c }: { t: string; n: string | number; c: string }) {
  return (
    <div className="k" style={{ background: c }}>
      <b>{n}</b>
      {t}
    </div>
  );
}

export default async function AdminHome() {
  const v = await requireAdmin();
  const sb = await createClient();
  const [loans, settings, cats, { data: devData }, { count: nNew }, { count: nBor }, { count: nRen }] = await Promise.all([
    loadLoans(sb),
    getSettings(),
    getCategories(),
    sb.from('devices').select('id,category_id,condition,name,code'),
    sb.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    sb.from('borrowers').select('id', { count: 'exact', head: true }),
    sb.from('renewal_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ]);
  const devices = (devData as Pick<Device, 'id' | 'category_id' | 'condition' | 'name' | 'code'>[]) ?? [];

  const active = loans.filter((l) => !l.returned_at);
  const activeIds = new Set(active.map((l) => l.device_id).filter(Boolean) as string[]);
  const t = today();
  const overdue = active.filter((l) => l.due_date < t);
  const soon = active.filter((l) => l.due_date >= t && diffDays(l.due_date, t) <= 2);
  const maint = devices.filter((d) => d.condition === 'maintenance');
  const state = (d: (typeof devices)[number]) => deviceState(d, activeIds);
  const sum = (f: (l: (typeof loans)[number]) => number) => loans.reduce((s, l) => s + (f(l) || 0), 0);

  return (
    <main className="page">
      <Hero title="لوحة المشرفين" sub={`أهلاً ${v.username} — نظرة سريعة على الخدمة`} />
      <div className="grid">
        <K t="إجمالي الأجهزة" n={devices.length} c="var(--bd)" />
        <K t="متاح بالمخزن" n={devices.filter((d) => state(d) === 'available').length} c="var(--gd)" />
        <K t="خارج للاستعارة" n={active.length} c="#3AA7E0" />
        <K t="استعارات متأخرة" n={overdue.length} c="#C62828" />
        <K t="تحتاج صيانة" n={maint.length} c="var(--o)" />
        <K t="طلبات جديدة" n={nNew || 0} c="#8E44AD" />
        <K t="طلبات تجديد" n={nRen || 0} c="#B8860B" />
        <K t="عدد المستعيرين" n={nBor || 0} c="#6F8FA3" />
      </div>

      <h2>الأقسام</h2>
      <div className="grid">
        {cats.map((c) => {
          const L = devices.filter((d) => d.category_id === c.id);
          return (
            <Link key={c.id} href={`/admin/devices?cat=${c.id}`} className="c svc">
              <div className="si">{c.icon}</div>
              <b>{c.name}</b>
              <small>{L.length} جهاز · {L.filter((d) => state(d) === 'available').length} متاح</small>
            </Link>
          );
        })}
        {!cats.length && <div className="c ctr">لا توجد أقسام</div>}
      </div>

      <h2>الحسابات</h2>
      <div className="grid">
        <K t="إجمالي التأمين المدفوع" n={money(sum((l) => l.deposit))} c="var(--bd)" />
        <K t="محتجز حاليًا" n={money(sum((l) => (l.returned_at ? 0 : l.deposit)))} c="#6F8FA3" />
        <K t="مسترد للمستعيرين" n={money(sum((l) => l.refunded))} c="var(--gd)" />
        <K t="تبرعات" n={money(sum((l) => l.donated))} c="var(--o)" />
        <K t="مخصوم (تلف/تأخير)" n={money(sum((l) => l.deducted))} c="#C62828" />
      </div>

      <h2>تنبيهات الاستعادة والتجديد ({overdue.length + soon.length})</h2>
      {[...overdue, ...soon].map((l) => <AlertCard key={l.id} l={l} renewDays={settings.renew_days} />)}
      {!overdue.length && !soon.length && <div className="c ctr">لا توجد تنبيهات 👍</div>}

      <h2>تنبيهات الصيانة ({maint.length})</h2>
      {maint.map((d) => (
        <Link key={d.id} href="/admin/devices" className="c row" style={{ textDecoration: 'none' }}>
          <b className="sp">{d.name} <small>{d.code}</small></b>
          <i className="t mt">تحتاج صيانة</i>
        </Link>
      ))}
      {!maint.length && <div className="c ctr">لا توجد أجهزة تحتاج صيانة</div>}
    </main>
  );
}
