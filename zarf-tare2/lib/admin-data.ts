import type { SupabaseClient } from '@supabase/supabase-js';
import type { LoanView } from '@/lib/types';

/** كل الاستعارات مع المستعير والمتابعات (الأحدث أولًا) */
export async function loadLoans(sb: SupabaseClient): Promise<LoanView[]> {
  const { data, error } = await sb
    .from('loans')
    .select('*, borrower:borrowers(id,name,phone,code), followups:loan_followups(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data as any[]) ?? []).map((l) => ({
    ...l,
    deposit: +l.deposit,
    refunded: +l.refunded,
    donated: +l.donated,
    deducted: +l.deducted,
    followups: [...(l.followups || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}
