'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SERVICES } from '@/lib/utils';
import { Modal } from '@/components/ui';

/** شبكة الخدمات — خدمة الأجهزة تفتح صفحتها، والباقي «قيد الإنشاء» */
export default function ServicesGrid({ devHref }: { devHref: string }) {
  const [soon, setSoon] = useState<(typeof SERVICES)[number] | null>(null);
  return (
    <>
      <div className="grid">
        {SERVICES.map((s) =>
          s.live ? (
            <Link key={s.id} href={devHref} className="c svc">
              <div className="si">{s.icon}</div>
              <b>{s.name}</b>
              <i className="t ok">متاح الآن</i>
            </Link>
          ) : (
            <div key={s.id} className="c svc" onClick={() => setSoon(s)}>
              <div className="si">{s.icon}</div>
              <b>{s.name}</b>
              <i className="t mt">قيد الإنشاء</i>
            </div>
          )
        )}
      </div>
      <Modal open={!!soon} onClose={() => setSoon(null)}>
        {soon && (
          <>
            <div className="ctr">
              <div style={{ fontSize: '3rem' }}>{soon.icon}</div>
              <h2>{soon.name}</h2>
              <p>🚧 هذه الخدمة قيد الإنشاء وسيتم إطلاقها قريبًا بإذن الله.</p>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button onClick={() => setSoon(null)}>حسنًا</button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
