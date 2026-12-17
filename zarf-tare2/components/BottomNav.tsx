'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavTab = { href: string; icon: string; label: string; badge?: number };

export default function BottomNav({ tabs }: { tabs: NavTab[] }) {
  const path = usePathname();
  const active = (href: string) => (href === '/admin' || href === '/portal' ? path === href : path.startsWith(href));
  return (
    <nav className="bnav">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={active(t.href) ? 'on' : ''}>
          <i>{t.icon}</i>
          {t.label}
          {t.badge ? <em>{t.badge}</em> : null}
        </Link>
      ))}
    </nav>
  );
}
