import Link from 'next/link';
import { requireBorrower } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/queries';
import { OrgCard, TermsGrid } from '@/components/shared';
import ServicesGrid from '@/components/ServicesGrid';
import { TermsButton } from '@/components/portal';
import { fmtDate, profilePct, REQ_LABEL, REQ_TAG, today } from '@/lib/utils';

export default async function PortalHome() {
  const { borrower: b } = await requireBorrower();
  const sb = await createClient();
  const [settings, { data: loans }, { data: lastReq }] = await Promise.all([
    getSettings(),
    sb.from('loans').select('id,device_name,due_date').eq('borrower_id', b.id).is('returned_at', null).order('due_date'),
    sb.from('requests').select('device_type,status,reply').eq('borrower_id', b.id).order('created_at', { ascending: false }).limit(1),
  ]);
  const pct = profilePct(b);
  const my = lastReq?.[0];

  return (
    <main className="page">
      <div className="c wel">
        <h2>أهلاً، {b.name} 👋</h2>
        <small>يسعدنا خدمتك. اختر ما تحتاجه من الخدمات أدناه.</small>
        {pct < 100 && (
          <>
            <div className="bar"><i style={{ width: pct + '%' }} /></div>
            <div className="row">
              <small className="sp">اكتمال بياناتك {pct}%</small>
              <Link className="b g" href="/portal/profile">أكمل بياناتك</Link>
            </div>
          </>
        )}
      </div>

      <h2>خدماتنا</h2>
      <ServicesGrid devHref="/portal/devices" />

      <OrgCard url={settings.org_url} />
      <TermsGrid settings={settings} />

      <h2>إجراءات سريعة</h2>
      <div className="row">
        <Link className="b o" href="/portal/request">📝 طلب استعارة جهاز</Link>
        <TermsButton loanDays={settings.loan_days} renewDays={settings.renew_days} terms={settings.terms} />
      </div>

      {!!loans?.length && (
        <>
          <h2>أجهزة بحوزتي</h2>
          {loans.map((l: any) => (
            <div className="c" key={l.id}>
              <div className="row">
                <b className="sp">{l.device_name}</b>
                <i className={'t ' + (l.due_date < today() ? 'bad' : 'out')}>{l.due_date < today() ? 'متأخر' : 'جارٍ'}</i>
              </div>
              <small>موعد الإعادة: {fmtDate(l.due_date)}</small>
            </div>
          ))}
        </>
      )}

      {my && (
        <>
          <h2>آخر طلب لي</h2>
          <div className="c">
            <div className="row">
              <b className="sp">{my.device_type}</b>
              <i className={'t ' + REQ_TAG[my.status as 'new']}>{REQ_LABEL[my.status as 'new']}</i>
            </div>
            {my.reply && <small>رد المؤسسة: {my.reply}</small>}
          </div>
        </>
      )}
    </main>
  );
}
