'use server';

import { revalidatePath } from 'next/cache';
import { borrowerCtx, dateOrNull, fail, ok, safe, str, uploadImages } from '@/lib/action-utils';
import { createClient } from '@/lib/supabase/server';
import { fmtDate, today } from '@/lib/utils';
import type { Res } from '@/lib/types';
import { requireBorrower } from '../auth';

/** حفظ بيانات المستفيد (تلقائي أثناء الكتابة أو بزر الحفظ) */
export async function saveProfile(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb, borrower } = await borrowerCtx();
    const name = str(fd, 'n');
    const patch: Record<string, any> = {
      phone: str(fd, 'ph'),
      national_id: str(fd, 'nid').replace(/\D/g, '').slice(0, 14),
      birth_date: dateOrNull(fd, 'bd'),
      address: str(fd, 'ad'),
      job: str(fd, 'job'),
      family_size: fd.get('fam') ? Math.max(0, Math.floor(Number(fd.get('fam')) || 0)) : null,
      health: str(fd, 'health'),
    };
    if (name) patch.name = name;
    const { error } = await sb.from('borrowers').update(patch).eq('id', borrower.id);
    if (error) throw error;
    return ok('تم حفظ بياناتك');
  });
}

/** رفع صور البطاقة والأوراق (بحد أقصى 8 صور) */
export async function uploadMyDocs(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb, borrower } = await borrowerCtx();
    const files = fd.getAll('docs').filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return fail('اختر صورة أولًا');
    const room = 8 - (borrower.doc_paths?.length || 0);
    if (room <= 0) return fail('وصلت للحد الأقصى (8 صور)');
    const paths = await uploadImages(sb, 'borrower-docs', borrower.id, files.slice(0, Math.min(4, room)));
    const { error } = await sb
      .from('borrowers')
      .update({ doc_paths: [...(borrower.doc_paths || []), ...paths] })
      .eq('id', borrower.id);
    if (error) throw error;
    revalidatePath('/portal', 'layout');
    return ok('تم رفع الأوراق');
  });
}

export async function deleteMyDoc(path: string): Promise<Res> {
  return safe(async () => {
    const { sb, borrower } = await borrowerCtx();
    if (!(borrower.doc_paths || []).includes(path)) return fail('الملف غير موجود');
    await sb.storage.from('borrower-docs').remove([path]);
    const { error } = await sb
      .from('borrowers')
      .update({ doc_paths: borrower.doc_paths.filter((p: string) => p !== path) })
      .eq('id', borrower.id);
    if (error) throw error;
    revalidatePath('/portal', 'layout');
    return ok('تم حذف الصورة');
  });
}

/** تقديم طلب استعارة */
export async function submitRequest(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb, borrower } = await borrowerCtx();
    if (borrower.blacklist_reason) return fail('لا يمكن تقديم الطلب من هذا الحساب حاليًا');
    if (!borrower.name || !borrower.phone || !borrower.national_id)
      return fail('يلزم استكمال بياناتك (الاسم، الموبايل، الرقم القومي) قبل تقديم الطلب');

    const { data: st } = await sb.from('settings').select('loan_days,whatsapp').eq('id', 1).single();
    const maxDays = st?.loan_days ?? 30;
    const type = str(fd, 't');
    const reason = str(fd, 'y');
    if (!type || !reason) return fail('اكتب سبب الاستعارة');
    if (!fd.get('ag')) return fail('يلزم الموافقة على شروط الاستعارة');
    const days = Math.min(Math.max(1, Math.floor(Number(fd.get('d')) || maxDays)), maxDays);
    const when = str(fd, 'w') || null;
    if (when && when < today()) return fail('موعد الاستلام لا يمكن أن يكون في الماضي');

    const { error } = await sb
      .from('requests')
      .insert({ borrower_id: borrower.id, device_type: type, desired_date: when, days, reason });
    if (error) throw error;

    const wa = `طلب استعارة جهاز — خدمة ظرف طارئ\nالاسم: ${borrower.name}\nالموبايل: ${borrower.phone}\nالرقم القومي: ${borrower.national_id}\nالجهاز: ${type}\nموعد الاستلام: ${when ? fmtDate(when) : '-'}\nالمدة: ${days} يوم\nالسبب: ${reason}`;
    revalidatePath('/portal', 'layout');
    return ok('تم حفظ طلبك ✅', { wa });
  });
}

export async function cancelRequest(id: string): Promise<Res> {
  return safe(async () => {
    const sb = await createClient();
    const { data, error } = await sb.from('requests').delete().eq('id', id).eq('status', 'new').select('id');
    if (error) throw error;
    if (!data?.length) return fail('لا يمكن إلغاء هذا الطلب');
    revalidatePath('/portal', 'layout');
    return ok('تم إلغاء الطلب');
  });
}

/** روابط مؤقتة لعرض صور الأوراق (للمستفيد صاحبها أو المشرف) */
export async function getDocUrls(borrowerId: string): Promise<Res> {
  return safe(async () => {
    const sb = await createClient();
    const { data: b, error } = await sb.from('borrowers').select('doc_paths').eq('id', borrowerId).maybeSingle();
    if (error) throw error;
    const paths: string[] = b?.doc_paths || [];
    if (!paths.length) return ok(undefined, { urls: [] });
    const { data } = await sb.storage.from('borrower-docs').createSignedUrls(paths, 600);
    return ok(undefined, { urls: (data || []).map((x) => ({ path: x.path, url: x.signedUrl })) });
  });
}

export async function requestRenewal(loanId: string): Promise<Res> {
  const { borrower } = await requireBorrower();
  const sb = await createClient();

  const { data: loan } = await sb
    .from('loans')
    .select('id')
    .eq('id', loanId)
    .eq('borrower_id', borrower.id)
    .is('returned_at', null)
    .maybeSingle();
  if (!loan) return { ok: false, msg: 'لم يتم العثور على هذه الاستعارة' };

  const { data: open } = await sb
    .from('renewal_requests')
    .select('id')
    .eq('loan_id', loanId)
    .eq('status', 'new')
    .limit(1);
  if (open?.length) return { ok: false, msg: 'لديك طلب تجديد قيد المراجعة بالفعل' };

  const { error } = await sb
    .from('renewal_requests')
    .insert({ loan_id: loanId, borrower_id: borrower.id, status: 'new' });
  if (error) return { ok: false, msg: 'تعذر إرسال طلب التجديد' };

  revalidatePath('/portal/my');
  return { ok: true, msg: 'تم إرسال طلب التجديد، سنراجعه قريبًا' };
}