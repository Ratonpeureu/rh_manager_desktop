import React from 'react';
export function Panel({
  title,
  subtitle,
  icon,
  right,
  children






}: {title?: string;subtitle?: string;icon?: React.ReactNode;right?: React.ReactNode;children: React.ReactNode;}) {
  return (
    <section className="panel p-5">
      {(title || right) &&
      <header className="flex items-start justify-between gap-4 mb-5 border-b border-ink-150 pb-4">
          <div className="flex items-center gap-2.5">
            {icon && <div className="text-ink-500">{icon}</div>}
            <div>
              {title &&
            <h2 className="text-sm font-bold text-ink-900 uppercase tracking-[.14em]">
                  {title}
                </h2>
            }
              {subtitle &&
            <p className="text-xs text-ink-500 mt-0.5">{subtitle}</p>
            }
            </div>
          </div>
          {right && <div>{right}</div>}
        </header>
      }
      {children}
    </section>);

}
export function EmptyState({
  title,
  description,
  icon




}: {title: string;description: string;icon?: React.ReactNode;}) {
  return (
    <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
      {icon &&
      <div className="w-14 h-14 rounded-full bg-ink-50 border border-ink-200 flex items-center justify-center text-ink-400 mb-4 shadow-raise">
          {icon}
        </div>
      }
      <h3 className="text-base font-bold text-ink-900">{title}</h3>
      <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
        {description}
      </p>
    </div>);

}