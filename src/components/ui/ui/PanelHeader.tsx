import React from 'react'

interface PanelHeaderProps {
  micro?: string
  microIcon?: React.ReactNode
  title: React.ReactNode
  titleHighlight?: string
  highlightColor?: string
  description?: string
  accentColor?: string
  dotColor?: string
  glowColor?: string
  actions?: React.ReactNode
}

export function PanelHeader({
  micro,
  microIcon,
  title,
  titleHighlight,
  highlightColor = 'linear-gradient(90deg, rgba(245,197,24,0.42) 0%, rgba(245,197,24,0.16) 100%)',
  description,
  accentColor = 'rgba(245, 197, 24, 0.45)',
  dotColor = 'rgba(15, 14, 10, 0.07)',
  glowColor,
  actions,
}: PanelHeaderProps) {
  return (
    <header
      className="ui-panel-header relative panel overflow-hidden animate-slide-up"
      style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{ backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`, backgroundSize: '14px 14px' }}
      />
      <div
        className="absolute -top-20 -right-20 h-60 w-60 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${glowColor ?? accentColor} 0%, transparent 70%)` }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

      <div className="relative flex items-start justify-between gap-4 flex-wrap px-5 py-4">
        <div className="min-w-0">
          {(micro || microIcon) && (
            <div className="label-micro mb-2 flex items-center gap-2">
              {microIcon}
              {micro}
            </div>
          )}

          <h1 className="font-display text-3xl md:text-4xl leading-[1.08] text-ink-900 tracking-tight">
            {titleHighlight ? (
              <>
                {title}{' '}
                <em className="not-italic relative inline-block">
                  <span className="relative z-10 text-gradient-y">{titleHighlight}</span>
                  <span className="absolute left-0 right-0 bottom-1 h-2.5 -z-0 rounded-sm" style={{ background: highlightColor }} />
                </em>
              </>
            ) : (
              title
            )}
          </h1>

          {description && <p className="mt-2 text-[13px] text-ink-500 max-w-xl">{description}</p>}
        </div>

        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </header>
  )
}