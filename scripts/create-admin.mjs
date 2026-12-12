// إنشاء مشرف (الأول يكون "أساسي"):
//   npm run create-admin -- angel كلمة_المرور_القوية
// يحتاج ملف .env.local فيه NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY
import { createClient } from '@supabase/supabase-js';

const [username, password] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('❌ ضع NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY في .env.local');
  process.exit(1);
}
if (!username || !password) {
  console.error('الاستخدام: npm run create-admin -- <username> <password>');
  process.exit(1);
}
const isMail = /^[^\s,()@]+@[^\s,()@]+\.[^\s,()@]+$/.test(username);
if (!isMail && !/^[a-z0-9._-]{3,30}$/.test(username)) {
  console.error('❌ اكتب بريدًا إلكترونيًا أو اسم مستخدم إنجليزي (3 إلى 30)');
  process.exit(1);
}
if (password.length < 8) {
  console.error('❌ كلمة المرور 8 أحرف على الأقل');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const email = isMail ? username.toLowerCase() : `${username}@admin.zarf.app`;

const { count } = await sb.from('admins').select('*', { count: 'exact', head: true });
const { data, error } = await sb.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { role: 'admin' },
});
if (error) {
  console.error('❌', error.message);
  process.exit(1);
}
const { error: e2 } = await sb
  .from('admins')
  .insert({ id: data.user.id, username, is_main: !count });
if (e2) {
  await sb.auth.admin.deleteUser(data.user.id);
  console.error('❌', e2.message);
  process.exit(1);
}
console.log(`✅ تم إنشاء المشرف "${username}"${!count ? ' (أساسي)' : ''} — ادخل من /admin/login`);
