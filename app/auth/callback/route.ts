import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { escLike } from '@/lib/action-utils';

/** رجوع الدخول بجوجل / فيسبوك: ننشئ ملف مستفيد لو مش موجود، أو نربطه بملف أدخله المشرف بنفس البريد */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const fail = NextResponse.redirect(`${origin}/login?error=oauth`);
  if (!code) return fail;

  const sb = await createClient();
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return fail;

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user || !user.email) {
    await sb.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=noemail`);
  }

  const admin = createAdminClient();
  const { data: mine } = await admin.from('borrowers').select('id').eq('user_id', user.id).maybeSingle();
  if (mine) return NextResponse.redirect(`${origin}/portal`);

  const provider = (user.app_metadata?.provider as string) || 'google';
  const email = user.email.toLowerCase();
  const { data: existing } = await admin
    .from('borrowers')
    .select('id,user_id')
    .ilike('email', escLike(email))
    .maybeSingle();

  if (existing && !existing.user_id) {
    await admin.from('borrowers').update({ user_id: user.id, provider }).eq('id', existing.id);
    return NextResponse.redirect(`${origin}/portal`);
  }
  if (existing) {
    await sb.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=exists`);
  }

  const name = (user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0]) as string;
  await admin.from('borrowers').insert({ user_id: user.id, name, email, provider });
  return NextResponse.redirect(`${origin}/portal/profile`);
}
