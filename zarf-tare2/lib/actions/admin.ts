'use server';

import { randomInt } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { adminCtx, dateOrNull, fail, ok, safe, num, str, uploadImages } from '@/lib/action-utils';
import { createAdminClient } from '@/lib/supabase/admin';
import { addDays, diffDays, phoneKey, today } from '@/lib/utils';
import type { Res } from '@/lib/types';
import { requireAdmin } from '../auth';
import { createClient } from '../supabase/client';

const done = (msg: string, data?: any): Res => {
  revalidatePath('/admin', 'layout');
  return ok(msg, data);
};

const CONDS = ['new', 'used', 'maintenance', 'scrapped'];

/* =====================================================================
   الأقسام
   ===================================================================== */
export async function saveCategory(id: string | null, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const name = str(fd, 'n');
    if (!name) return fail('اكتب اسم القسم');
    const icon = str(fd, 'i') || '📦';
    let prefix = str(fd, 'p').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);

    if (!prefix) {
      const { data: all } = await sb.from('categories').select('prefix');
      const used = new Set((all || []).map((c: any) => c.prefix));
      let i = (all?.length || 0) + 1;
      while (used.has('C' + i)) i++;
      prefix = 'C' + i;
    }
    if (id) {
      const { error } = await sb.from('categories').update({ name, icon, prefix }).eq('id', id);
      if (error) throw error;
      return done('تم حفظ القسم');
    }
    const { error } = await sb.from('categories').insert({ name, icon, prefix });
    if (error) throw error;
    return done('تمت إضافة القسم');
  });
}

export async function deleteCategory(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { count } = await sb.from('devices').select('id', { count: 'exact', head: true }).eq('category_id', id);
    if (count) return fail(`القسم يحتوي ${count} جهاز — انقلها لقسم آخر أو احذفها أولًا`);
    const { error } = await sb.from('categories').delete().eq('id', id);
    if (error) throw error;
    return done('تم حذف القسم');
  });
}

/* =====================================================================
   الأجهزة
   ===================================================================== */
export async function createDevice(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const name = str(fd, 'n');
    const category_id = str(fd, 'c');
    if (!name || !category_id) return fail('اكتب اسم الجهاز واختر القسم');
    const qty = Math.min(Math.max(1, Math.floor(num(fd, 'q', 1))), 50);
    const condition = CONDS.includes(str(fd, 's')) ? str(fd, 's') : 'new';
    const deposit = Math.max(0, num(fd, 'dep', 0));
    const file = fd.get('img');
    const [image_path] = file instanceof File && file.size ? await uploadImages(sb, 'device-images', '', [file]) : [null];

    const rows = Array.from({ length: qty }, () => ({
      name,
      category_id,
      icon: str(fd, 'ic') || null,
      image_path: image_path || null,
      condition,
      deposit,
    }));
    const { error } = await sb.from('devices').insert(rows);
    if (error) throw error;
    return done(qty > 1 ? `تمت إضافة ${qty} وحدة وتكويدها` : 'تمت الإضافة والتكويد');
  });
}

export async function updateDevice(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const patch: Record<string, any> = {
      name: str(fd, 'n') || undefined,
      category_id: str(fd, 'c') || undefined,
      icon: str(fd, 'ic') || null,
      condition: CONDS.includes(str(fd, 'cond')) ? str(fd, 'cond') : undefined,
      deposit: Math.max(0, num(fd, 'dep', 0)),
    };
    const file = fd.get('img');
    if (file instanceof File && file.size) {
      const [p] = await uploadImages(sb, 'device-images', '', [file]);
      patch.image_path = p;
    }
    Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
    const { error } = await sb.from('devices').update(patch).eq('id', id);
    if (error) throw error;
    return done('تم حفظ تعديلات الجهاز');
  });
}

export async function duplicateDevice(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { data: d, error } = await sb.from('devices').select('*').eq('id', id).single();
    if (error) throw error;
    const { error: e2 } = await sb.from('devices').insert({
      name: d.name,
      category_id: d.category_id,
      icon: d.icon,
      image_path: d.image_path,
      condition: 'new',
      deposit: d.deposit,
    });
    if (e2) throw e2;
    return done('تمت إضافة وحدة جديدة بكود جديد');
  });
}

export async function deleteDevice(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { error } = await sb.from('devices').delete().eq('id', id);
    if (error) throw error;
    return done('تم حذف الجهاز');
  });
}

export async function deleteScrappedDevices(): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { error } = await sb.from('devices').delete().eq('condition', 'scrapped');
    if (error) throw error;
    return done('تم حذف الأجهزة المُكهّنة');
  });
}

