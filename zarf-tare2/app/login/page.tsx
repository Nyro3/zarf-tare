import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/auth';
import { LoginForm } from '@/components/AuthForms';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const v = await getViewer();
  if (v?.kind === 'admin') redirect('/admin');
  if (v?.kind === 'borrower') redirect('/portal');
  const { error } = await searchParams;
  const wa = process.env.NEXT_PUBLIC_WHATSAPP || '01228489636';
  return (
    <div className="shell">
      <TopBar subtitle="خدمة طبية — مؤسسة أصدقاء الملائكة" />
      <main className="page">
        <LoginForm whatsapp={wa} error={error} />
      </main>
    </div>
  );
}
