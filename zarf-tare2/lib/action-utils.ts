import { createClient } from '@/lib/supabase/server';
import type { Res } from '@/lib/types';

export const ok = (msg?: string, data?: any): Res => ({ ok: true, msg, data });
export const fail = (msg: string): Res => ({ ok: false, msg });

/** تحويل أخطاء قاعدة البيانات لرسائل عربية مفهومة */
export function friendly(e: any): string {
  const m: string = e?.message || String(e || '');
  if (m.includes('device_on_loan')) return 'الجهاز معار حاليًا، استرجعه أولًا';
  if (m.includes('renewals_one_pending_per_loan')) return 'لديك طلب تجديد قيد المراجعة بالفعل';
  if (m.includes('renewal_rejected_before')) return 'تم رفض التجديد سابقًا، برجاء تسليم الجهاز';
  if (m.includes('loan_not_active')) return 'لا توجد استعارة جارية لهذا الجهاز';
  if (m.includes('blacklisted')) return 'لا يمكن تقديم الطلب من هذا الحساب';
  if (m.includes('loans_one_active_per_device')) return 'الجهاز غير متاح (معار بالفعل)';
  if (m.includes('categories_prefix_key')) return 'رمز الكود مستخدم في قسم آخر';
  if (m.includes('devices_category_id_fkey')) return 'القسم يحتوي أجهزة — انقلها لقسم آخر أو احذفها أولًا';
  if (m.includes('loans_borrower_id_fkey')) return 'لا يمكن الحذف: للمستعير سجل استعارات';
  if (m.includes('row-level security') || m.includes('permission denied')) return 'ليس لديك صلاحية لهذا الإجراء';
  if (m.includes('NEXT_REDIRECT')) throw e;
  return 'حدث خطأ: ' + m;
}

export async function safe(fn: () => Promise<Res>): Promise<Res> {
  try {
    return await fn();
  } catch (e: any) {
    if (String(e?.message).includes('NEXT_REDIRECT')) throw e;
    return fail(friendly(e));
  }
}

/** يتأكد أن المستدعي مشرف، ويرجع عميل Supabase بصلاحياته */
export async function adminCtx() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) throw new Error('يلزم تسجيل الدخول');
  const { data: admin } = await sb.from('admins').select('username,is_main').eq('id', user.id).maybeSingle();
  if (!admin) throw new Error('permission denied');
  return { sb, user, admin: admin as { username: string; is_main: boolean } };
}

/** يرجع المستفيد الحالي */
export async function borrowerCtx() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) throw new Error('يلزم تسجيل الدخول');
  const { data: b } = await sb.from('borrowers').select('*').eq('user_id', user.id).maybeSingle();
  if (!b) throw new Error('permission denied');
  return { sb, user, borrower: b };
}

/** تهريب رموز LIKE عشان _ و % ما يتعاملوش كـ wildcard */
export const escLike = (v: string) => v.replace(/[\\%_]/g, '\\$&');

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
export const num = (fd: FormData, k: string, d = 0) => {
  const v = Number(fd.get(k));
  return Number.isFinite(v) && fd.get(k) !== null && fd.get(k) !== '' ? v : d;
};
export const dateOrNull = (fd: FormData, k: string) => str(fd, k) || null;

/** رفع صور (بعد تصغيرها في المتصفح) إلى bucket وإرجاع المسارات */
export async function uploadImages(
  sb: Awaited<ReturnType<typeof createClient>>,
  bucket: string,
  folder: string,
  files: File[]
) {
  const paths: string[] = [];
  for (const f of files) {
    if (!f || !f.size) continue;
    if (!f.type.startsWith('image/')) throw new Error('الملف المرفوع ليس صورة');
    if (f.size > 5 * 1024 * 1024) throw new Error('حجم الصورة أكبر من 5 ميجا');
    const ext = f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${folder ? folder + '/' : ''}${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from(bucket).upload(path, f, { contentType: f.type, upsert: false });
    if (error) throw error;
    paths.push(path);
  }
  return paths;
}
