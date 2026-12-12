import type { Settings } from '@/lib/types';

export function Hero({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="hero">
      <span className="fl" style={{ top: 8, right: 14 }}>🦽</span>
      <span className="fl" style={{ top: 50, left: 18, animationDelay: '1s' }}>🫁</span>
      <span className="fl" style={{ bottom: 30, right: 40, animationDelay: '2s' }}>🩺</span>
      <span className="fl" style={{ bottom: 14, left: 60, animationDelay: '3s' }}>🛏️</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lg" src="/logo.png" alt="" />
      <h1>{title}</h1>
      <p>{sub}</p>
      <svg viewBox="0 0 340 34" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 18h110l12-14 16 28 14-22 10 8h178" />
      </svg>
    </div>
  );
}

const TERM_ICONS = ['🩹', '⛔', '👨‍👩‍👧‍👦', '📄', '💰', '📅', '🛡️', '🔧', '⚠️', '✍️', '⭐', '⚖️'];
const TERM_COLORS = ['#5BC2FA', '#EC5428', '#5FD13F', '#1C8FD0', '#F5A623', '#8E44AD'];

export function TermsGrid({ settings }: { settings: Pick<Settings, 'loan_days' | 'renew_days' | 'terms'> }) {
  return (
    <>
      <h2>📜 شروط الاستعارة</h2>
      <div className="c" style={{ background: 'linear-gradient(135deg,#E3F4FE,#EAF7E4)', border: 0 }}>
        <b>🤝 خدمة ظرف طارئ</b>
        <p style={{ margin: '4px 0' }}>
          خدمة مجانية تقدمها مؤسسة أصدقاء الملائكة لرعاية ذوي القدرات الخاصة، لتوفير الأجهزة والمعدات الطبية المساعدة
          على سبيل الاستعارة لحين زوال السبب. المدة: <b>{settings.loan_days} يومًا</b> قابلة للتجديد ({settings.renew_days}{' '}
          يومًا).
        </p>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))' }}>
        {settings.terms.map((t, i) => (
          <div
            key={i}
            className="c"
            style={{ borderTop: `5px solid ${TERM_COLORS[i % 6]}`, display: 'flex', gap: 10, alignItems: 'flex-start' }}
          >
            <div style={{ fontSize: '1.9rem', lineHeight: 1 }}>{TERM_ICONS[i] || '📌'}</div>
            <div>
              <small style={{ color: TERM_COLORS[i % 6], fontWeight: 800 }}>شرط {i + 1}</small>
              <div style={{ fontSize: '.9rem' }}>{t}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function OrgCard({ url }: { url: string }) {
  return (
    <div className="c ctr" style={{ borderTop: '5px solid var(--g)' }}>
      <b>🌐 تعرّف على أنشطة المؤسسة</b>
      <p>
        <small>امسح الباركود بكاميرا هاتفك أو اضغط الزر للوصول إلينا ومعرفة أنشطة مؤسسة أصدقاء الملائكة.</small>
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/org-qr.png" alt="QR" width={190} height={190} style={{ borderRadius: 12, border: '1px solid var(--ln)' }} />
      <div>
        <a className="b g" href={url} target="_blank" rel="noopener noreferrer" style={{ marginTop: 8 }}>
          🔗 زيارة صفحة المؤسسة
        </a>
      </div>
    </div>
  );
}
