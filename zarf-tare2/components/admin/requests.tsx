'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ActionForm, Buttons, Field, Modal, useRun } from '@/components/ui';
import { approveRenewal, deleteRequest, editRequest, rejectRenewal, replyRequest } from '@/lib/actions/admin';;
import { REQ_LABEL, REQ_TAG, fmtDate, waLink } from '@/lib/utils';
import type { RenewalRow, RequestRow } from '@/lib/types';

export type ReqView = RequestRow & { borrower: { id: string; name: string; phone: string; code: string } | null };
export type RenewalView = RenewalRow & {
  loan: { id: string; device_name: string; device_code: string; due_date: string; returned_at: string | null } | null;
  borrower: { id: string; name: string; phone: string } | null;
};
type M = { k: 'reply'; r: ReqView; st: 'accepted' | 'rejected' } | { k: 'edit'; r: ReqView } | null;

export default function RequestsView({ requests, renewals = [], renewDays = 7 }: { requests: ReqView[]; renewals?: RenewalView[]; renewDays?: number }) {
  const { run, pending } = useRun();
  const [m, setM] = useState<M>(null);
  const close = () => setM(null);
  const [f, setF] = useState<'' | 'new' | 'accepted' | 'rejected'>('');
  const L = requests.filter((r) => !f || r.status === f);

  return (
    <> 
      <h2>طلبات الاستعارة ({requests.length})</h2>
      <div className="chips">
        {([['', 'الكل'], ['new', 'جديد'], ['accepted', 'مقبول'], ['rejected', 'مرفوض']] as const).map(([v, label]) => (
          <button key={v} className={f === v ? '' : 'l'} onClick={() => setF(v as any)}>{label}</button>
        ))}
      </div>
      {L.map((r) => (
        <div className="c" key={r.id}>
          <div className="row">
            <b className="sp">{r.device_type}</b>
            <i className={'t ' + REQ_TAG[r.status]}>{REQ_LABEL[r.status]}</i>
          </div>
          <div>👤 {r.borrower?.name} · {r.borrower?.phone}</div>
          <small>الاستلام المطلوب {fmtDate(r.desired_date)} · {r.days} يوم · قُدّم {fmtDate(r.created_at)}</small>
          <div>{r.reason}</div>
          {r.reply && <small>رد: {r.reply}</small>}
          <div className="row" style={{ marginTop: 8 }}>
            {r.status === 'new' && (
              <>
                <button className="g" onClick={() => setM({ k: 'reply', r, st: 'accepted' })}>قبول</button>
                <button className="r" onClick={() => setM({ k: 'reply', r, st: 'rejected' })}>رفض</button>
              </>
            )}
            {r.status !== 'rejected' && r.borrower && (
              <Link
                className="b o"
                href={`/admin/loans?new=1&borrower=${r.borrower.id}&type=${encodeURIComponent(r.device_type)}&days=${r.days}&req=${r.id}`}
              >
                تحويل لاستعارة
              </Link>
            )}
            {r.borrower && (
              <a
                className="b w"
                href={waLink(r.borrower.phone, `مرحبًا ${r.borrower.name}، بخصوص طلبكم (${r.device_type}) — خدمة ظرف طارئ${r.reply ? '\n' + r.reply : ''}`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                واتساب
              </a>
            )}
            <button className="l" onClick={() => setM({ k: 'edit', r })}>✏️</button>
            <button className="r" disabled={pending} onClick={() => confirm('حذف الطلب؟') && run(() => deleteRequest(r.id))}>🗑️</button>
          </div>
        </div>
      ))}
      {!L.length && <p className="ctr">لا توجد طلبات</p>}

      <Modal open={m?.k === 'reply'} onClose={close}>
        {m?.k === 'reply' && (
          <>
            <h2>{m.st === 'accepted' ? 'قبول الطلب' : 'رفض الطلب'}</h2>
            <ActionForm action={(fd) => replyRequest(m.r.id, m.st, fd)} onDone={close}>
              <Field
                label={m.st === 'accepted' ? 'رد للمستفيد (اختياري، مثل: يمكنك الاستلام يوم...)' : 'سبب الرفض'}
                name="rp"
                type="textarea"
                required={m.st === 'rejected'}
              />
              <Buttons ok="تأكيد" cls={m.st === 'accepted' ? 'g' : 'r'} onClose={close} />
            </ActionForm>
          </>
        )}
      </Modal>

      <Modal open={m?.k === 'edit'} onClose={close}>
        {m?.k === 'edit' && (
          <>
            <h2>تعديل الطلب</h2>
            <ActionForm action={(fd) => editRequest(m.r.id, fd)} onDone={close}>
              <Field label="الجهاز" name="type" value={m.r.device_type} required />
              <Field label="موعد الاستلام" name="when" type="date" value={m.r.desired_date} />
              <Field label="المدة (أيام)" name="days" type="number" value={m.r.days} min={1} />
              <Field label="السبب" name="why" value={m.r.reason} />
              <label>الحالة</label>
              <select name="st" defaultValue={m.r.status}>
                <option value="new">جديد</option>
                <option value="accepted">مقبول</option>
                <option value="rejected">مرفوض</option>
              </select>
              <Field label="الرد" name="rp" value={m.r.reply} />
              <Buttons ok="حفظ" onClose={close} />
            </ActionForm>
          </>
        )}
      </Modal>
    </>
  );
}
