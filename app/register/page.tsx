import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/auth';
import { RegisterForm } from '@/components/AuthForms';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const v = await getViewer();
  if (v?.kind === 'admin') redirect('/admin');
  if (v?.kind === 'borrower') redirect('/portal');
  return (
    <div className="shell">
      <TopBar subtitle="خدمة طبية — مؤسسة أصدقاء الملائكة" />
      <main className="page">
        <RegisterForm />
      </main>
    </div>
  );
}
