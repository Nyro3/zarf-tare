import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/auth';
import { Hero } from '@/components/shared';
import ServicesGrid from '@/components/ServicesGrid';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function Landing() {
  const v = await getViewer();
  if (v?.kind === 'admin') redirect('/admin');
  if (v?.kind === 'borrower') redirect('/portal');

  return (
    <div className="shell">
      <TopBar subtitle="خدمة طبية — مؤسسة أصدقاء الملائكة" />
      <main className="page">
        <Hero title="ظرف طارئ" sub="خدمة طبية تصل إليك — مؤسسة أصدقاء الملائكة" />
        <div className="gate" style={{ maxWidth: 420, margin: '0 auto' }}>
          <div className="c gc">
            <div className="gi">🤝</div>
            <b>دخول المستفيدين</b>
            <small>سجّل دخولك أو أنشئ حسابًا لطلب جهاز طبي ومتابعة طلباتك</small>
            <Link className="b g ctr" href="/login">تسجيل الدخول</Link>
            <Link className="b l ctr" href="/register" style={{ marginTop: 6 }}>إنشاء حساب جديد</Link>
            <Link
              href="/admin/login"
              style={{ display: 'block', textAlign: 'center', marginTop: 10, fontSize: '.7rem', color: 'var(--mu)', textDecoration: 'underline', opacity: 0.7 }}
            >
              دخول المشرف
            </Link>
          </div>
        </div>
        <h2>خدماتنا</h2>
        <ServicesGrid devHref="/portal/devices" />
      </main>
    </div>
  );
}
