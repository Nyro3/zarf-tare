'use client';

import { useRun } from '@/components/ui';
import { requestRenewal } from '@/lib/actions/borrower';

export default function RenewButton({ loanId }: { loanId: string }) {
  const { run, pending } = useRun();
  return (
    <button
      className="o"
      disabled={pending}
      onClick={() => confirm('إرسال طلب تجديد لهذا الجهاز؟') && run(() => requestRenewal(loanId))}
    >
      {pending ? 'جارٍ الإرسال…' : '🔄 طلب تجديد'}
    </button>
  );
}