'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { escLike, fail, ok, safe, str } from '@/lib/action-utils';
import { phoneKey } from '@/lib/utils';
import type { Res } from '@/lib/types';

const adminEmail = (username: string) => `${username}@admin.zarf.app`;

/** إنشاء حساب مستفيد جديد (بريد + كلمة مرور) ثم تسجيل دخوله مباشرة */
export async function registerBorrower(fd: FormData): Promise<Res> {
  return safe(async () => {
    const name = str(fd, 'n');
    const phone = str(fd, 'ph');
    const email = str(fd, 'em').toLowerCase();
    const password = String(fd.get('p') ?? '');

    if (!name || !phone || !email) return fail('أكمل كل الحقول');
    if (!/^[^\s,()]+@[^\s,()]+\.[^\s,()]+$/.test(email)) return fail('البريد الإلكتروني غير صحيح');
    if (password.length < 6) return fail('كلمة المرور 6 أحرف على الأقل');
    if (phoneKey(phone).length < 10) return fail('رقم الموبايل غير صحيح');

    const admin = createAdminClient();
    const { data: byEmail } = await admin.from('borrowers').select('id,user_id').ilike('email', escLike(email)).limit(1);
    const { data: byPhone } = await admin.from('borrowers').select('id,user_id').eq('phone_key', phoneKey(phone)).limit(1);
    const ex = [...(byEmail || []), ...(byPhone || [])];
    if (ex && ex.length) {
      return fail(
        ex[0].user_id
          ? 'هذا الحساب مسجل بالفعل، سجّل الدخول'
          : 'بياناتك مسجلة لدينا، تواصل مع المؤسسة لتفعيل حسابك'
      );
    }

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });
    if (error || !created.user) {
      return fail(error?.message?.includes('already') ? 'هذا البريد مسجل بالفعل' : 'تعذر إنشاء الحساب');
    }
    const { error: e2 } = await admin
      .from('borrowers')
      .insert({ user_id: created.user.id, name, phone, email, provider: 'email' });
    if (e2) {
      await admin.auth.admin.deleteUser(created.user.id);
      return fail('تعذر إنشاء الحساب: ' + e2.message);
    }

    const sb = await createClient();
    const { error: e3 } = await sb.auth.signInWithPassword({ email, password });
    if (e3) return fail('تم إنشاء الحساب، سجّل الدخول من فضلك');
    return ok('تم إنشاء حسابك — أكمل بياناتك');
  });
}

/** دخول المستفيد بالبريد أو رقم الموبايل */
export async function loginBorrower(fd: FormData): Promise<Res> {
  return safe(async () => {
    const id = str(fd, 'u').toLowerCase();
    const password = String(fd.get('p') ?? '');
    if (!id || !password) return fail('أدخل بيانات الدخول');

    let email = id;
    if (!id.includes('@')) {
      const key = phoneKey(id);
      if (key.length < 10) return fail('رقم الموبايل غير صحيح');
      const admin = createAdminClient();
      const { data: b } = await admin.from('borrowers').select('user_id').eq('phone_key', key).limit(1).maybeSingle();
      if (!b) return fail('بيانات الدخول غير صحيحة');
      if (!b.user_id) return fail('حسابك غير مفعّل بعد، تواصل مع المؤسسة');
      const { data: u } = await admin.auth.admin.getUserById(b.user_id);
      if (!u?.user?.email) return fail('بيانات الدخول غير صحيحة');
      email = u.user.email;
    }

    const sb = await createClient();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error || !data.user) return fail('بيانات الدخول غير صحيحة');

    const { data: b } = await sb.from('borrowers').select('id,name').eq('user_id', data.user.id).maybeSingle();
    if (!b) {
      await sb.auth.signOut();
      return fail('هذا الحساب ليس حساب مستفيد');
    }
    return ok('أهلاً ' + b.name + ' 👋');
  });
}

/** دخول المشرف بالاسم وكلمة المرور */
export async function loginAdmin(fd: FormData): Promise<Res> {
  return safe(async () => {
    const username = str(fd, 'n').toLowerCase();
    const password = String(fd.get('p') ?? '');
    const isMail = /^[^\s,()@]+@[^\s,()@]+\.[^\s,()@]+$/.test(username);
    if ((!isMail && !/^[a-z0-9._-]{3,30}$/.test(username)) || !password) return fail('بيانات الدخول غير صحيحة');

    const sb = await createClient();
    const { data, error } = await sb.auth.signInWithPassword({ email: isMail ? username : adminEmail(username), password });
    if (error || !data.user) return fail('اسم المستخدم أو كلمة المرور غير صحيحة');

    const { data: a } = await sb.from('admins').select('username').eq('id', data.user.id).maybeSingle();
    if (!a) {
      await sb.auth.signOut();
      return fail('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    return ok('أهلاً ' + a.username);
  });
}

export async function logout(): Promise<Res> {
  const sb = await createClient();
  await sb.auth.signOut();
  return ok('تم تسجيل الخروج');
}

export async function changePassword(fd: FormData): Promise<Res> {
  return safe(async () => {
    const p = String(fd.get('p') ?? '');
    if (p.length < 6) return fail('كلمة المرور 6 أحرف على الأقل');
    const sb = await createClient();
    const { error } = await sb.auth.updateUser({ password: p });
    if (error) return fail('تعذر تغيير كلمة المرور: ' + error.message);
    return ok('تم تغيير كلمة المرور');
  });
}
