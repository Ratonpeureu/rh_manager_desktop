import { ReactNode, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Panel({
  children,
  className,
  title,
  subtitle,
  action,
  accent = false,
  collapsible = false,
  defaultCollapsed = false,
}: {
  children: ReactNode
  className?: string
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  accent?: boolean
  /** Le titre devient un en-tête repliable (clic ou Entrée) */
  collapsible?: boolean
  defaultCollapsed?: boolean
}) {
  const [collapsed, setCollapsed] = useState(collapsible && defaultCollapsed)
  const toggle = () => collapsible && setCollapsed((v) => !v)

  return (
    <section className={cn(accent ? 'panel-accent' : 'panel', 'animate-slide-up ui-panel', className)}>
      {(title || action) && (
        <header
          className={cn(
            'flex items-center justify-between gap-3 px-4 py-3 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent',
            collapsible && 'cursor-default hover:bg-ink-50/60',
            collapsed && 'border-b-0',
          )}
          {...(collapsible
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-expanded': !collapsed,
                onClick: toggle,
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    toggle()
                  }
                },
              }
            : {})}
        >
          <div className="min-w-0 flex items-center gap-2">
            {collapsible && (
              <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-400 transition-transform', collapsed && '-rotate-90')} />
            )}
            <div className="min-w-0">
              {typeof title === 'string' ? (
                <h2 className="font-display text-base text-ink-900 leading-none flex items-center">
                  <span className="marker-dot" />
                  {title}
                </h2>
              ) : (
                title
              )}
              {subtitle && (
                <div className="label-micro mt-1.5 normal-case tracking-normal text-ink-500 font-medium">{subtitle}</div>
              )}
            </div>
          </div>
          {action && (
            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
              {action}
            </div>
          )}
        </header>
      )}
      {!collapsed && <div className="p-4">{children}</div>}
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  accent = false,
  icon: Icon,
}: {
  label: string
  value: ReactNode
  hint?: string
  accent?: boolean
  icon?: any
}) {
  return (
    <div className={cn('panel panel-hover p-4 animate-slide-up relative overflow-hidden group ui-stat', accent && 'panel-accent')}>
      <div
        className="absolute -top-8 -right-8 h-20 w-20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.18) 0%, transparent 70%)' }}
      />
      <div className="flex items-start justify-between mb-3">
        <div className="label-micro">{label}</div>
        {Icon && (
          <div className="h-7 w-7 rounded-md bg-accent-50 border border-accent-200 flex items-center justify-center shadow-flat">
            <Icon className="h-3.5 w-3.5 text-accent-700" />
          </div>
        )}
      </div>
      <div className={accent ? 'kpi-value-accent' : 'kpi-value'}>{value}</div>
      {hint && <div className="mt-2 text-xs text-ink-500 font-medium">{hint}</div>}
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
    <div className="flex flex-col items-center justify-center py-14 text-center animate-fade-in">
      {Icon && (
        <div className="mb-4 relative inline-flex items-center justify-center w-14 h-14 rounded-full bg-white border border-ink-200 shadow-raise">
          <span className="absolute inset-0 rounded-full bg-accent-300/20 blur-md" />
          <Icon className="h-6 w-6 text-accent-700 relative" />
        </div>
      )}
      <div className="font-display text-lg text-ink-900">{title}</div>
      {description && <div className="mt-1.5 text-[13px] text-ink-500 max-w-md">{description}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}