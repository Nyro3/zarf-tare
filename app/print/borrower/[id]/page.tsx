import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import PrintBar from '@/components/PrintBar';
import { fmtDate, money } from '@/lib/utils';

export default async function PrintBorrower({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sb = await createClient();
  const [{ data: b }, { data: loans }] = await Promise.all([
    sb.from('borrowers').select('*').eq('id', id).maybeSingle(),
    sb.from('loans').select('no,device_name,device_code,start_date,due_date,returned_at,deposit').eq('borrower_id', id).order('start_date', { ascending: false }),
  ]);
  if (!b) notFound();
  const row = (k: string, v: any) => (<tr><th>{k}</th><td>{v || '-'}</td></tr>);
  return (
    <>
      <PrintBar />
      <div className="pd">
        <div className="ph">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" />
          <div><h1>مؤسسة أصدقاء الملائكة</h1><h2>خدمة ظرف طارئ — بطاقة مستعير</h2></div>
          <div className="pn">كود: {b.code}</div>
        </div>
        <table><tbody>
          {row('الاسم', b.name)}{row('الموبايل', b.phone)}{row('البريد', b.email)}{row('الرقم القومي', b.national_id)}
          {row('تاريخ الميلاد', b.birth_date && fmtDate(b.birth_date))}{row('العنوان', b.address)}{row('المهنة', b.job)}
          {row('أفراد الأسرة', b.family_size)}{row('الحالة الصحية', b.health)}
          {b.blacklist_reason && row('مرفوض', b.blacklist_reason)}
        </tbody></table>
        <h3>سجل الاستعارات</h3>
        <table>
          <thead><tr><th>رقم</th><th>الجهاز</th><th>من</th><th>إلى</th><th>الإعادة</th><th>التأمين</th></tr></thead>
          <tbody>
            {(loans || []).map((l: any) => (
              <tr key={l.no}>
                <td>{l.no}</td><td>{l.device_name} ({l.device_code})</td><td>{fmtDate(l.start_date)}</td>
                <td>{fmtDate(l.due_date)}</td><td>{l.returned_at ? fmtDate(l.returned_at) : 'جارية'}</td><td>{money(l.deposit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
