'use client';

import { useState } from 'react';
import { ActionForm, Buttons, Field, ImageInput, Modal, SearchBox, useRun } from '@/components/ui';
import {
  createDevice, deleteCategory, deleteDevice, deleteScrappedDevices, duplicateDevice, saveCategory, updateDevice,
  updateDeviceType,
} from '@/lib/actions/admin';
import { COND_LABEL, CONDITIONS, STATE_CLASS, STATE_LABEL, deviceImg, fmtDate, money } from '@/lib/utils';
import type { DevState } from '@/lib/utils';
import type { Category, Device } from '@/lib/types';

export type DeviceView = Device & { state: DevState };
export type History = Record<string, { who: string; start: string; end: string | null }[]>;

const pic = (d: { image_path: string | null; icon: string | null }) =>
  d.image_path ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={deviceImg(d.image_path)} alt="" />
  ) : (
    d.icon || '📦'
  );

type M =
  | { k: 'new' }
  | { k: 'dev'; id: string }
  | { k: 'cats' }
  | { k: 'cat'; id: string | null }
  | { k: 'type'; name: string }
  | null;

export default function DevicesView({
  devices, cats, history, initialCat,
}: {
  devices: DeviceView[];
  cats: Category[];
  history: History;
  initialCat?: string;
}) {
  const { run, pending } = useRun();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(initialCat || '');
  const [sf, setSf] = useState<'' | DevState>('');
  const [m, setM] = useState<M>(null);
  const close = () => setM(null);

  const L = devices.filter(
    (d) => (!cat || d.category_id === cat) && (!sf || d.state === sf) && (!q || (d.name + d.code).toLowerCase().includes(q.toLowerCase()))
  );
  const groups: Record<string, { t: number; a: number; o: number; m: number }> = {};
  devices.forEach((d) => {
    const x = (groups[d.name] = groups[d.name] || { t: 0, a: 0, o: 0, m: 0 });
    x.t++;
    if (d.state === 'available') x.a++;
    else if (d.state === 'out') x.o++;
    else if (d.state === 'maintenance') x.m++;
  });
  const catOf = (id: string) => cats.find((c) => c.id === id);
  const sel = m?.k === 'dev' ? devices.find((d) => d.id === m.id) : undefined;

  return (
    <>
      <div className="row">
        <SearchBox value={q} onChange={setQ} placeholder="بحث بالاسم أو الكود" />
        <button onClick={() => (cats.length ? setM({ k: 'new' }) : setM({ k: 'cat', id: null }))}>+ جهاز</button>
        <button className="l" onClick={() => setM({ k: 'cats' })}>⚙️ الأقسام</button>
      </div>

      <div className="chips">
        {([['', 'الكل'], ['available', '✅ متاح'], ['out', '🔄 معار'], ['maintenance', '🔧 صيانة'], ['scrapped', '🗑️ مُكهّن']] as const).map(([v, label]) => (
          <button key={v} className={sf === v ? 'g' : 'l'} onClick={() => setSf(v as any)}>{label}</button>
        ))}
      </div>
      <div className="chips">
        <button className={cat ? 'l' : ''} onClick={() => setCat('')}>كل الأقسام</button>
        {cats.map((c) => (
          <button key={c.id} className={cat === c.id ? '' : 'l'} onClick={() => setCat(c.id)}>
            {c.icon} {c.name} ({devices.filter((d) => d.category_id === c.id).length})
          </button>
        ))}
      </div>

      {sf === 'scrapped' && L.length > 0 && (
        <div className="row" style={{ marginBottom: 8 }}>
          <button
            className="r"
            disabled={pending}
            onClick={() => confirm(`حذف كل الأجهزة المُكهّنة (${L.length})؟`) && run(deleteScrappedDevices)}
          >
            🗑️ حذف كل الأجهزة المُكهّنة ({L.length})
          </button>
        </div>
      )}

      <small>النتائج: {L.length}</small>
      <div className="grid">
        {L.map((d) => (
          <div key={d.id} className="c dv" onClick={() => setM({ k: 'dev', id: d.id })}>
            <div className="pic">{pic(d)}</div>
            <b>{d.name}</b>
            <small>{d.code}{d.deposit ? ' · تأمين ' + money(d.deposit) : ''}</small>
            <i className={'t ' + STATE_CLASS[d.state]}>{STATE_LABEL[d.state]}</i>
          </div>
        ))}
        {!L.length && <p>لا توجد أجهزة</p>}
      </div>

      <details className="c" style={{ marginTop: 10 }}>
        <summary><b>عدد الأجهزة من كل نوع</b></summary>
        <table>
          <thead>
            <tr><th>النوع</th><th>الكل</th><th>متاح</th><th>معار</th><th>صيانة</th><th></th></tr>
          </thead>
          <tbody>
            {Object.entries(groups).map(([n, x]) => (
              <tr key={n}>
                <td>{n}</td><td>{x.t}</td><td>{x.a}</td><td>{x.o}</td><td>{x.m}</td>
                <td><button className="l" onClick={() => setM({ k: 'type', name: n })}>تعديل</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      {/* إضافة جهاز */}
      <Modal open={m?.k === 'new'} onClose={close}>
        <h2>إضافة جهاز</h2>
        <ActionForm action={createDevice} onDone={close}>
          <Field label="اسم الجهاز" name="n" required list="tl" />
          <datalist id="tl">
            {[...new Set(devices.map((d) => d.name))].map((x) => <option key={x} value={x} />)}
          </datalist>
          <label>القسم</label>
          <select name="c">{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
          <div className="row">
            <div className="sp"><Field label="العدد" name="q" type="number" value={1} min={1} max={50} /></div>
            <div className="sp"><Field label="التأمين (ج)" name="dep" type="number" value={0} min={0} /></div>
          </div>
          <label>الحالة</label>
          <select name="s">{CONDITIONS.map((c) => <option key={c} value={c}>{COND_LABEL[c]}</option>)}</select>
          <Field label="رمز الجهاز (إيموجي) — اختياري" name="ic" />
          <label>صورة الجهاز (اختياري)</label>
          <ImageInput name="img" max={360} quality={0.7} />
          <Buttons ok="إضافة وتكويد" onClose={close} />
        </ActionForm>
      </Modal>

      {/* تفاصيل / تعديل جهاز */}
      <Modal open={!!sel} onClose={close}>
        {sel && (
          <>
            <div className="ctr">
              <div className="pic" style={{ margin: 'auto', width: 120, height: 120, fontSize: '3.6rem' }}>{pic(sel)}</div>
              <h2>{sel.name}</h2>
              <p>
                {sel.code} · {catOf(sel.category_id)?.name} · <i className={'t ' + STATE_CLASS[sel.state]}>{STATE_LABEL[sel.state]}</i>
              </p>
            </div>
            <ActionForm action={(fd) => updateDevice(sel.id, fd)} onDone={close}>
              <Field label="اسم الجهاز" name="n" value={sel.name} required />
              <label>القسم (نقل الجهاز يعطيه كودًا جديدًا)</label>
              <select name="c" defaultValue={sel.category_id}>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
              <Field label="رمز الجهاز (إيموجي)" name="ic" value={sel.icon} />
              <label>حالة الجهاز</label>
              <select name="cond" defaultValue={sel.condition}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{COND_LABEL[c]}</option>)}
              </select>
              <Field label="مبلغ التأمين (ج)" name="dep" type="number" value={sel.deposit} min={0} />
              <label>تغيير الصورة</label>
              <ImageInput name="img" max={360} quality={0.7} />
              <div className="row" style={{ marginTop: 12 }}>
                <button>حفظ</button>
                <button type="button" className="g" disabled={pending} onClick={() => run(() => duplicateDevice(sel.id), close)}>+ وحدة أخرى</button>
                <button
                  type="button"
                  className="r"
                  disabled={pending}
                  onClick={() => confirm(`حذف ${sel.name} (${sel.code}) نهائيًا؟`) && run(() => deleteDevice(sel.id), close)}
                >
                  🗑️ حذف الجهاز
                </button>
                <button type="button" className="l" onClick={close}>إغلاق</button>
              </div>
            </ActionForm>
            <h2>آخر الاستعارات ({(history[sel.id] || []).length})</h2>
            {(history[sel.id] || []).map((h, i) => (
              <div className="c" key={i}>{h.who} · {fmtDate(h.start)} ← {h.end ? fmtDate(h.end) : 'جارية'}</div>
            ))}
          </>
        )}
      </Modal>

      {/* تعديل نوع كامل */}
      <Modal open={m?.k === 'type'} onClose={close}>
        {m?.k === 'type' && (() => {
          const L2 = devices.filter((x) => x.name === m.name);
          const v = L2[0];
          if (!v) return null;
          return (
            <>
              <h2>تعديل نوع: {v.name} ({L2.length} وحدة)</h2>
              <ActionForm action={(fd) => updateDeviceType(m.name, fd)} onDone={close}>
                <Field label="اسم الجهاز" name="n" value={v.name} required />
                <label>القسم</label>
                <select name="c" defaultValue={v.category_id}>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
                <Field label="التأمين (ج)" name="dep" type="number" value={v.deposit} min={0} />
                <Field label="رمز (إيموجي)" name="ic" value={v.icon} />
                <Buttons ok="حفظ لكل الوحدات" onClose={close} />
              </ActionForm>
            </>
          );
        })()}
      </Modal>

      {/* إدارة الأقسام */}
      <Modal open={m?.k === 'cats'} onClose={close}>
        <h2>⚙️ إدارة الأقسام</h2>
        {cats.map((c) => {
          const n = devices.filter((d) => d.category_id === c.id).length;
          return (
            <div className="c row" key={c.id}>
              <div className="pic" style={{ width: 46, height: 46, fontSize: '1.5rem', borderRadius: 14 }}>{c.icon}</div>
              <div className="sp"><b>{c.name}</b><br /><small>{n} جهاز · رمز الكود {c.prefix}</small></div>
              <button onClick={() => setM({ k: 'cat', id: c.id })}>تعديل</button>
              <button
                className="r"
                disabled={pending}
                onClick={() => confirm(`حذف القسم ${c.name}؟`) && run(() => deleteCategory(c.id))}
              >
                حذف
              </button>
            </div>
          );
        })}
        {!cats.length && <p className="ctr">لا توجد أقسام بعد</p>}
        <div className="row" style={{ marginTop: 10 }}>
          <button className="g" onClick={() => setM({ k: 'cat', id: null })}>+ قسم جديد</button>
          <button className="l" onClick={close}>إغلاق</button>
        </div>
      </Modal>

      {/* قسم جديد / تعديل قسم */}
      <Modal open={m?.k === 'cat'} onClose={close}>
        {m?.k === 'cat' && (() => {
          const c = m.id ? catOf(m.id) : undefined;
          return (
            <>
              <h2>{c ? 'تعديل القسم' : 'قسم جديد'}</h2>
              <ActionForm action={(fd) => saveCategory(c?.id ?? null, fd)} onDone={() => setM({ k: 'cats' })}>
                <Field label="اسم القسم" name="n" value={c?.name} required />
                <Field label="رمز تعبيري" name="i" value={c?.icon ?? '📦'} />
                <Field label="رمز الكود (٢–٣ حروف إنجليزية) — اختياري" name="p" value={c?.prefix} maxLength={3} dir="ltr" />
                <div className="row" style={{ marginTop: 12 }}>
                  <button>{c ? 'حفظ' : 'إضافة'}</button>
                  <button type="button" className="l" onClick={() => setM({ k: 'cats' })}>رجوع للأقسام</button>
                </div>
              </ActionForm>
            </>
          );
        })()}
      </Modal>
    </>
  );
}
