'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ActionForm, Buttons, Field, ImageInput, Modal, SearchBox, useRun } from '@/components/ui';
import { createBorrower, setBlacklist, setTempPassword, updateBorrower } from '@/lib/actions/admin';
import { getDocUrls } from '@/lib/actions/borrower';
import { PROVIDER_LABEL, fmtDate, money, waLink } from '@/lib/utils';
import type { Borrower } from '@/lib/types';

export type BorrowerHistory = Record<string, { device: string; start: string; returned: string | null; deposit: number; late: boolean }[]>;

function BorrowerFields({ b }: { b?: Borrower }) {
  return (
    <>
      <Field label="الاسم الكامل" name="n" value={b?.name} required />
      <Field label="رقم الموبايل" name="ph" type="tel" value={b?.phone} required dir="ltr" />
      <Field label="البريد الإلكتروني (اختياري)" name="em" type="email" value={b?.email} dir="ltr" />
      <Field label="الرقم القومي" name="nid" value={b?.national_id} inputMode="numeric" maxLength={14} dir="ltr" />
      <Field label="تاريخ الميلاد" name="bd" type="date" value={b?.birth_date} />
      <Field label="العنوان" name="ad" value={b?.address} />
      <Field label="المهنة" name="job" value={b?.job} />
      <Field label="عدد أفراد الأسرة" name="fam" type="number" value={b?.family_size} min={0} />
      <Field label="الحالة الصحية / سبب الحاجة" name="health" type="textarea" value={b?.health} />
      <label>إضافة صور أوراق (بطاقة وغيرها)</label>
      <ImageInput name="docs" multiple />
    </>
  );
}

type M = { k: 'new' } | { k: 'view'; id: string } | { k: 'edit'; id: string } | null;

