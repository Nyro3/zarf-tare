'use client';

import { useState } from 'react';
import { ActionForm, Field, useRun, useToast } from '@/components/ui';
import { addAdmin, exportBackup, removeAdmin, saveSettings } from '@/lib/actions/admin';
import type { Settings } from '@/lib/types';

type A = { id: string; username: string; is_main: boolean };

export default function SettingsView({ settings, admins, myId }: { settings: Settings; admins: A[]; myId: string }) {
  const { run, pending } = useRun();
  const toast = useToast();
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'default');

  async function notif() {
    if (typeof Notification === 'undefined') return toast('المتصفح لا يدعم الإشعارات');
    const p = await Notification.requestPermission();
    setPerm(p);
    toast(p === 'granted' ? 'تم تفعيل الإشعارات 🔔' : 'لم يتم السماح بالإشعارات');
  }

  return (
    <>
      <h2>⚙️ إعدادات الخدمة</h2>
      <div className="c">
        <ActionForm action={saveSettings}>
          <Field label="مدة الاستعارة الافتراضية (أيام)" name="days" type="number" value={settings.loan_days} min={1} />
          <Field label="مدة التجديد (أيام)" name="ren" type="number" value={settings.renew_days} min={1} />
          <Field label="رقم واتساب المؤسسة" name="wa" type="tel" value={settings.whatsapp} dir="ltr" />
          <Field label="شروط الاستعارة (كل شرط في سطر)" name="terms" type="textarea" value={settings.terms.join('\n')} rows={8} />
          <button className="g" style={{ marginTop: 10 }}>حفظ الإعدادات</button>
        </ActionForm>
      </div>

      <h2>🔔 الإشعارات</h2>
      <div className="c">
        <p>تنبيه لحظي عند وصول طلب استعارة جديد أثناء فتح التطبيق، وعدد الطلبات على أيقونة التطبيق عند تثبيته.</p>
        <button onClick={notif} disabled={perm === 'granted'}>{perm === 'granted' ? 'الإشعارات مفعّلة ✓' : 'تفعيل الإشعارات'}</button>
      </div>

      <h2>👤 المشرفون</h2>
      {admins.map((a) => (
        <div className="c row" key={a.id}>
          <b className="sp">{a.username} {a.is_main && <i className="t ok">أساسي</i>}</b>
          {!a.is_main && a.id !== myId && (
            <button className="r" disabled={pending} onClick={() => confirm(`حذف المشرف ${a.username}؟`) && run(() => removeAdmin(a.id))}>حذف</button>
          )}
        </div>
      ))}
      <div className="c">
        <b>إضافة مشرف</b>
        <ActionForm action={addAdmin} reset>
          <Field label="اسم المستخدم (إنجليزي)" name="n" required dir="ltr" autoCapitalize="off" />
          <Field label="كلمة المرور (٨ أحرف على الأقل)" name="p" type="password" required minLength={8} autoComplete="new-password" />
          <button className="g" style={{ marginTop: 10 }}>إضافة</button>
        </ActionForm>
      </div>

      <h2>💾 نسخة احتياطية</h2>
      <div className="c">
        <p>تنزيل كل البيانات كملف JSON (بدون الصور). بياناتك محفوظة أصلًا على Supabase، وهذه نسخة إضافية.</p>
        <button
          disabled={pending}
          onClick={() =>
            run(exportBackup, (r) => {
              const blob = new Blob([r.data.json], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `zarf-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
            })
          }
        >
          ⬇️ تنزيل نسخة احتياطية
        </button>
      </div>
    </>
  );
}