/** تعديل نوع كامل (كل الوحدات بنفس الاسم) */
export async function updateDeviceType(oldName: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const patch: Record<string, any> = {
      deposit: Math.max(0, num(fd, 'dep', 0)),
    };
    if (str(fd, 'n')) patch.name = str(fd, 'n');
    if (str(fd, 'c')) patch.category_id = str(fd, 'c');
    if (str(fd, 'ic')) patch.icon = str(fd, 'ic');
    const { error } = await sb.from('devices').update(patch).eq('name', oldName);
    if (error) throw error;
    return done('تم تحديث كل وحدات هذا النوع');
  });
}

/* =====================================================================
   المستعيرون
   ===================================================================== */
function borrowerFields(fd: FormData) {
  return {
    name: str(fd, 'n'),
    phone: str(fd, 'ph'),
    email: str(fd, 'em').toLowerCase(),
    national_id: str(fd, 'nid').replace(/\D/g, '').slice(0, 14),
    birth_date: dateOrNull(fd, 'bd'),
    address: str(fd, 'ad'),
    job: str(fd, 'job'),
    family_size: fd.get('fam') ? Math.max(0, Math.floor(Number(fd.get('fam')) || 0)) : null,
    health: str(fd, 'health'),
  };
}

export async function createBorrower(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const f = borrowerFields(fd);
    if (!f.name || !f.phone) return fail('الاسم ورقم الموبايل مطلوبان');
    const { data: dup } = await sb.from('borrowers').select('id,name').eq('phone_key', phoneKey(f.phone)).limit(1);
    if (dup?.length) return fail(`رقم الموبايل مسجل باسم ${dup[0].name}`);

    const { data: b, error } = await sb.from('borrowers').insert(f).select('id').single();
    if (error) throw error;

    const files = fd.getAll('docs').filter((x): x is File => x instanceof File && x.size > 0).slice(0, 4);
    if (files.length) {
      const paths = await uploadImages(sb, 'borrower-docs', b.id, files);
      await sb.from('borrowers').update({ doc_paths: paths }).eq('id', b.id);
    }
    return done('تم تسجيل المستعير');
  });
}

export async function updateBorrower(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const f = borrowerFields(fd);
    if (!f.name || !f.phone) return fail('الاسم ورقم الموبايل مطلوبان');
    const { error } = await sb.from('borrowers').update(f).eq('id', id);
    if (error) throw error;

    const files = fd.getAll('docs').filter((x): x is File => x instanceof File && x.size > 0).slice(0, 4);
    if (files.length) {
      const { data: cur } = await sb.from('borrowers').select('doc_paths').eq('id', id).single();
      const paths = await uploadImages(sb, 'borrower-docs', id, files);
      await sb.from('borrowers').update({ doc_paths: [...(cur?.doc_paths || []), ...paths] }).eq('id', id);
    }
    return done('تم الحفظ');
  });
}

export async function setBlacklist(id: string, reason: string | null): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    if (reason !== null && !reason.trim()) return fail('اكتب سبب الرفض');
    const { error } = await sb
      .from('borrowers')
      .update({ blacklist_reason: reason === null ? null : reason.trim() })
      .eq('id', id);
    if (error) throw error;
    return done(reason === null ? 'تم رفع الرفض' : 'تمت الإضافة للقائمة السوداء');
  });
}

/** كلمة مرور مؤقتة للمستفيد (ينشئ له حسابًا لو ملوش حساب) */
export async function setTempPassword(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { data: b, error } = await sb.from('borrowers').select('*').eq('id', id).single();
    if (error) throw error;
    const pw = String(randomInt(100000, 1000000));
    const svc = createAdminClient();

    if (b.user_id) {
      const { error: e } = await svc.auth.admin.updateUserById(b.user_id, { password: pw });
      if (e) return fail('تعذر تعيين كلمة المرور: ' + e.message);
    } else {
      const key = phoneKey(b.phone);
      const email = b.email || (key ? `p${key}@phone.zarf.app` : '');
      if (!email) return fail('لا يوجد بريد أو موبايل للمستعير');
      const { data: u, error: e } = await svc.auth.admin.createUser({
        email,
        password: pw,
        email_confirm: true,
        user_metadata: { name: b.name },
      });
      if (e || !u.user) return fail('تعذر إنشاء الحساب: ' + (e?.message || ''));
      const { error: e2 } = await svc.from('borrowers').update({ user_id: u.user.id, provider: b.provider || 'email' }).eq('id', id);
      if (e2) {
        await svc.auth.admin.deleteUser(u.user.id);
        return fail('تعذر ربط الحساب');
      }
    }
    return done('تم تعيين كلمة المرور المؤقتة', { pw, name: b.name, phone: b.phone, email: b.email });
  });
}

