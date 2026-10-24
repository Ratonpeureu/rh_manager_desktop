import React from 'react'

interface BadgeItem {
  icon: React.ReactNode
  label: string
  className?: string
}

interface PageHeaderProps {
  badge?: string
  title: string
  subtitle?: string
  badges?: BadgeItem[]
}

export function PageHeader({ badge, title, subtitle, badges }: PageHeaderProps) {
  return (
    <div className="ui-page-header relative overflow-hidden rounded-xl border border-ink-200/70 bg-paper shadow-raise">
      <div
        className="pointer-events-none absolute -top-28 -right-16 w-[340px] h-[340px] rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F5C51866 0%, transparent 60%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-12 w-[260px] h-[260px] rounded-full opacity-30 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F5C51844 0%, transparent 60%)' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />
      <div className="relative px-5 py-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="min-w-0">
          {badge && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
              {badge}
            </div>
          )}
          <h1 className="ui-page-title text-2xl sm:text-3xl font-black text-ink-900 tracking-tight leading-tight truncate">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-[13px] text-ink-500 capitalize">{subtitle}</p>}
        </div>
        {badges && badges.length > 0 && (
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {badges.map((b, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${b.className ?? ''}`}
              >
                {b.icon}
                {b.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}