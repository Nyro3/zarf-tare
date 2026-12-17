import Link from 'next/link';
import { requireBorrower } from '@/lib/auth';
import { getAvailability, getSettings } from '@/lib/queries';
import { RequestForm, TermsBox } from '@/components/portal';
import { addDays, today } from '@/lib/utils';

export default async function PortalRequest({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { borrower: b } = await requireBorrower();
  const { type } = await searchParams;
  const [settings, avail] = await Promise.all([getSettings(), getAvailability()]);

  if (b.blacklist_reason) {
    return (
      <main className="page">
        <div className="c ctr">
          🚫 عذرًا، لا يمكن استقبال طلبات من هذا الحساب حاليًا. برجاء التواصل مع المؤسسة.
          <br />
          <a className="b w" href={`https://wa.me/20${settings.whatsapp.replace(/\D/g, '').replace(/^0/, '')}`}>واتساب</a>
        </div>
      </main>
    );
  }
  if (!b.name || !b.phone || !b.national_id) {
    return (
      <main className="page">
        <div className="c ctr">
          📝 يلزم استكمال بياناتك (الاسم، الموبايل، الرقم القومي) قبل تقديم الطلب.
          <br />
          <Link className="b g" href="/portal/profile" style={{ marginTop: 8 }}>استكمال البيانات</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <h2>طلب استعارة جهاز</h2>
      <TermsBox loanDays={settings.loan_days} renewDays={settings.renew_days} terms={settings.terms} />
      <RequestForm
        types={avail.map((a) => a.name)}
        defaultType={type}
        loanDays={settings.loan_days}
        minDate={today()}
        tomorrow={addDays(today(), 1)}
        whatsapp={settings.whatsapp}
      />
    </main>
  );
}
