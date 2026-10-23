import React from 'react';
export function PageHeader({
  title,
  subtitle,
  right




}: {title: string;subtitle?: string;right?: React.ReactNode;}) {
  return (
    <header className="section-rule flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <h1 className="section-title">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>);

}