import { requireBorrower } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import RenewButton from '@/components/RenewButton';
import { loanStates } from '@/lib/renewals';
import { REQ_LABEL, REQ_TAG, fmtDate } from '@/lib/utils';
import type { RenewalRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function MyOrders() {
  const { borrower: b } = await requireBorrower();
  const sb = await createClient();

  const [{ data: reqs }, { data: active }, { data: returned }, { data: rens }] = await Promise.all([
    sb.from('requests').select('*').eq('borrower_id', b.id).order('created_at', { ascending: false }),
    sb
      .from('loans')
      .select('id,device_name,due_date')
      .eq('borrower_id', b.id)
      .is('returned_at', null)
      .order('due_date'),
    sb
      .from('loans')
      .select('id,device_name,due_date,returned_at')
      .eq('borrower_id', b.id)
      .not('returned_at', 'is', null)
      .order('returned_at', { ascending: false }),
    sb.from('renewal_requests').select('*').eq('borrower_id', b.id),
  ]);

  const states = loanStates((active as any[]) ?? [], (rens as RenewalRow[]) ?? []);

  return (
    <main className="page">
      <h2>أجهزتي</h2>

      {states.map((s) => {
        const left = Math.max(0, Math.min(30, s.days));
        const pct = (left / 30) * 100;
        return (
          <div className="c" key={s.loan.id}>
            <div className="row">
              <b className="sp">{s.loan.device_name}</b>
              {s.kind === 'pending' ? (
                <i className="t">قيد المراجعة</i>
              ) : s.kind === 'rejected' ? (
                <i className="t bad">تم رفض التجديد — سلّم الجهاز</i>
              ) : (
                <i className={'t ' + (s.days <= 2 ? 'bad' : 'ok')}>
                  {s.days < 0 ? `متأخر ${Math.abs(s.days)} يومًا` : `متبقي ${s.days} يومًا`}
                </i>
              )}
            </div>
            <div className="bar"><i style={{ width: pct + '%' }} /></div>
            <small>
              العد التنازلي: {left} من 30 يومًا · موعد التسليم: <span dir="ltr">{s.loan.due_date}</span>
            </small>
            {s.kind !== 'pending' && s.kind !== 'rejected' && (
              <div className="row" style={{ marginTop: 8 }}>
                <RenewButton loanId={s.loan.id} />
              </div>
            )}
          </div>
        );
      })}

      {((returned as any[]) ?? []).map((l) => (
        <div className="c" key={l.id}>
          <div className="row">
            <b className="sp">{l.device_name}</b>
            <i className="t ok">تم الإرجاع</i>
          </div>
          <small>تاريخ الإرجاع: {fmtDate(l.returned_at)}</small>
        </div>
      ))}

      {!states.length && !(returned as any[])?.length && <p className="ctr">لا توجد أجهزة بحوزتك</p>}

      <h2>طلباتي</h2>
      {((reqs as any[]) ?? []).map((r) => (
        <div className="c" key={r.id}>
          <div className="row">
            <b className="sp">{r.device_type}</b>
            <i className={'t ' + REQ_TAG[r.status as 'new']}>
              {r.status === 'new' ? 'قيد المراجعة' : REQ_LABEL[r.status as 'new']}
            </i>
          </div>
          <small>
            موعد الاستلام المطلوب: {fmtDate(r.desired_date)} · المدة: {r.days} يوم · قُدّم في {fmtDate(r.created_at)}
          </small>
          <div>السبب: {r.reason}</div>
          {r.reply && <small>رد المؤسسة: {r.reply}</small>}
        </div>
      ))}
      {!(reqs as any[])?.length && <p className="ctr">لا توجد طلبات سابقة</p>}
    </main>
  );
}