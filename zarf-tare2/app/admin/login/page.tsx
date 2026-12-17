import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/auth';
import { AdminLoginForm } from '@/components/AuthForms';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const v = await getViewer();
  if (v?.kind === 'admin') redirect('/admin');
  if (v?.kind === 'borrower') redirect('/portal');
  return (
    <div className="shell">
      <TopBar subtitle="لوحة المشرفين" />
      <main className="page">
        <AdminLoginForm />
      </main>
    </div>
  );
}
