'use client';

import { useEffect } from 'react';

export default function PrintBar() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="printbar noprint">
      <button onClick={() => window.print()}>🖨️ طباعة / حفظ PDF</button>
      <button className="l" onClick={() => window.close()}>إغلاق</button>
    </div>
  );
}
