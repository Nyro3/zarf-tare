import type { Condition, Device, Loan } from './types';

export const CONDITIONS: Condition[] = ['new', 'used', 'maintenance', 'scrapped'];
export const COND_LABEL: Record<Condition, string> = {
  new: 'جديد',
  used: 'مستعمل',
  maintenance: 'يحتاج صيانة',
  scrapped: 'مُكهّن',
};

export const REQ_LABEL = { new: 'جديد', accepted: 'مقبول', rejected: 'مرفوض' } as const;
export const REQ_TAG = { new: 'mt', accepted: 'ok', rejected: 'bad' } as const;

export const FOLLOWUP_STATUSES = [
  'لا يحتاج الجهاز',
  'يحتاج تجديد',
  'لم يرد',
  'تم التجديد',
  'تحويل للشؤون القانونية',
  'تم الاسترجاع',
  'أخرى',
];

export const SERVICES = [
  { id: 'hos', icon: '🏥', name: 'المستشفى الافتراضي', live: false },
  { id: 'med', icon: '💊', name: 'أدوية مجانية', live: false },
  { id: 'dev', icon: '🦽', name: 'توفير أجهزة طبية', live: true },
  { id: 'con', icon: '🚐', name: 'قوافل طبية', live: false },
];

// ---------- التاريخ (بتوقيت القاهرة) ----------
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export const addDays = (d: string, n: number) => {
  const x = new Date(d + 'T00:00:00Z');
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

export const diffDays = (a: string, b: string) =>
  Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);

export const fmtDate = (d?: string | null) =>
  d ? new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' }) : '-';

export const weekday = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'Africa/Cairo' });

export const money = (n: number | string | null | undefined) =>
  (+(n ?? 0) || 0).toLocaleString('ar-EG') + ' ج';

// ---------- الهاتف / واتساب ----------
export const phoneKey = (p: string) => String(p || '').replace(/\D/g, '').slice(-10);
export const waLink = (phone: string, text: string) =>
  `https://wa.me/20${phoneKey(phone)}?text=${encodeURIComponent(text)}`;

// ---------- حالة الجهاز ----------
export type DevState = 'available' | 'out' | 'maintenance' | 'scrapped';
export const STATE_LABEL: Record<DevState, string> = {
  available: 'متاح',
  out: 'معار',
  maintenance: 'صيانة',
  scrapped: 'مُكهّن',
};
export const STATE_CLASS: Record<DevState, string> = {
  available: 'ok',
  out: 'out',
  maintenance: 'mt',
  scrapped: '',
};

export function deviceState(d: Pick<Device, 'id' | 'condition'>, activeIds: Set<string>): DevState {
  if (d.condition === 'scrapped') return 'scrapped';
  if (d.condition === 'maintenance') return 'maintenance';
  if (activeIds.has(d.id)) return 'out';
  return 'available';
}

// ---------- الصور ----------
export const deviceImg = (path?: string | null) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/device-images/${path}` : '';

// أيقونة افتراضية حسب اسم الجهاز
export const DEFAULT_ICON = '📦';

// ---------- اكتمال البروفايل ----------
export function profilePct(b: {
  name: string; phone: string; email: string; national_id: string; birth_date: string | null;
  address: string; job: string; family_size: number | null; health: string; doc_paths: string[];
}) {
  const f = [b.name, b.phone, b.email, b.national_id, b.birth_date, b.address, b.job, b.family_size, b.health, b.doc_paths?.length];
  return Math.round((f.filter(Boolean).length / f.length) * 100);
}

export const PROVIDER_LABEL: Record<string, string> = {
  email: 'بريد إلكتروني',
  google: 'Google',
  facebook: 'Facebook',
  '': 'أدخله المشرف',
};

export const outcomeLabel = (o: string | null, refunded = 0, donated = 0) =>
  o === 'full' ? 'مُسترد كاملًا' : o === 'don' ? 'تبرّع' : o === 'ded' ? 'مخصوم' : o ? `مسترد ${money(refunded)} وتبرع ${money(donated)}` : '';

export const loanLate = (l: Pick<Loan, 'returned_at' | 'due_date'>) => !l.returned_at && l.due_date < today();

export const reminderMsg = (l: Loan, borrowerName: string) =>
  `مرحبًا ${borrowerName}، نذكّركم بموعد تسليم (${l.device_name} – كود ${l.device_code}) ${
    l.due_date < today() ? 'الذي انتهى يوم' : 'يوم'
  } ${fmtDate(l.due_date)}. للتجديد أو الاستعادة تواصلوا مع مؤسسة أصدقاء الملائكة – خدمة ظرف طارئ.`;