/* =====================================================================
   الاستعارات
   ===================================================================== */
export async function createLoan(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb, admin } = await adminCtx();
    const bRaw = str(fd, 'b');
    const code = bRaw.split(' · ')[0].trim();
    if (!code) return fail('اختر المستعير');
    let { data: bs } = await sb.from('borrowers').select('id,name,blacklist_reason').eq('code', code).limit(2);
    if (!bs?.length) ({ data: bs } = await sb.from('borrowers').select('id,name,blacklist_reason').eq('name', code).limit(2));
    if (!bs?.length) return fail('المستعير غير مسجل، سجّله أولًا');
    if (bs.length > 1) return fail('الاسم مكرر، اختر المستعير بالكود');
    const b = bs[0];
    if (b.blacklist_reason) return fail('مرفوض: المستعير في القائمة السوداء');

    const deviceId = str(fd, 'd');
    const { data: d } = await sb.from('devices').select('id,condition').eq('id', deviceId).maybeSingle();
    if (!d || !['new', 'used'].includes(d.condition)) return fail('الجهاز غير متاح');

    const { data: st } = await sb.from('settings').select('loan_days').eq('id', 1).single();
    const days = Math.max(1, Math.floor(num(fd, 'n', st?.loan_days ?? 30)));
    const start = today();

    const { error } = await sb.from('loans').insert({
      device_id: deviceId,
      borrower_id: b.id,
      start_date: start,
      days,
      due_date: addDays(start, days),
      deposit: Math.max(0, num(fd, 'p', 0)),
      reason: str(fd, 'w'),
      accessories: str(fd, 'acc'),
      patient_name: str(fd, 'pn'),
      patient_age: str(fd, 'pa'),
      patient_phone: str(fd, 'pp'),
      device_condition: str(fd, 'dcn') || 'جيدة',
      reviewer: str(fd, 'rv'),
      guarantor_name: str(fd, 'g'),
      guarantor_phone: str(fd, 'gp'),
      guarantor_nid: str(fd, 'gn'),
      created_by: admin.username,
    });
    if (error) throw error;

    const reqId = str(fd, 'req');
    if (reqId) await sb.from('requests').update({ status: 'accepted' }).eq('id', reqId);
    return done('تم تسجيل الاستعارة');
  });
}

export async function renewLoan(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const n = Math.max(1, Math.floor(num(fd, 'n', 7)));
    const { data: l, error } = await sb.from('loans').select('due_date,days,renewals,returned_at').eq('id', id).single();
    if (error) throw error;
    if (l.returned_at) return fail('الاستعارة مُعادة بالفعل');
    const { error: e2 } = await sb
      .from('loans')
      .update({ due_date: addDays(l.due_date, n), days: l.days + n, renewals: l.renewals + 1 })
      .eq('id', id);
    if (e2) throw e2;
    return done(`تم التجديد ${n} يوم إضافية`);
  });
}

export async function returnLoan(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { data: l, error } = await sb.from('loans').select('*').eq('id', id).single();
    if (error) throw error;
    if (l.returned_at) return fail('الاستعارة مُعادة بالفعل');

    const dep = +l.deposit;
    const o = str(fd, 'o');
    let rf = Math.max(0, num(fd, 'rf', 0));
    let dn = Math.max(0, num(fd, 'dn', 0));
    if (o === 'full') { rf = dep; dn = 0; }
    else if (o === 'don') { rf = 0; dn = dep; }
    else if (o === 'ded') { rf = 0; dn = 0; }
    else { rf = Math.min(rf, dep); dn = Math.min(dn, dep - rf); }

    const cond = CONDS.includes(str(fd, 'c')) ? str(fd, 'c') : 'used';
    const { error: e2 } = await sb
      .from('loans')
      .update({
        returned_at: today(),
        return_condition: cond,
        return_outcome: ['full', 'don', 'ded', 'part'].includes(o) ? o : 'full',
        refunded: rf,
        donated: dn,
        deducted: dep - rf - dn,
        return_notes: str(fd, 'w'),
        returned_late: today() > l.due_date,
      })
      .eq('id', id);
    if (e2) throw e2;
    if (l.device_id) await sb.from('devices').update({ condition: cond }).eq('id', l.device_id);
    return done('تمت الاستعادة');
  });
}

