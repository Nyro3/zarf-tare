'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ActionForm, Buttons, Field, Modal } from '@/components/ui';
import { addFollowup, createLoan, editLoan, renewLoan, returnLoan } from '@/lib/actions/admin';
import {
  COND_LABEL, CONDITIONS, FOLLOWUP_STATUSES, diffDays, fmtDate, loanLate, money, reminderMsg, today, waLink,
} from '@/lib/utils';
import type { LoanView } from '@/lib/types';

type ModalKind = null | 'renew' | 'return' | 'followup' | 'edit';

/* ---------------- أزرار الاستعارة + نوافذها ---------------- */
export function LoanActions({ l, renewDays, only }: { l: LoanView; renewDays: number; only?: 'active' }) {
  const [m, setM] = useState<ModalKind>(null);
  const close = () => setM(null);
  const b = l.borrower;
  const active = !l.returned_at;

  return (
    <>
      {active && b && (
        <div className="row" style={{ marginTop: 8 }}>
          <a className="b w" href={waLink(b.phone, reminderMsg(l, b.name))} target="_blank" rel="noopener noreferrer">واتساب</a>
          <a className="b l" href={`tel:${b.phone}`}>اتصال</a>
          <button className="g" onClick={() => setM('renew')}>تجديد</button>
          <button className="o" onClick={() => setM('return')}>استعادة</button>
          <button className="l" onClick={() => setM('followup')}>📞 متابعة</button>
        </div>
      )}
      {!only && (
        <div className="row" style={{ marginTop: 8 }}>
          <Link className="b l" href={`/print/loan/${l.id}`} target="_blank">🖨️ طباعة الاستمارة</Link>
          {!active && <button className="g" onClick={() => setM('followup')}>📞 المتابعات</button>}
          <button className="l" onClick={() => setM('edit')}>✏️ تعديل</button>
        </div>
      )}

      <Modal open={m === 'renew'} onClose={close}>
        <h2>تجديد الاستعارة</h2>
        <ActionForm action={(fd) => renewLoan(l.id, fd)} onDone={close}>
          <Field label="مدة التجديد (أيام)" name="n" type="number" value={renewDays} min={1} />
          <Buttons ok="تجديد" cls="g" onClose={close} />
        </ActionForm>
      </Modal>

      <Modal open={m === 'return'} onClose={close}>
        <ReturnForm l={l} onClose={close} />
      </Modal>

      <Modal open={m === 'followup'} onClose={close}>
        <h2>📞 متابعة {l.device_name}</h2>
        <p>{b?.name} · {b?.phone}</p>
        {[...l.followups].reverse().map((x) => (
          <div className="c" key={x.id}>
            <b>{x.status}</b> <small>{fmtDate(x.created_at)} · {x.by_name}</small>
            <br />
            {x.note}
          </div>
        ))}
        {!l.followups.length && <p className="ctr">لا توجد متابعات بعد</p>}
        <ActionForm action={(fd) => addFollowup(l.id, fd)} reset>
          <label>حالة الطلب</label>
          <select name="s">{FOLLOWUP_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
          <Field label="ملاحظات (اختياري)" name="n" />
          <Buttons ok="تسجيل المتابعة" cls="g" onClose={close} />
        </ActionForm>
      </Modal>

      <Modal open={m === 'edit'} onClose={close}>
        <h2>✏️ تعديل الاستعارة {l.no}</h2>
        <ActionForm action={(fd) => editLoan(l.id, fd)} onDone={close}>
          <Field label="تاريخ الاستعارة" name="start" type="date" value={l.start_date} />
          <Field label="موعد الاسترجاع" name="due" type="date" value={l.due_date} />
          <Field label="التأمين (ج)" name="dep" type="number" value={l.deposit} min={0} />
          <Field label="اسم المريض" name="pn" value={l.patient_name} />
          <Field label="السن" name="pa" value={l.patient_age} />
          <Field label="تليفون المريض" name="pp" type="tel" value={l.patient_phone} />
          <Field label="سبب الاستعارة" name="why" value={l.reason} />
          <Field label="حالة الجهاز عند الاستعارة" name="dcn" value={l.device_condition} />
          <Field label="المراجعة" name="rv" value={l.reviewer} />
          <Field label="ملحقات / ملاحظات" name="acc" value={l.accessories} />
          <Buttons ok="حفظ" onClose={close} />
        </ActionForm>
      </Modal>
    </>
  );
}

function ReturnForm({ l, onClose }: { l: LoanView; onClose: () => void }) {
  const [o, setO] = useState('full');
  const [rf, setRf] = useState(String(l.deposit));
  const [dn, setDn] = useState('0');
  const pick = (v: string) => {
    setO(v);
    setRf(v === 'full' ? String(l.deposit) : '0');
    setDn(v === 'don' ? String(l.deposit) : '0');
  };
  return (
    <>
      <h2>استعادة {l.device_name}</h2>
      <p>{l.borrower?.name} · التأمين المدفوع {money(l.deposit)}</p>
      <ActionForm action={(fd) => returnLoan(l.id, fd)} onDone={onClose}>
        <label>حالة الجهاز عند الرجوع</label>
        <select name="c" defaultValue="used">
          {CONDITIONS.map((c) => <option key={c} value={c}>{COND_LABEL[c]}</option>)}
        </select>
        <label>حالة التأمين</label>
        <select name="o" value={o} onChange={(e) => pick(e.target.value)}>
          <option value="full">استعادة التأمين كاملًا</option>
          <option value="don">التبرع بالتأمين</option>
          <option value="ded">خصم التأمين (تلف / عدم إرجاع في الموعد)</option>
          <option value="part">استرداد جزء والتبرع بجزء</option>
        </select>
        <div className="row">
          <div className="sp">
            <label>المسترد</label>
            <input name="rf" type="number" min={0} value={rf} onChange={(e) => setRf(e.target.value)} />
          </div>
          <div className="sp">
            <label>التبرع</label>
            <input name="dn" type="number" min={0} value={dn} onChange={(e) => setDn(e.target.value)} />
          </div>
        </div>
        <Field label="ملاحظات" name="w" />
        <Buttons ok="تأكيد الاستعادة" cls="o" onClose={onClose} />
      </ActionForm>
    </>
  );
}

/* ---------------- بطاقة تنبيه (لوحة التحكم) ---------------- */
export function AlertCard({ l, renewDays }: { l: LoanView; renewDays: number }) {
  const x = diffDays(l.due_date, today());
  const late = x < 0;
  const last = l.followups[l.followups.length - 1];
  return (
    <div className="c">
      <div className="row">
        <b className="sp">{l.borrower?.name}</b>
        <i className={'t ' + (late ? 'bad' : 'mt')}>{late ? `متأخر ${-x} يوم` : x ? `متبقي ${x} يوم` : 'اليوم'}</i>
      </div>
      <div>{l.device_name} · {l.device_code} · {fmtDate(l.due_date)}</div>
      {last && (
        <div className="c" style={{ margin: '6px 0 0', background: '#F4FAFF' }}>
          📞 آخر متابعة: <b>{last.status}</b> — {fmtDate(last.created_at)}{last.note ? ' — ' + last.note : ''}
        </div>
      )}
      <LoanActions l={l} renewDays={renewDays} only="active" />
    </div>
  );
}

/* ---------------- صف استعارة (قائمة الاستعارات) ---------------- */
export function LoanRow({ l, renewDays }: { l: LoanView; renewDays: number }) {
  const late = loanLate(l);
  const last = l.followups[l.followups.length - 1];
  return (
    <div className="c">
      <div className="row">
        <b className="sp">{l.device_name} <small>{l.device_code}</small></b>
        <small>{l.no}</small>
        {late ? <i className="t bad">متأخرة</i> : l.returned_at ? <i className="t ok">مُعادة</i> : <i className="t out">جارية</i>}
      </div>
      <div>👤 {l.borrower?.name} · {l.borrower?.phone}</div>
      <div>
        📅 {fmtDate(l.start_date)} ← {fmtDate(l.due_date)}
        {l.renewals ? ` (تجديد ${l.renewals})` : ''}
        {l.returned_at ? ` · أُعيد ${fmtDate(l.returned_at)} (${COND_LABEL[l.return_condition as 'new'] || ''})` : ''}
      </div>
      <div>
        💰 تأمين {money(l.deposit)}
        {l.returned_at ? ` · مسترد ${money(l.refunded)} · تبرع ${money(l.donated)} · مخصوم ${money(l.deducted)}` : ''}
      </div>
      <small>{l.reason} — سجّلها: {l.created_by}</small>
      {last && (
        <div className="c" style={{ margin: '6px 0 0', background: '#F4FAFF' }}>
          📞 آخر متابعة: <b>{last.status}</b> — {fmtDate(last.created_at)}{last.note ? ' — ' + last.note : ''}
        </div>
      )}
      <LoanActions l={l} renewDays={renewDays} />
    </div>
  );
}

/* ---------------- صفحة الاستعارات + استعارة جديدة ---------------- */
export type NewLoanPrefill = { borrower?: string; type?: string; days?: number; req?: string };

export function LoansView({
  loans,
  renewDays,
  loanDays,
  borrowers,
  freeDevices,
  prefill,
  openNew,
}: {
  loans: LoanView[];
  renewDays: number;
  loanDays: number;
  borrowers: { id: string; code: string; name: string }[];
  freeDevices: { id: string; name: string; code: string; deposit: number }[];
  prefill: NewLoanPrefill;
  openNew: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<'act' | 'done'>('act');
  const [nl, setNl] = useState(openNew);
  const A = loans.filter((l) => !l.returned_at).sort((a, b) => (a.due_date > b.due_date ? 1 : -1));
  const D = loans.filter((l) => l.returned_at);
  const L = tab === 'act' ? A : D;

  const closeNew = () => {
    setNl(false);
    if (openNew) router.replace('/admin/loans');
  };

  return (
    <>
      <div className="row">
        <button className={tab === 'act' ? '' : 'l'} onClick={() => setTab('act')}>جارية ({A.length})</button>
        <button className={tab === 'act' ? 'l' : ''} onClick={() => setTab('done')}>مُعادة ({D.length})</button>
        <span className="sp" />
        <button className="g" onClick={() => setNl(true)}>+ استعارة</button>
      </div>
      <div style={{ marginTop: 10 }}>
        {L.map((l) => <LoanRow key={l.id} l={l} renewDays={renewDays} />)}
        {!L.length && <p className="ctr">لا توجد عمليات</p>}
      </div>
      <Modal open={nl} onClose={closeNew}>
        <NewLoanForm
          borrowers={borrowers}
          devices={freeDevices}
          loanDays={prefill.days || loanDays}
          prefill={prefill}
          onClose={closeNew}
        />
      </Modal>
    </>
  );
}

export function NewLoanForm({
  borrowers, devices, loanDays, prefill, onClose,
}: {
  borrowers: { id: string; code: string; name: string }[];
  devices: { id: string; name: string; code: string; deposit: number }[];
  loanDays: number;
  prefill: NewLoanPrefill;
  onClose: () => void;
}) {
  const sorted = [...devices].sort((a, b) => (a.name > b.name ? 1 : -1));
  const first = sorted.find((d) => d.name === prefill.type) || sorted[0];
  const [dev, setDev] = useState(first?.id || '');
  const [dep, setDep] = useState(String(first?.deposit || 0));
  const pb = borrowers.find((b) => b.id === prefill.borrower);

  return (
    <>
      <h2>استعارة جديدة</h2>
      <ActionForm action={createLoan} onDone={onClose}>
        <input type="hidden" name="req" value={prefill.req || ''} />
        <label>المستعير (الاسم أو الكود)</label>
        <input name="b" list="bl" required defaultValue={pb ? `${pb.code} · ${pb.name}` : ''} />
        <datalist id="bl">
          {borrowers.map((b) => <option key={b.id} value={`${b.code} · ${b.name}`} />)}
        </datalist>
        <label>الجهاز المتاح</label>
        <select
          name="d"
          required
          value={dev}
          onChange={(e) => {
            setDev(e.target.value);
            setDep(String(sorted.find((d) => d.id === e.target.value)?.deposit || 0));
          }}
        >
          {sorted.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.code}</option>)}
        </select>
        <div className="row">
          <div className="sp"><Field label="المدة (أيام)" name="n" type="number" value={loanDays} min={1} /></div>
          <div className="sp">
            <label>التأمين المدفوع (ج)</label>
            <input name="p" type="number" min={0} value={dep} onChange={(e) => setDep(e.target.value)} />
          </div>
        </div>
        <Field label="سبب الاستعارة" name="w" />
        <Field label="ملحقات الجهاز / ملاحظات" name="acc" />
        <Field label="اسم المريض" name="pn" />
        <div className="row">
          <div className="sp"><Field label="السن" name="pa" type="number" min={0} /></div>
          <div className="sp"><Field label="تليفون المريض" name="pp" type="tel" /></div>
        </div>
        <Field label="حالة الجهاز عند الاستعارة" name="dcn" value="جيدة" />
        <Field label="المراجعة (اسم المراجع)" name="rv" />
        <b style={{ display: 'block', marginTop: 10 }}>بيانات الضامن (اختياري)</b>
        <Field label="اسم الضامن" name="g" />
        <Field label="موبايل الضامن" name="gp" type="tel" />
        <Field label="الرقم القومي للضامن" name="gn" />
        <Buttons ok="تسجيل الاستعارة" cls="g" onClose={onClose} />
      </ActionForm>
    </>
  );
}
