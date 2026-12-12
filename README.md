# ظرف طارئ — Next.js + Supabase

نظام إعارة الأجهزة الطبية لمؤسسة أصدقاء الملائكة (Next.js 15 App Router + Supabase Auth/Postgres/Storage/Realtime).

## التشغيل (٥ خطوات)

1. **Supabase**: أنشئ مشروعًا جديدًا. من *SQL Editor* شغّل بالترتيب:
   `supabase/migrations/0001_init.sql` ثم (اختياري) `supabase/seed.sql`.
2. **المفاتيح**: انسخ `.env.example` إلى `.env.local` واملأه من *Project Settings → API*
   (`SUPABASE_SERVICE_ROLE_KEY` سري: للسيرفر فقط).
3. **التسطيب**: `npm install`
4. **أول مشرف**: `npm run create-admin -- angel كلمة_مرور_قوية` (اسم إنجليزي صغير، كلمة المرور ٨+ أحرف)
5. **تشغيل**: `npm run dev` ثم افتح `http://localhost:3000` — المشرفون من `/admin/login`.

## النشر (Vercel)
ارفع المشروع على GitHub، استورده في Vercel، وضع نفس متغيرات `.env.local` في *Environment Variables*، وغيّر `NEXT_PUBLIC_SITE_URL` لرابط الموقع.

## دخول Google / Facebook (اختياري)
فعّلهما من Supabase → Authentication → Providers، وأضف `https://رابط-موقعك/auth/callback` في Redirect URLs.

## ملاحظات
- كل الصلاحيات مفروضة في قاعدة البيانات (RLS): المستفيد يرى بياناته فقط، والمشرف يرى كل شيء.
- أوراق المستعيرين في bucket خاص `borrower-docs`، وصور الأجهزة في `device-images` العام.
- المشرفون يدخلون باسم مستخدم (يُحوّل داخليًا لبريد `اسم@admin.zarf.app`).
- الدخول البيومتري المحلي واستيراد النسخة القديمة لم يُنقلا (غير مناسبين لنظام حسابات حقيقي)؛ البديل: نسخة احتياطية JSON من الإعدادات.
