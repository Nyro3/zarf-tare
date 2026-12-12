'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ActionForm, Field, Modal, useToast } from '@/components/ui';
import { loginAdmin, loginBorrower, registerBorrower } from '@/lib/actions/auth';
import { createClient } from '@/lib/supabase/client';
import { waLink } from '@/lib/utils';

function Social() {
  const toast = useToast();
  async function go(provider: 'google' | 'facebook') {
    const sb = createClient();
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (error) toast('هذه الطريقة غير مفعّلة بعد. أنشئ حسابًا بالبريد الإلكتروني وكلمة المرور.');
  }
  return (
    <>
      <div className="sep">أو</div>
      <div className="soc">
        <button type="button" onClick={() => go('google')}>🔵 Google</button>
        <button type="button" onClick={() => go('facebook')}>🔷 Facebook</button>
      </div>
    </>
  );
}

const ERRORS: Record<string, string> = {
  oauth: 'تعذر الدخول، حاول مرة أخرى',
  noemail: 'لم يصلنا بريد إلكتروني من الحساب',
  exists: 'هذا البريد مسجل بطريقة دخول أخرى، سجّل الدخول بالبريد وكلمة المرور',
};

export function LoginForm({ whatsapp, error }: { whatsapp: string; error?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [forgot, setForgot] = useState(false);
  const [fid, setFid] = useState('');

  useEffect(() => {
    if (error && ERRORS[error]) toast(ERRORS[error]);
  }, [error, toast]);

  return (
    <div className="c" style={{ maxWidth: 420, margin: '10px auto' }}>
      <div className="ctr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" width={80} height={76} style={{ borderRadius: '50%' }} alt="" />
        <h2>تسجيل دخول المستفيد</h2>
      </div>
      <ActionForm
        action={loginBorrower}
        onDone={() => {
          router.push('/portal');
          router.refresh();
        }}
      >
        <Field label="البريد الإلكتروني أو رقم الموبايل" name="u" required autoComplete="username" dir="ltr" />
        <Field label="كلمة المرور" name="p" type="password" required autoComplete="current-password" />
        <button className="g" style={{ width: '100%', marginTop: 12 }}>تسجيل الدخول</button>
      </ActionForm>
      <button type="button" className="l" style={{ width: '100%', marginTop: 8 }} onClick={() => setForgot(true)}>
        🔑 نسيت كلمة المرور؟
      </button>
      <Social />
      <div className="row" style={{ marginTop: 12 }}>
        <Link href="/register" className="b l sp ctr">إنشاء حساب</Link>
        <Link href="/" className="b l sp ctr">رجوع</Link>
      </div>

      <Modal open={forgot} onClose={() => setForgot(false)}>
        <h2>🔑 استعادة كلمة المرور</h2>
        <p>اكتب بريدك الإلكتروني أو رقم موبايلك، وأرسل الطلب للمؤسسة عبر واتساب وسنرسل لك كلمة مرور مؤقتة.</p>
        <label>البريد الإلكتروني أو الموبايل</label>
        <input value={fid} onChange={(e) => setFid(e.target.value)} dir="ltr" />
        <div className="row" style={{ marginTop: 12 }}>
          <a
            className="b w"
            href={waLink(whatsapp, `طلب استعادة كلمة المرور — ظرف طارئ\nالبريد/الموبايل: ${fid}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            إرسال عبر واتساب
          </a>
          <button type="button" className="l" onClick={() => setForgot(false)}>إغلاق</button>
        </div>
      </Modal>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  return (
    <div className="c" style={{ maxWidth: 420, margin: '10px auto' }}>
      <div className="ctr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" width={80} height={76} style={{ borderRadius: '50%' }} alt="" />
        <h2>إنشاء حساب مستفيد</h2>
      </div>
      <ActionForm
        action={registerBorrower}
        onDone={() => {
          router.push('/portal/profile');
          router.refresh();
        }}
      >
        <Field label="الاسم الكامل" name="n" required />
        <Field label="رقم الموبايل" name="ph" type="tel" required dir="ltr" />
        <Field label="البريد الإلكتروني" name="em" type="email" required dir="ltr" autoComplete="email" />
        <Field label="كلمة المرور (٦ أحرف على الأقل)" name="p" type="password" required minLength={6} autoComplete="new-password" />
        <button className="g" style={{ width: '100%', marginTop: 12 }}>إنشاء الحساب</button>
      </ActionForm>
      <Social />
      <div className="row" style={{ marginTop: 12 }}>
        <Link href="/login" className="b l sp ctr">لدي حساب</Link>
        <Link href="/" className="b l sp ctr">رجوع</Link>
      </div>
    </div>
  );
}

export function AdminLoginForm() {
  const router = useRouter();
  return (
    <div className="c" style={{ maxWidth: 380, margin: '10px auto' }}>
      <div className="ctr">
        <div style={{ fontSize: '2.6rem' }}>🔐</div>
        <h2>دخول المشرفين</h2>
        <small style={{ color: 'var(--mu)' }}>هذه الصفحة للمشرفين فقط</small>
      </div>
      <ActionForm
        action={loginAdmin}
        onDone={() => {
          router.push('/admin');
          router.refresh();
        }}
      >
        <Field label="البريد الإلكتروني أو اسم المستخدم" name="n" required autoComplete="username" autoCapitalize="off" dir="ltr" />
        <Field label="كلمة المرور" name="p" type="password" required autoComplete="current-password" />
        <button style={{ width: '100%', marginTop: 12 }}>دخول</button>
      </ActionForm>
      <Link href="/" className="b l ctr" style={{ width: '100%', marginTop: 8 }}>رجوع</Link>
    </div>
  );
}
