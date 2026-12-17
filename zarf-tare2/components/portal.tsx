'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ActionForm, Field, ImageInput, Modal, SearchBox, useRun, useToast } from '@/components/ui';
import { TermsGrid } from '@/components/shared';
import { cancelRequest, deleteMyDoc, saveProfile, submitRequest, uploadMyDocs } from '@/lib/actions/borrower';
import { changePassword } from '@/lib/actions/auth';
import { deviceImg, money, waLink } from '@/lib/utils';
import type { Availability, Category } from '@/lib/types';
import type { LoanState } from '@/lib/renewals';
import { requestRenewal } from '@/lib/actions/borrower';

/* ---------------- شروط الاستعارة (بطاقة + نافذة) ---------------- */
export function TermsBox({ loanDays, renewDays, terms }: { loanDays: number; renewDays: number; terms: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="c">
      <b>📜 شروط الاستعارة</b>
      <p style={{ margin: '4px 0' }}>
        المدة المسموح بها: <b>{loanDays} يومًا</b> قابلة للتجديد ({renewDays} أيام).
      </p>
      <button className="l" onClick={() => setOpen(true)}>عرض الشروط كاملة</button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <TermsGrid settings={{ loan_days: loanDays, renew_days: renewDays, terms }} />
        <div className="row" style={{ marginTop: 12 }}>
          <button onClick={() => setOpen(false)}>فهمت</button>
        </div>
      </Modal>
    </div>
  );
}

export function TermsButton({ loanDays, renewDays, terms }: { loanDays: number; renewDays: number; terms: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="l" onClick={() => setOpen(true)}>📜 الشروط</button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <TermsGrid settings={{ loan_days: loanDays, renew_days: renewDays, terms }} />
        <div className="row" style={{ marginTop: 12 }}>
          <button onClick={() => setOpen(false)}>فهمت</button>
        </div>
      </Modal>
    </>
  );
}

/* ---------------- تنبيهات تسليم الأجهزة ---------------- */
export type DeliverAlertItem = {
  key: string;
  loanId: string;
  device: string;
  kind: 'rejected' | 'overdue' | 'soon';
  due: string;
};

export function DeliverAlert({ items, whatsapp }: { items: DeliverAlertItem[]; whatsapp: string }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const { run, pending } = useRun();
  const list = items.filter((i) => !hidden.includes(i.key));
  const [first] = list;
  if (!first) return null;
  const hide = () => setHidden((h) => [...h, first.key]);

  const title =
    first.kind === 'rejected'
      ? 'تم رفض طلب التجديد — يجب تسليم الجهاز'
      : first.kind === 'overdue'
        ? 'انتهت مدة الاستعارة — يجب تسليم الجهاز'
        : 'اقتربت مدة الاستعارة من الانتهاء — سلّم الجهاز أو اطلب تجديدًا';

  return (
    <Modal open onClose={hide}>
      <h2>⚠️ {title}</h2>
      <p>
        الجهاز: <b>{first.device}</b>
        <br />
        موعد التسليم: <b dir="ltr">{first.due}</b>
      </p>
      <div className="row" style={{ marginTop: 12 }}>
        {first.kind !== 'rejected' && (
          <button
            className="o"
            disabled={pending}
            onClick={() => run(() => requestRenewal(first.loanId), hide)}
          >
            🔄 طلب تجديد
          </button>
        )}
        <a className="b w" href={waLink(whatsapp, `بخصوص تسليم الجهاز: ${first.device}`)} target="_blank" rel="noopener noreferrer">
          واتساب
        </a>
        <button className="l" onClick={hide}>لاحقًا</button>
      </div>
    </Modal>
  );
}

