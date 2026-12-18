import type { RenewalRow } from '@/lib/types';
import { diffDays, today } from '@/lib/utils';

export type LoanLite = {
  device: any; id: string; device_name: string; due_date: string 
};
export type LoanKind = 'ok' | 'soon' | 'overdue' | 'pending' | 'rejected' | 'renewed';
export type LoanState = { loan: LoanLite; kind: LoanKind; days: number; latest?: RenewalRow };

/**
 * حالة كل استعارة جارية بالنسبة للمستفيد:
 * - rejected: تم رفض التجديد → إنذار تسليم الجهاز
 * - pending : طلب تجديد قيد المراجعة → لا يظهر إنذار
 * - overdue / soon: متأخرة أو متبقي يومان أو أقل (إنذار) ما لم يقدّم طلب تجديد
 * - renewed : تم قبول تجديد (المشرف حدد المدة)
 */
export function loanStates(loans: LoanLite[], renewals: RenewalRow[]): LoanState[] {
  const t = today();
  return loans.map((loan) => {
    const rs = renewals
      .filter((r) => r.loan_id === loan.id)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const latest = rs[0];
    const days = diffDays(loan.due_date, t);
    let kind: LoanKind;
    if (rs.some((r) => r.status === 'rejected')) kind = 'rejected';
    else if (latest?.status === 'new') kind = 'pending';
    else if (days < 0) kind = 'overdue';
    else if (days <= 2) kind = 'soon';
    else kind = latest?.status === 'accepted' ? 'renewed' : 'ok';
    return { loan, kind, days, latest: rs.find((r) => r.status === 'rejected') || latest };
  });
}

export const canRequestRenewal = (k: LoanKind) => k !== 'pending' && k !== 'rejected';