export async function editLoan(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const start = str(fd, 'start');
    const due = str(fd, 'due');
    if (!start || !due) return fail('التواريخ مطلوبة');
    const { error } = await sb
      .from('loans')
      .update({
        start_date: start,
        due_date: due,
        days: Math.max(1, diffDays(due, start)),
        deposit: Math.max(0, num(fd, 'dep', 0)),
        patient_name: str(fd, 'pn'),
        patient_age: str(fd, 'pa'),
        patient_phone: str(fd, 'pp'),
        reason: str(fd, 'why'),
        device_condition: str(fd, 'dcn'),
        reviewer: str(fd, 'rv'),
        accessories: str(fd, 'acc'),
      })
      .eq('id', id);
    if (error) throw error;
    return done('تم الحفظ');
  });
}

export async function addFollowup(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb, admin } = await adminCtx();
    const { error } = await sb
      .from('loan_followups')
      .insert({ loan_id: id, status: str(fd, 's') || 'أخرى', note: str(fd, 'n'), by_name: admin.username });
    if (error) throw error;
    return done('تم تسجيل المتابعة');
  });
}

/* =====================================================================
   الطلبات
   ===================================================================== */
export async function replyRequest(id: string, status: 'accepted' | 'rejected', fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const reply = str(fd, 'rp');
    if (status === 'rejected' && !reply) return fail('اكتب سبب الرفض');
    const { error } = await sb.from('requests').update({ status, reply }).eq('id', id);
    if (error) throw error;
    return done(status === 'accepted' ? 'تم قبول الطلب' : 'تم رفض الطلب');
  });
}

export async function editRequest(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const status = str(fd, 'st');
    const { error } = await sb
      .from('requests')
      .update({
        device_type: str(fd, 'type'),
        desired_date: dateOrNull(fd, 'when'),
        days: Math.max(1, Math.floor(num(fd, 'days', 1))),
        reason: str(fd, 'why'),
        reply: str(fd, 'rp') || null,
        ...(['new', 'accepted', 'rejected'].includes(status) ? { status } : {}),
      })
      .eq('id', id);
    if (error) throw error;
    return done('تم الحفظ');
  });
}

export async function deleteRequest(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { error } = await sb.from('requests').delete().eq('id', id);
    if (error) throw error;
    return done('تم حذف الطلب');
  });
}

/* =====================================================================
   الإعدادات والمشرفون والنسخ الاحتياطي
   ===================================================================== */
export async function saveSettings(fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const terms = String(fd.get('terms') ?? '')
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
    const { error } = await sb
      .from('settings')
      .update({
        loan_days: Math.max(1, Math.floor(num(fd, 'days', 30))),
        renew_days: Math.max(1, Math.floor(num(fd, 'ren', 30))),
        whatsapp: str(fd, 'wa') || '01228489636',
        terms,
      })
      .eq('id', 1);
    if (error) throw error;
    revalidatePath('/portal', 'layout');
    return done('تم حفظ الإعدادات');
  });
}

export async function addAdmin(fd: FormData): Promise<Res> {
  return safe(async () => {
    await adminCtx();
    const username = str(fd, 'n').toLowerCase();
    const password = String(fd.get('p') ?? '');
    const isMail = /^[^\s,()@]+@[^\s,()@]+\.[^\s,()@]+$/.test(username);
    if (!isMail && !/^[a-z0-9._-]{3,30}$/.test(username))
      return fail('اكتب بريدًا إلكترونيًا (مثل Gmail) أو اسم مستخدم إنجليزي (3 إلى 30)');
    if (password.length < 8) return fail('كلمة المرور 8 أحرف على الأقل');

    const svc = createAdminClient();
    const { data: u, error } = await svc.auth.admin.createUser({
      email: isMail ? username : `${username}@admin.zarf.app`,
      password,
      email_confirm: true,
      app_metadata: { role: 'admin' },
    });
    if (error || !u.user) return fail(error?.message?.includes('already') ? 'الاسم مستخدم' : 'تعذر إنشاء المشرف');
    const { error: e2 } = await svc.from('admins').insert({ id: u.user.id, username, is_main: false });
    if (e2) {
      await svc.auth.admin.deleteUser(u.user.id);
      return fail('تعذر إنشاء المشرف');
    }
    return done('تمت إضافة المشرف');
  });
}

