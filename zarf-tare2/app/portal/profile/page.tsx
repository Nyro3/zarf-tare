import { requireBorrower } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { DocsManager, PasswordForm, ProfileForm } from '@/components/portal';
import { profilePct } from '@/lib/utils';

export default async function PortalProfile() {
  const { borrower: b } = await requireBorrower();
  const sb = await createClient();
  let docs: { path: string; url: string }[] = [];
  if (b.doc_paths?.length) {
    const { data } = await sb.storage.from('borrower-docs').createSignedUrls(b.doc_paths, 3600);
    docs = (data || []).filter((x) => x.signedUrl).map((x) => ({ path: x.path as string, url: x.signedUrl }));
  }
  const pct = profilePct(b);
  return (
    <main className="page">
      <div className="c">
        <b>بياناتي الشخصية</b>
        <div className="bar"><i style={{ width: pct + '%' }} /></div>
        <small>اكتمال البيانات {pct}%</small>
        <ProfileForm b={b} />
      </div>
      <div className="c">
        <b>صور الأوراق (البطاقة وغيرها)</b>
        <DocsManager docs={docs} />
      </div>
      <div className="c">
        <b>🔒 تغيير كلمة المرور</b>
        <PasswordForm />
      </div>
    </main>
  );
}
