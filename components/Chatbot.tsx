'use client';

import { useEffect, useRef, useState } from 'react';
import { money } from '@/lib/utils';
import { REQ_LABEL } from '@/lib/utils';

type Avail = { name: string; deposit: number; available: number };
type Req = { device_type: string; status: 'new' | 'accepted' | 'rejected'; reply: string | null };
type Props = {
  name: string;
  whatsapp: string;
  loanDays: number;
  renewDays: number;
  terms: string[];
  avail: Avail[];
  requests: Req[];
};

const norm = (s: string) =>
  String(s)
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();

const QUICK = ['كيف أطلب جهاز؟', 'شروط الاستعارة', 'التأمين', 'الأجهزة المتاحة', 'مدة الاستعارة', 'خدماتكم', 'حالة طلباتي', 'تواصل معنا'];

export default function Chatbot(p: Props) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<{ r: 'me' | 'bot'; t: string }[]>([]);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);

  const KB: [string[], () => string][] = [
    [['تامين', 'فلوس', 'سعر', 'تكلف', 'مبلغ', 'ادفع', 'دفع'], () => {
      const L = p.avail.filter((x) => x.deposit);
      return (
        'التأمين يُدفع عند الاستلام ويُردّ كاملًا عند إعادة الجهاز سليمًا في الموعد، ويحق لك التبرع به أو بجزء منه. يُخصم منه عند التلف أو التأخير.' +
        (L.length ? '\n\nمبالغ التأمين:\n' + L.map((x) => '• ' + x.name + ': ' + money(x.deposit)).join('\n') : '')
      );
    }],
    [['مده', 'كام يوم', 'تجديد', 'جدد', 'يوم'], () =>
      `المدة المسموح بها ${p.loanDays} يومًا، ويمكن التجديد (${p.renewDays} يومًا) بالتواصل مع المؤسسة قبل انتهاء المدة.`],
    [['شروط', 'شرط', 'ورق', 'اوراق', 'مستندات', 'بطاق', 'ضمان'], () =>
      'شروط الاستعارة:\n' + p.terms.map((t, i) => i + 1 + '. ' + t).join('\n')],
    [['متاح', 'متوفر', 'موجود', 'اجهزه', 'كرسي', 'سرير', 'مشايه', 'عكاز', 'اكسجين', 'نيبولايزر'], () => {
      const L = p.avail.filter((x) => x.available > 0);
      return L.length
        ? 'الأجهزة المتاحة حاليًا:\n' + L.map((x) => '• ' + x.name + ' (' + x.available + ' متاح)').join('\n') + '\n\nيمكنك تقديم طلب من تبويب «طلب استعارة».'
        : 'لا توجد أجهزة متاحة حاليًا. يمكنك تسجيل طلب وسنرد عليك عند توفر الجهاز.';
    }],
    [['مستشفي', 'افتراضي', 'دواء', 'ادويه', 'قوافل', 'قافله', 'خدمات', 'خدمه', 'تقدمو', 'بتقدمو'], () =>
      'خدمات المؤسسة:\n🏥 المستشفى الافتراضي — قيد الإنشاء\n💊 أدوية مجانية — قيد الإنشاء\n🦽 توفير أجهزة طبية — متاحة الآن\n🚐 قوافل طبية — قيد الإنشاء'],
    [['طلبي', 'طلباتي', 'حاله', 'رد', 'قبول', 'اتقبل'], () =>
      p.requests.length
        ? 'آخر طلباتك:\n' + p.requests.map((r) => '• ' + r.device_type + ' — ' + REQ_LABEL[r.status] + (r.reply ? ' (' + r.reply + ')' : '')).join('\n')
        : 'لم تقدّم أي طلب بعد. من تبويب «طلب استعارة» يمكنك تقديم طلب.'],
    [['طلب', 'استعار', 'استلم', 'احصل', 'اخد', 'اخذ', 'عايز', 'محتاج'], () =>
      'خطوات الاستعارة:\n1. أكمل بياناتك من تبويب «بروفايلي».\n2. اطّلع على الأجهزة المتاحة والتأمين.\n3. قدّم طلبك من «طلب استعارة» وسيُحفظ حتى ترد المؤسسة.\n4. تابع الرد من «طلباتي»، ثم استلم الجهاز مع سداد التأمين.'],
    [['تواصل', 'رقم', 'واتس', 'اتصال', 'عنوان', 'موبايل', 'تليفون'], () =>
      'يمكنك التواصل مع المؤسسة عبر واتساب على الرقم ' + p.whatsapp],
    [['بروفايل', 'بياناتي', 'حساب', 'تسجيل', 'بيانات'], () =>
      'من تبويب «بروفايلي» تستطيع إدخال بياناتك وتُحفظ تلقائيًا، ويمكنك رفع صور البطاقة والأوراق.'],
    [['شكرا', 'تسلم', 'جزاك', 'متشكر'], () => 'العفو 🌷 نحن في خدمتك دائمًا.'],
    [['مرحبا', 'السلام', 'اهلا', 'هاي', 'صباح', 'مساء', 'هلا'], () =>
      'أهلاً بك 👋 أنا المساعد الآلي لخدمة ظرف طارئ. اسألني عن الاستعارة، الشروط، التأمين، الأجهزة المتاحة أو خدماتنا.'],
  ];

  const answer = (text: string) => {
    const n = norm(text);
    const hit = KB.find(([k]) => k.some((w) => n.includes(norm(w))));
    return hit ? hit[1]() : 'لم أفهم سؤالك تمامًا 🤔 جرّب أحد الأسئلة السريعة أدناه، أو تواصل مع المؤسسة عبر واتساب: ' + p.whatsapp;
  };

  const say = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setMsgs((m) => [...m, { r: 'me', t }]);
    setTimeout(() => setMsgs((m) => [...m, { r: 'bot', t: answer(t) }]), 350);
  };

  useEffect(() => {
    if (open && !msgs.length)
      setMsgs([{ r: 'bot', t: `أهلاً ${p.name} 👋 أنا المساعد الآلي لخدمة ظرف طارئ. اسألني عن الاستعارة، الشروط، التأمين أو الأجهزة المتاحة.` }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [msgs]);

  return (
    <>
      <button className="fab" aria-label="المساعد" onClick={() => setOpen((o) => !o)}>💬</button>
      {open && (
        <div className="chat">
          <div className="ch">
            <span>🤖</span>
            <span className="sp">المساعد الآلي — ظرف طارئ</span>
            <button className="l" style={{ padding: '2px 10px' }} onClick={() => setOpen(false)}>✕</button>
          </div>
          <div className="cb" ref={box}>
            {msgs.map((m, i) => (
              <div key={i} className={'mg ' + m.r}>{m.t}</div>
            ))}
          </div>
          <div className="cq">
            {QUICK.map((x) => (
              <button key={x} className="l" onClick={() => say(x)}>{x}</button>
            ))}
          </div>
          <form
            className="cf"
            onSubmit={(e) => {
              e.preventDefault();
              say(q);
              setQ('');
            }}
          >
            <input className="sp" placeholder="اكتب سؤالك هنا..." autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="o">إرسال</button>
          </form>
        </div>
      )}
    </>
  );
}
