import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { Availability, Category, Settings } from '@/lib/types';

export const getSettings = cache(async (): Promise<Settings> => {
  const sb = await createClient();
  const { data } = await sb.from('settings').select('*').eq('id', 1).single();
  return (
    (data as Settings) ?? {
      id: 1,
      loan_days: 30,
      renew_days: 30,
      whatsapp: '01228489636',
      org_url: 'https://angel-friends8585-ctrl.github.io/angel2/',
      terms: [],
    }
  );
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const sb = await createClient();
  const { data } = await sb.from('categories').select('*').order('created_at');
  return (data as Category[]) ?? [];
});

export const getAvailability = cache(async (): Promise<Availability[]> => {
  const sb = await createClient();
  const { data } = await sb.rpc('device_availability');
  return ((data as Availability[]) ?? []).map((x) => ({
    ...x,
    deposit: +x.deposit,
    total: +x.total,
    available: +x.available,
  }));
});
