'use client';

import clsx from 'clsx';
import { ReactNode } from 'react';

interface BentoCardProps {
  title: string;
  icon?: ReactNode;
  right?: ReactNode;
  className?: string;
  children: ReactNode;
}

export default function BentoCard({
  title,
  icon,
  right,
  className,
  children,
}: BentoCardProps) {
  return (
    <section
      className={clsx(
        'rounded-2xl border border-slate-800/60 bg-slate-900/50 backdrop-blur-sm p-5 shadow-sm',
        className
      )}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {icon ? <div className="text-emerald-400">{icon}</div> : null}
          <h3 className="text-sm font-semibold tracking-wide text-slate-200">
            {title}
          </h3>
        </div>
        {right ? <div>{right}</div> : null}
      </header>
      {children}
    </section>
  );
}
