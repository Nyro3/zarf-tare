'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui';

/** تنبيه لحظي للمشرف عند وصول طلب استعارة جديد + رقم على أيقونة التطبيق */
export default function AdminRealtime({ newCount }: { newCount: number }) {
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    try {
      const nav = navigator as any;
      if (newCount) nav.setAppBadge?.(newCount);
      else nav.clearAppBadge?.();
    } catch {}
  }, [newCount]);

  useEffect(() => {
    const sb = createClient();
    const ch = sb
      .channel('admin-requests')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'requests' }, (payload) => {
        const type = (payload.new as any)?.device_type || '';
        toast('📥 طلب استعارة جديد' + (type ? ': ' + type : ''));
        router.refresh();
        try {
          if (Notification.permission === 'granted') {
            navigator.serviceWorker.getRegistration().then((r) =>
              r?.showNotification('طلب استعارة جديد', {
                body: type || 'لديك طلب جديد',
                icon: '/icons/icon-192.png',
                badge: '/icons/icon-192.png',
                tag: 'zr',
                data: { url: '/admin/requests' },
              })
            );
          }
        } catch {}
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'requests' }, () => router.refresh())
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [router, toast]);

  return null;
}
