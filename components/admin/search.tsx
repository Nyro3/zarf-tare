'use client';

import { useState } from 'react';
import Link from 'next/link';
import { COND_LABEL, STATE_CLASS, STATE_LABEL, fmtDate, money } from '@/lib/utils';
import type { DevState } from '@/lib/utils';

type D = { id: string; name: string; code: string; condition: string; state: DevState };
type B = { id: string; name: string; phone: string; code: string; national_id: string; email: string };
type L = { id: string; no: string; device_name: string; device_code: string; borrower_name: string; start_date: string; returned_at: string | null; deposit: number };

export default function SearchView({ devices, borrowers, loans }: { devices: D[]; borrowers: B[]; loans: L[] }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const has = (...v: (string | number)[]) => v.join(' ').toLowerCase().includes(s);
  const dv = s ? devices.filter((d) => has(d.name, d.code)).slice(0, 20) : [];
  const bw = s ? borrowers.filter((b) => has(b.name, b.phone, b.code, b.national_id, b.email)).slice(0, 20) : [];
  const ln = s ? loans.filter((l) => has(l.no, l.device_name, l.device_code, l.borrower_name)).slice(0, 20) : [];

  return (
    <>
      <input autoFocus placeholder="ابحث عن جهاز أو مستعير أو استعارة…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!s && <p className="ctr" style={{ marginTop: 14 }}>اكتب للبحث في كل البيانات</p>}
      {!!dv.length && <h2>الأجهزة ({dv.length})</h2>}
      {dv.map((d) => (
        <Link key={d.id} href={`/admin/devices`} className="c row" style={{ textDecoration: 'none' }}>
          <b className="sp">{d.name} <small>{d.code}</small></b>
          <small>{COND_LABEL[d.condition as 'new']}</small>
          <i className={'t ' + STATE_CLASS[d.state]}>{STATE_LABEL[d.state]}</i>
        </Link>
      ))}
      {!!bw.length && <h2>المستعيرون ({bw.length})</h2>}
      {bw.map((b) => (
        <Link key={b.id} href="/admin/borrowers" className="c" style={{ display: 'block', textDecoration: 'none' }}>
          <b>{b.name}</b> <small>{b.code} · {b.phone}</small>
        </Link>
      ))}
      {!!ln.length && <h2>الاستعارات ({ln.length})</h2>}
      {ln.map((l) => (
        <Link key={l.id} href="/admin/loans" className="c" style={{ display: 'block', textDecoration: 'none' }}>
          <b>{l.device_name}</b> <small>{l.device_code} · {l.no}</small>
          <br />
          {l.borrower_name} · {fmtDate(l.start_date)} · {l.returned_at ? 'مُعادة' : 'جارية'} · {money(l.deposit)}
        </Link>
      ))}
      {s && !dv.length && !bw.length && !ln.length && <p className="ctr">لا نتائج</p>}
    </>
  );
}
