'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Res } from '@/lib/types';

/* ------------------------------ Toast ------------------------------ */
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((m: string) => {
    setMsg(m);
    setOn(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className={'toast' + (on ? ' on' : '')} role="status" aria-live="polite">
        {msg}
      </div>
    </ToastCtx.Provider>
  );
}

/* ------------------------------ Modal ------------------------------ */
export function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && <div className="dlg">{children}</div>}
    </dialog>
  );
}

/* ------------------------- تنفيذ إجراءات السيرفر ------------------------- */
/** يشغّل Server Action ويعرض رسالة النتيجة ويحدّث الصفحة */
export function useRun() {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = useCallback(
    (fn: () => Promise<Res>, after?: (r: Res) => void) => {
      start(async () => {
        try {
          const r = await fn();
          if (r.msg) toast(r.msg);
          if (r.ok) {
            router.refresh();
            after?.(r);
          }
        } catch {
          toast('حدث خطأ غير متوقع، حاول مرة أخرى');
        }
      });
    },
    [toast, router]
  );
  return { run, pending };
}

export function ActionForm({
  action,
  onDone,
  children,
  className,
  reset,
}: {
  action: (fd: FormData) => Promise<Res>;
  onDone?: (r: Res) => void;
  children: ReactNode;
  className?: string;
  reset?: boolean;
}) {
  const { run, pending } = useRun();
  return (
    <form
      className={className}
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        run(
          () => action(fd),
          (r) => {
            if (reset) form.reset();
            onDone?.(r);
          }
        );
      }}
    >
      <fieldset className="fs" disabled={pending}>
        {children}
      </fieldset>
    </form>
  );
}

/* ------------------------------ حقول ------------------------------ */
export function Field({
  label,
  name,
  type = 'text',
  value,
  rows,
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
  value?: string | number | null;
  rows?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name' | 'type' | 'value'>) {
  const dv = value ?? '';
  return (
    <>
      <label htmlFor={'f-' + name}>{label}</label>
      {type === 'textarea' ? (
        <textarea id={'f-' + name} name={name} defaultValue={String(dv)} rows={rows} {...(rest as any)} />
      ) : (
        <input id={'f-' + name} name={name} type={type} defaultValue={String(dv)} {...rest} />
      )}
    </>
  );
}

export function Buttons({ ok, cls = '', onClose }: { ok: string; cls?: string; onClose: () => void }) {
  return (
    <div className="row" style={{ marginTop: 12 }}>
      <button className={cls}>{ok}</button>
      <button type="button" className="l" onClick={onClose}>
        إغلاق
      </button>
    </div>
  );
}

export function Tag({ cls = '', children }: { cls?: string; children: ReactNode }) {
  return <i className={'t ' + cls}>{children}</i>;
}

/* ----------------------- تصغير الصور قبل الرفع ----------------------- */
async function resizeImage(file: File, max: number, quality: number): Promise<File> {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export function ImageInput({
  name,
  multiple,
  max = 800,
  quality = 0.6,
  onPicked,
  id,
}: {
  name: string;
  multiple?: boolean;
  max?: number;
  quality?: number;
  onPicked?: () => void;
  id?: string;
}) {
  return (
    <input
      id={id}
      type="file"
      name={name}
      accept="image/*"
      multiple={multiple}
      onChange={async (e) => {
        const el = e.currentTarget;
        const files = Array.from(el.files || []);
        if (!files.length) return;
        const out = await Promise.all(files.map((f) => resizeImage(f, max, quality)));
        const dt = new DataTransfer();
        out.forEach((f) => dt.items.add(f));
        el.files = dt.files;
        onPicked?.();
      }}
    />
  );
}

/* ------------------------- بحث بتأخير بسيط ------------------------- */
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return <input className="sp" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />;
}