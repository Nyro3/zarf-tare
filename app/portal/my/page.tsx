import { requireBorrower } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { CancelRequestButton } from '@/components/portal';
import { fmtDate, REQ_LABEL, REQ_TAG } from '@/lib/utils';
import type { RequestRow } from '@/lib/types';

export default async function PortalMyRequests() {
  const { borrower: b } = await requireBorrower();
  const sb = await createClient();
  const { data } = await sb.from('requests').select('*').eq('borrower_id', b.id).order('created_at', { ascending: false });
  const L = (data as RequestRow[]) ?? [];
  return (
    <main className="page">
      <h2>طلباتي ({L.length})</h2>
      {L.map((r) => (
        <div className="c" key={r.id}>
          <div className="row">
            <b className="sp">{r.device_type}</b>
            <i className={'t ' + REQ_TAG[r.status]}>{REQ_LABEL[r.status]}</i>
          </div>
          <small>
            الاستلام المطلوب {fmtDate(r.desired_date)} · {r.days} يوم · قُدّم {fmtDate(r.created_at)}
          </small>
          <div>{r.reason}</div>
          {r.reply ? (
            <div className="c" style={{ margin: '6px 0 0', background: '#F4FAFF' }}>💬 رد المؤسسة: {r.reply}</div>
          ) : (
            <small>بانتظار رد المؤسسة…</small>
          )}
          {r.status === 'new' && (
            <div style={{ marginTop: 6 }}>
              <CancelRequestButton id={r.id} />
            </div>
          )}
        </div>
      ))}
      {!L.length && <p className="ctr">لم تقدّم أي طلب بعد</p>}
    </main>
  );
}
