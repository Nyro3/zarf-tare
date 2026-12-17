'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/actions/auth';
import { Modal, useRun } from '@/components/ui';

export default function TopBar({ name, subtitle, install }: { name?: string; subtitle: string; install?: boolean }) {
  const router = useRouter();
  const { run, pending } = useRun();
  const [dip, setDip] = useState<any>(null);
  const [standalone, setStandalone] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
    );
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDip(e);
    };
    const onInstalled = () => setDip(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (dip) {
      dip.prompt();
      try {
        await dip.userChoice;
      } catch {}
      setDip(null);
    } else setHelp(true);
  }

  return (
    <header className="top">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" />
      <div className="sp">
        <b>ظرف طارئ</b>
        <small>{subtitle}</small>
      </div>
      {name && <small className="hi">أهلاً، {name}</small>}
      {name && (
        <button
          className="l"
          disabled={pending}
          onClick={() =>
            run(logout, () => {
              router.push('/');
              router.refresh();
            })
          }
        >
          تسجيل الخروج
        </button>
      )}
      {!standalone && (
        <button className="g" onClick={install}>
          ⬇️ تثبيت التطبيق
        </button>
      )}
      <Modal open={help} onClose={() => setHelp(false)}>
        <h2>تثبيت التطبيق على جهازك</h2>
        <div className="c">
          <b>📱 آيفون (Safari)</b>
          <br />
          اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية».
        </div>
        <div className="c">
          <b>🤖 أندرويد (Chrome)</b>
          <br />
          اضغط ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
        </div>
        <div className="c">
          <b>💻 ويندوز / ماك (Chrome أو Edge)</b>
          <br />
          اضغط أيقونة التثبيت ⊕ في شريط العنوان، أو القائمة ← «تثبيت ظرف طارئ».
        </div>
        <small>يعمل التثبيت عندما يكون التطبيق مفتوحًا من رابط آمن (https).</small>
        <div className="row" style={{ marginTop: 12 }}>
          <button onClick={() => setHelp(false)}>حسنًا</button>
        </div>
      </Modal>
    </header>
  );
}