export default function BorrowersView({
  borrowers, history,
}: {
  borrowers: Borrower[];
  history: BorrowerHistory;
}) {
  const { run, pending } = useRun();
  const [q, setQ] = useState('');
  const [m, setM] = useState<M>(null);
  const [docs, setDocs] = useState<{ path: string; url: string }[] | null>(null);
  const [tmp, setTmp] = useState<{ pw: string; name: string; phone: string; email: string } | null>(null);
  const [bl, setBl] = useState<Borrower | null>(null);
  const close = () => { setM(null); setDocs(null); };

  const L = borrowers.filter((b) =>
    !q || [b.name, b.phone, b.code, b.national_id, b.email].join(' ').toLowerCase().includes(q.toLowerCase())
  );
  const sel = m && m.k !== 'new' ? borrowers.find((b) => b.id === m.id) : undefined;

  const open = (b: Borrower) => {
    setM({ k: 'view', id: b.id });
    setDocs(null);
    if (b.doc_paths?.length) getDocUrls(b.id).then((r) => setDocs(r.data?.urls || []));
  };

  return (
    <>
      <div className="row">
        <SearchBox value={q} onChange={setQ} placeholder="بحث بالاسم / الموبايل / الكود" />
        <button className="g" onClick={() => setM({ k: 'new' })}>+ مستعير</button>
      </div>
      <h2>المستعيرون ({L.length})</h2>
      {L.map((b) => (
        <div className="c" key={b.id} style={{ cursor: 'pointer' }} onClick={() => open(b)}>
          <div className="row">
            <b className="sp">{b.name}</b>
            {b.blacklist_reason && <i className="t bad">مرفوض</i>}
            <small>{b.code}</small>
          </div>
          <small>{b.phone} · {history[b.id]?.length || 0} استعارة · {b.user_id ? 'لديه حساب' : 'بدون حساب'}</small>
        </div>
      ))}
      {!L.length && <p className="ctr">لا يوجد مستعيرون</p>}

      <Modal open={m?.k === 'new'} onClose={close}>
        <h2>تسجيل مستعير</h2>
        <ActionForm action={createBorrower} onDone={close}>
          <BorrowerFields />
          <Buttons ok="تسجيل" cls="g" onClose={close} />
        </ActionForm>
      </Modal>

      <Modal open={m?.k === 'view' && !!sel} onClose={close}>
        {sel && (
          <>
            <h2>{sel.name} <small>{sel.code}</small></h2>
            {sel.blacklist_reason && <div className="c" style={{ background: '#FDECEA' }}>🚫 مرفوض: {sel.blacklist_reason}</div>}
            <table>
              <tbody>
                <tr><th>الموبايل</th><td dir="ltr">{sel.phone}</td></tr>
                <tr><th>البريد</th><td dir="ltr">{sel.email || '-'}</td></tr>
                <tr><th>طريقة التسجيل</th><td>{PROVIDER_LABEL[sel.provider] ?? sel.provider}</td></tr>
                <tr><th>الرقم القومي</th><td>{sel.national_id || '-'}</td></tr>
                <tr><th>تاريخ الميلاد</th><td>{fmtDate(sel.birth_date)}</td></tr>
                <tr><th>العنوان</th><td>{sel.address || '-'}</td></tr>
                <tr><th>المهنة</th><td>{sel.job || '-'}</td></tr>
                <tr><th>أفراد الأسرة</th><td>{sel.family_size ?? '-'}</td></tr>
                <tr><th>الحالة الصحية</th><td>{sel.health || '-'}</td></tr>
              </tbody>
            </table>
            {!!sel.doc_paths?.length && (
              <div className="docs row" style={{ margin: '8px 0' }}>
                {docs === null && <small>جارٍ تحميل الصور…</small>}
                {docs?.map((d) => (
                  <a key={d.path} href={d.url} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.url} alt="" />
                  </a>
                ))}
              </div>
            )}
            <div className="row" style={{ marginTop: 10 }}>
              <Link className="b g" href={`/admin/loans?new=1&borrower=${sel.id}`}>+ استعارة</Link>
              <button onClick={() => setM({ k: 'edit', id: sel.id })}>✏️ تعديل</button>
              <Link className="b l" href={`/print/borrower/${sel.id}`} target="_blank">🖨️ طباعة</Link>
              <a className="b w" href={waLink(sel.phone, `مرحبًا ${sel.name}، معك مؤسسة أصدقاء الملائكة – خدمة ظرف طارئ`)} target="_blank" rel="noopener noreferrer">واتساب</a>
              <button
                className="o"
                disabled={pending}
                onClick={() => confirm('سيتم إنشاء/تغيير كلمة مرور هذا المستعير. متابعة؟') && run(() => setTempPassword(sel.id), (r) => setTmp(r.data))}
              >
                🔑 كلمة مرور مؤقتة
              </button>
              {sel.blacklist_reason ? (
                <button className="g" disabled={pending} onClick={() => run(() => setBlacklist(sel.id, null))}>رفع الرفض</button>
              ) : (
                <button className="r" onClick={() => setBl(sel)}>🚫 رفض</button>
              )}
              <button className="l" onClick={close}>إغلاق</button>
            </div>
            <h2>سجل الاستعارات ({history[sel.id]?.length || 0})</h2>
            {(history[sel.id] || []).map((h, i) => (
              <div className="c" key={i}>
                <b>{h.device}</b> · {fmtDate(h.start)} ← {h.returned ? fmtDate(h.returned) : 'جارية'} · تأمين {money(h.deposit)}
                {h.late && <i className="t bad" style={{ marginInlineStart: 6 }}>تأخر</i>}
              </div>
            ))}
          </>
        )}
      </Modal>

      <Modal open={m?.k === 'edit' && !!sel} onClose={close}>
        {sel && (
          <>
            <h2>تعديل بيانات المستعير</h2>
            <ActionForm action={(fd) => updateBorrower(sel.id, fd)} onDone={close}>
              <BorrowerFields b={sel} />
              <Buttons ok="حفظ" onClose={close} />
            </ActionForm>
          </>
        )}
      </Modal>

      <Modal open={!!bl} onClose={() => setBl(null)}>
        {bl && (
          <>
            <h2>🚫 رفض {bl.name}</h2>
            <ActionForm action={(fd) => setBlacklist(bl.id, String(fd.get('r') || ''))} onDone={() => setBl(null)}>
              <Field label="سبب الرفض" name="r" required />
              <Buttons ok="تأكيد الرفض" cls="r" onClose={() => setBl(null)} />
            </ActionForm>
          </>
        )}
      </Modal>

      <Modal open={!!tmp} onClose={() => setTmp(null)}>
        {tmp && (
          <>
            <h2>🔑 كلمة المرور المؤقتة</h2>
            <p>سلّمها للمستعير وانصحه بتغييرها من البروفايل. تظهر هذه المرة فقط.</p>
            <div className="c ctr" style={{ fontSize: '1.8rem', letterSpacing: 4 }} dir="ltr">{tmp.pw}</div>
            <p>الدخول بالبريد: <b dir="ltr">{tmp.email || 'رقم الموبايل'}</b> أو بالموبايل <b dir="ltr">{tmp.phone}</b></p>
            <div className="row" style={{ marginTop: 10 }}>
              <a
                className="b w"
                href={waLink(tmp.phone, `مرحبًا ${tmp.name}، تم تفعيل حسابك في خدمة ظرف طارئ.\nكلمة المرور المؤقتة: ${tmp.pw}\nيرجى تغييرها بعد الدخول.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                إرسال عبر واتساب
              </a>
              <button className="l" onClick={() => setTmp(null)}>إغلاق</button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
