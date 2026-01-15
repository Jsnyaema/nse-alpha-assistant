'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Dashboard' },
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/backtest', label: 'Backtest' },
  ];

  return (
    <nav className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-4 py-4 border-b-2 transition-colors ${
                pathname === item.href
                  ? 'border-bullish text-bullish'
                  : 'border-transparent text-neutral/70 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
