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
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
      <div
        className="pointer-events-none absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F5C51866 0%, transparent 60%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 w-[320px] h-[320px] rounded-full opacity-30 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F5C51844 0%, transparent 60%)' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />
      <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          {badge && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
              {badge}
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-sm text-ink-500 capitalize">{subtitle}</p>
          )}
        </div>
        {badges && badges.length > 0 && (
          <div className="hidden sm:flex items-center gap-2">
            {badges.map((b, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${b.className ?? ''}`}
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