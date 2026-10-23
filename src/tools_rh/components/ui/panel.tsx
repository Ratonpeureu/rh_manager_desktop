"use client"

import { ReactNode } from 'react'
import { cn } from '@/tools_rh/lib/utils'

export function Panel({
  children,
  className,
  title,
  subtitle,
  action,
  accent = false,
}: {
  children: ReactNode
  className?: string
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  accent?: boolean
}) {
  return (
    <section className={cn(accent ? 'panel-accent' : 'panel', 'animate-slide-up', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div className="min-w-0">
            {typeof title === 'string' ? (
              <h2 className="font-serif text-lg text-ink-900 leading-none flex items-center">
                <span className="marker-dot" />
                {title}
              </h2>
            ) : (
              title
            )}
            {subtitle && (
              <div className="label-micro mt-2 normal-case tracking-normal text-ink-500 font-medium">
                {subtitle}
              </div>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  accent = false,
  icon: Icon,
  gradient,
  solid,
}: {
  label: string
  value: ReactNode
  hint?: string
  accent?: boolean
  icon?: any
  gradient?: string
  solid?: string
}) {
  return (
    <div className={cn(
      'panel panel-hover p-5 animate-slide-up relative overflow-hidden group',
      accent && 'panel-accent'
    )}>
      <div
        className="absolute -top-8 -right-8 h-20 w-20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `radial-gradient(circle, ${solid || 'rgba(245,197,24,0.18)'} 0%, transparent 70%)` }}
      />
      <div className="flex items-start justify-between mb-4">
        <div className="label-micro">{label}</div>
        {Icon && (
          <div 
            className="h-7 w-7 rounded-md flex items-center justify-center shadow-flat"
            style={{ 
              background: gradient || 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
              border: '1px solid var(--accent-300)'
            }}
          >
            <Icon className="h-3.5 w-3.5 text-ink-900" />
          </div>
        )}
      </div>
      <div className={accent ? 'kpi-value-accent' : 'font-serif text-4xl text-ink-900'}>{value}</div>
      {hint && <div className="mt-3 text-xs text-ink-500 font-medium">{hint}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: any
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
      {Icon && (
        <div className="mb-5 inline-flex items-center justify-center w-14 h-14 rounded-full bg-white border border-ink-200 shadow-raise relative">
          <span className="absolute inset-0 rounded-full bg-accent-300/20 blur-md" />
          <Icon className="h-6 w-6 text-accent-700 relative" />
        </div>
      )}
      <div className="font-serif text-xl text-ink-900">{title}</div>
      {description && (
        <div className="mt-2 text-sm text-ink-500 max-w-md">{description}</div>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
