import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Borrower } from '@/lib/types';

export type Viewer =
  | { kind: 'admin'; userId: string; username: string; isMain: boolean }
  | { kind: 'borrower'; userId: string; borrower: Borrower }
  | null;

/** من هو المستخدم الحالي؟ (مشرف / مستفيد / زائر) — مخزّن لكل طلب */
export const getViewer = cache(async (): Promise<Viewer> => {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;

  const { data: admin } = await sb.from('admins').select('username,is_main').eq('id', user.id).maybeSingle();
  if (admin) return { kind: 'admin', userId: user.id, username: admin.username, isMain: admin.is_main };

  const { data: borrower } = await sb.from('borrowers').select('*').eq('user_id', user.id).maybeSingle();
  if (borrower) return { kind: 'borrower', userId: user.id, borrower: borrower as Borrower };
  return null;
});

export async function requireAdmin() {
  const v = await getViewer();
  if (!v) redirect('/admin/login');
  if (v.kind !== 'admin') redirect('/portal');
  return v;
}

export async function requireBorrower() {
  const v = await getViewer();
  if (!v) redirect('/login');
  if (v.kind !== 'borrower') redirect('/admin');
  return v;
}
