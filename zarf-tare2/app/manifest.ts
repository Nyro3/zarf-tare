import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'ظرف طارئ — مؤسسة أصدقاء الملائكة',
    short_name: 'ظرف طارئ',
    description: 'خدمة استعارة الأجهزة الطبية — مؤسسة أصدقاء الملائكة',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F4FAFF',
    theme_color: '#5BC2FA',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