export async function removeAdmin(id: string): Promise<Res> {
  return safe(async () => {
    const { user } = await adminCtx();
    if (id === user.id) return fail('لا يمكنك حذف نفسك');
    const svc = createAdminClient();
    const { data: a } = await svc.from('admins').select('is_main').eq('id', id).maybeSingle();
    if (!a) return fail('المشرف غير موجود');
    if (a.is_main) return fail('لا يمكن حذف المشرف الأساسي');
    const { error } = await svc.auth.admin.deleteUser(id);
    if (error) return fail('تعذر الحذف');
    return done('تم حذف المشرف');
  });
}

/** نسخة احتياطية كاملة JSON (بدون الصور) */
export async function exportBackup(): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const tables = ['settings', 'categories', 'devices', 'borrowers', 'requests', 'loans', 'loan_followups'];
    const out: Record<string, any> = { exported_at: new Date().toISOString() };
    for (const t of tables) {
      const { data, error } = await sb.from(t).select('*');
      if (error) throw error;
      out[t] = data;
    }
    return ok('تم تجهيز النسخة الاحتياطية', { json: JSON.stringify(out) });
  });
}

/* =====================================================================
   طلبات التجديد
   ===================================================================== */
export async function acceptRenewal(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const n = Math.max(1, Math.floor(num(fd, 'n', 7)));
    const { data: r, error } = await sb
      .from('renewal_requests')
      .select('id,status,loan:loans(id,due_date,days,renewals,returned_at)')
      .eq('id', id)
      .single();
    if (error) throw error;
    const loan: any = Array.isArray(r.loan) ? r.loan[0] : r.loan;
    if (r.status !== 'new') return fail('تم البت في هذا الطلب من قبل');
    if (!loan || loan.returned_at) return fail('الاستعارة مُعادة بالفعل');

    const { data: upd, error: e1 } = await sb
      .from('renewal_requests')
      .update({ status: 'accepted', days_granted: n, reply: str(fd, 'rp') || null, decided_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'new')
      .select('id');
    if (e1) throw e1;
    if (!upd?.length) return fail('تم البت في هذا الطلب من قبل');

    const { error: e2 } = await sb
      .from('loans')
      .update({ due_date: addDays(loan.due_date, n), days: loan.days + n, renewals: loan.renewals + 1 })
      .eq('id', loan.id);
    if (e2) throw e2;
    revalidatePath('/portal', 'layout');
    return done(`تم قبول التجديد ${n} يوم إضافية`);
  });
}

export async function rejectRenewal(id: string, fd: FormData): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { data: upd, error } = await sb
      .from('renewal_requests')
      .update({ status: 'rejected', reply: str(fd, 'rp') || null, decided_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'new')
      .select('id');
    if (error) throw error;
    if (!upd?.length) return fail('تم البت في هذا الطلب من قبل');
    revalidatePath('/portal', 'layout');
    return done('تم رفض التجديد — سيظهر للمستفيد إنذار تسليم الجهاز');
  });
}

export async function deleteRenewal(id: string): Promise<Res> {
  return safe(async () => {
    const { sb } = await adminCtx();
    const { error } = await sb.from('renewal_requests').delete().eq('id', id);
    if (error) throw error;
    revalidatePath('/portal', 'layout');
    return done('تم حذف الطلب');
  });
}

function addDaysISO(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function approveRenewal(id: string, fd: FormData): Promise<Res> {
  await requireAdmin();
  const sb = await createClient();
  const days = Number(fd.get('days'));
  if (!Number.isInteger(days) || days < 1) return { ok: false, msg: 'اكتب عدد أيام صحيح' };
  const reply = String(fd.get('rp') || '').trim() || null;

  const { data: r } = await sb.from('renewal_requests').select('id,loan_id,status').eq('id', id).maybeSingle();
  if (!r || r.status !== 'new') return { ok: false, msg: 'الطلب غير متاح' };
  const { data: loan } = await sb.from('loans').select('id,due_date').eq('id', r.loan_id).maybeSingle();
  if (!loan) return { ok: false, msg: 'الاستعارة غير موجودة' };

  const today = new Date().toISOString().slice(0, 10);
  const base = loan.due_date > today ? loan.due_date : today;
  const { error: e1 } = await sb.from('loans').update({ due_date: addDaysISO(base, days) }).eq('id', loan.id);
  if (e1) return { ok: false, msg: 'تعذر تحديث موعد التسليم' };
  const { error: e2 } = await sb.from('renewal_requests').update({ status: 'accepted', days, reply }).eq('id', id);
  if (e2) return { ok: false, msg: 'تعذر حفظ القرار' };

  revalidatePath('/admin/requests');
  return { ok: true, msg: 'تمت الموافقة على التجديد' };
}