/* ---------------- بطاقة جهاز بحوزتي ---------------- */
export function MyLoanCard({ s, whatsapp }: { s: LoanState; whatsapp: string }) {
  const tag =
    s.kind === 'rejected'
      ? { cls: 'bad', text: 'تم رفض التجديد — سلّم الجهاز' }
      : s.kind === 'overdue'
        ? { cls: 'bad', text: `متأخر ${Math.abs(s.days)} يومًا` }
        : s.kind === 'soon'
          ? { cls: 'bad', text: `متبقي ${s.days} يومًا` }
          : s.kind === 'pending'
            ? { cls: '', text: 'طلب التجديد قيد المراجعة' }
            : s.kind === 'renewed'
              ? { cls: 'ok', text: `تم التجديد — متبقي ${s.days} يومًا` }
              : { cls: 'ok', text: `متبقي ${s.days} يومًا` };

  return (
    <div className="c">
      <div className="row">
        <b className="sp">{s.loan.device_name}</b>
        <i className={'t ' + tag.cls}>{tag.text}</i>
      </div>
      <small>موعد التسليم: <span dir="ltr">{s.loan.due_date}</span></small>
      {s.kind !== 'pending' && s.kind !== 'rejected' && (
        <div className="row" style={{ marginTop: 8 }}>
          <a
            className="b w"
            href={waLink(whatsapp, `أرغب في تجديد استعارة الجهاز: ${s.loan.device_name}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            طلب تجديد عبر واتساب
          </a>
        </div>
      )}
    </div>
  );
}

/* ---------------- الأجهزة المتاحة ---------------- */
export function DeviceBrowser({
  items,
  cats,
  loanDays,
}: {
  items: Availability[];
  cats: Category[];
  loanDays: number;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const L = items.filter((x) => (!cat || x.category_id === cat) && (!q || x.name.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <div className="row">
        <SearchBox value={q} onChange={setQ} placeholder="ابحث عن جهاز" />
      </div>
      <div className="chips">
        <button className={cat ? 'l' : ''} onClick={() => setCat('')}>كل الأقسام</button>
        {cats.map((c) => (
          <button key={c.id} className={cat === c.id ? '' : 'l'} onClick={() => setCat(c.id)}>
            {c.icon} {c.name}
          </button>
        ))}
      </div>
      <h2>الأجهزة المتاحة والتأمين</h2>
      <div className="grid">
        {L.map((x) => (
          <div key={x.name} className="c dv" style={{ cursor: 'default' }}>
            <div className="pic">
              {x.image_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={deviceImg(x.image_path)} alt="" />
              ) : (
                x.icon || '📦'
              )}
            </div>
            <b>{x.name}</b>
            <i className={'t ' + (x.available ? 'ok' : 'bad')}>
              {x.available ? `متاح ${x.available} من ${x.total}` : 'غير متاح حاليًا'}
            </i>
            <small>التأمين: {x.deposit ? money(x.deposit) : 'يُحدد عند الاستلام'}</small>
            <small>المدة: {loanDays} يومًا قابلة للتجديد</small>
            <Link
              href={`/portal/request?type=${encodeURIComponent(x.name)}`}
              className={'b ' + (x.available ? 'o' : 'l')}
              style={{ marginTop: 6 }}
            >
              {x.available ? 'اطلبه' : 'سجّل طلبًا'}
            </Link>
          </div>
        ))}
        {!L.length && <p className="ctr" style={{ gridColumn: '1/-1' }}>لا توجد أجهزة مسجلة حاليًا</p>}
      </div>
    </>
  );
}

/* ---------------- نموذج الطلب ---------------- */
export function RequestForm({
  types,
  defaultType,
  loanDays,
  minDate,
  tomorrow,
  whatsapp,
}: {
  types: string[];
  defaultType?: string;
  loanDays: number;
  minDate: string;
  tomorrow: string;
  whatsapp: string;
}) {
  const router = useRouter();
  const [wa, setWa] = useState<string | null>(null);
  return (
    <>
      <ActionForm
        className="c"
        action={submitRequest}
        onDone={(r) => setWa(r.data?.wa || '')}
      >
        <label>الجهاز المطلوب</label>
        <select name="t" defaultValue={defaultType && types.includes(defaultType) ? defaultType : types[0] || 'أخرى'}>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
          <option value="أخرى">أخرى (اذكرها في السبب)</option>
        </select>
        <Field label="موعد الاستلام المطلوب" name="w" type="date" value={tomorrow} min={minDate} />
        <Field label={`مدة الاستعارة (أيام) — الحد ${loanDays}`} name="d" type="number" value={loanDays} min={1} max={loanDays} />
        <Field label="سبب الاستعارة" name="y" required />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
          <input type="checkbox" name="ag" required /> أوافق على شروط الاستعارة
        </label>
        <button className="g" style={{ width: '100%', marginTop: 12 }}>إرسال وحفظ الطلب</button>
      </ActionForm>
      <Modal open={wa !== null} onClose={() => { setWa(null); router.push('/portal/my'); }}>
        <h2>تم حفظ طلبك ✅</h2>
        <p>سنراجع طلبك ونرد عليك، وتجد الرد في تبويب «طلباتي». يمكنك أيضًا إرساله لنا عبر واتساب لتسريع الرد.</p>
        <div className="row" style={{ marginTop: 12 }}>
          <a className="b w" href={waLink(whatsapp, wa || '')} target="_blank" rel="noopener noreferrer">إرسال عبر واتساب</a>
          <button className="g" onClick={() => router.push('/portal/my')}>طلباتي</button>
        </div>
      </Modal>
    </>
  );
}

export function CancelRequestButton({ id }: { id: string }) {
  const { run, pending } = useRun();
  return (
    <button className="r" disabled={pending} onClick={() => confirm('إلغاء هذا الطلب؟') && run(() => cancelRequest(id))}>
      إلغاء الطلب
    </button>
  );
}

/* ---------------- البروفايل (حفظ تلقائي) ---------------- */
type P = {
  name: string; phone: string; email: string; national_id: string; birth_date: string | null;
  address: string; job: string; family_size: number | null; health: string;
};

export function ProfileForm({ b }: { b: P }) {
  const toast = useToast();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState('يتم الحفظ تلقائيًا ✓');

  const persist = async (manual: boolean) => {
    if (!ref.current) return;
    setStatus('جارٍ الحفظ…');
    const r = await saveProfile(new FormData(ref.current));
    setStatus(r.ok ? 'تم الحفظ ✓' : 'تعذر الحفظ');
    if (manual) {
      toast(r.msg || (r.ok ? 'تم حفظ بياناتك' : 'تعذر الحفظ'));
      if (r.ok) router.refresh();
    }
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <form
      ref={ref}
      onSubmit={(e) => { e.preventDefault(); persist(true); }}
      onInput={() => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => persist(false), 700);
      }}
    >
      <div className="row" style={{ marginBottom: 4 }}>
        <small className="svd sp">{status}</small>
      </div>
      <Field label="الاسم الكامل" name="n" value={b.name} required />
      <Field label="رقم الموبايل" name="ph" type="tel" value={b.phone} required dir="ltr" />
      <label>البريد الإلكتروني (للدخول — لا يتغير من هنا)</label>
      <input value={b.email} disabled dir="ltr" />
      <Field label="الرقم القومي" name="nid" value={b.national_id} inputMode="numeric" maxLength={14} dir="ltr" />
      <Field label="تاريخ الميلاد" name="bd" type="date" value={b.birth_date} />
      <Field label="العنوان بالتفصيل" name="ad" value={b.address} />
      <Field label="المهنة" name="job" value={b.job} />
      <Field label="عدد أفراد الأسرة" name="fam" type="number" value={b.family_size} min={0} />
      <Field label="الحالة الصحية / سبب الحاجة للخدمة" name="health" type="textarea" value={b.health} />
      <button className="g" style={{ marginTop: 12, width: '100%' }}>حفظ البيانات</button>
    </form>
  );
}

export function DocsManager({ docs }: { docs: { path: string; url: string }[] }) {
  const { run, pending } = useRun();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <>
      <div className="docs row" style={{ margin: '8px 0' }}>
        {docs.map((d) => (
          <div className="dt" key={d.path}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.url} alt="" />
            <button className="r" disabled={pending} onClick={() => confirm('حذف الصورة؟') && run(() => deleteMyDoc(d.path))}>×</button>
          </div>
        ))}
        {!docs.length && <small>لم تُرفع أوراق بعد</small>}
      </div>
      <form ref={ref}>
        <ImageInput
          name="docs"
          multiple
          onPicked={() => ref.current && run(() => uploadMyDocs(new FormData(ref.current!)), () => ref.current?.reset())}
        />
      </form>
      {pending && <small>جارٍ الرفع…</small>}
    </>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePassword} reset>
      <Field label="كلمة المرور الجديدة" name="p" type="password" required minLength={6} autoComplete="new-password" />
      <button className="g" style={{ marginTop: 8 }}>حفظ</button>
    </ActionForm>
  );
}