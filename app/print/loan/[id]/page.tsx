import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/queries';
import PrintBar from '@/components/PrintBar';
import { COND_LABEL, fmtDate, money } from '@/lib/utils';

export default async function PrintLoan({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sb = await createClient();
  const [settings, { data: l }] = await Promise.all([
    getSettings(),
    sb.from('loans').select('*, borrower:borrowers(*)').eq('id', id).maybeSingle(),
  ]);
  if (!l) notFound();
  const b = l.borrower;
  const row = (k: string, v: any) => (
    <tr><th>{k}</th><td>{v || '-'}</td></tr>
  );
  return (
    <>
      <PrintBar />
      <div className="pd">
        <div className="ph">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" />
          <div>
            <h1>مؤسسة أصدقاء الملائكة</h1>
            <h2>خدمة ظرف طارئ — إقرار استلام جهاز</h2>
          </div>
          <div className="pn">رقم: {l.no}<br />التاريخ: {fmtDate(l.start_date)}</div>
        </div>

        <h3>بيانات المستعير</h3>
        <table><tbody>
          {row('الاسم', b?.name)}{row('الرقم القومي', b?.national_id)}{row('الموبايل', b?.phone)}
          {row('العنوان', b?.address)}{row('المهنة', b?.job)}
        </tbody></table>

        <h3>بيانات المريض</h3>
        <table><tbody>
          {row('الاسم', l.patient_name)}{row('السن', l.patient_age)}{row('التليفون', l.patient_phone)}{row('سبب الاستعارة', l.reason)}
        </tbody></table>

        <h3>بيانات الجهاز</h3>
        <table><tbody>
          {row('الجهاز', l.device_name)}{row('الكود', l.device_code)}{row('حالة الجهاز عند التسليم', l.device_condition)}
          {row('الملحقات', l.accessories)}{row('التأمين المدفوع', money(l.deposit))}
          {row('موعد الاسترجاع', fmtDate(l.due_date) + ` (${l.days} يوم)`)}{row('المراجعة', l.reviewer)}
        </tbody></table>

        {(l.guarantor_name || l.guarantor_phone) && (
          <>
            <h3>بيانات الضامن</h3>
            <table><tbody>
              {row('الاسم', l.guarantor_name)}{row('الموبايل', l.guarantor_phone)}{row('الرقم القومي', l.guarantor_nid)}
            </tbody></table>
          </>
        )}

        <h3>شروط الاستعارة والإقرار</h3>
        <ol>{settings.terms.map((t: string, i: number) => <li key={i}>{t}</li>)}</ol>
        <p>
          أقر أنا الموقع أدناه باستلام الجهاز الموضح أعلاه بالحالة المذكورة، وأتعهد بالمحافظة عليه وإعادته في الموعد المحدد،
          وأتحمل المسئولية كاملة عن أي تلف أو فقدان.
        </p>
        <div className="sg"><div>توقيع المستعير</div><div>توقيع الضامن</div><div>توقيع المشرف ({l.created_by})</div></div>
        {l.returned_at && (
          <>
            <h3>الاسترجاع</h3>
            <table><tbody>
              {row('تاريخ الاسترجاع', fmtDate(l.returned_at))}
              {row('حالة الجهاز', COND_LABEL[l.return_condition as 'new'])}
              {row('المسترد / التبرع / المخصوم', `${money(l.refunded)} / ${money(l.donated)} / ${money(l.deducted)}`)}
              {row('ملاحظات', l.return_notes)}
            </tbody></table>
          </>
        )}
      </div>
    </>
  );
}
