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
  highlightColor = 'linear-gradient(90deg, rgba(78,223,16,0.68) 0%, rgba(24,245,46,0.42) 100%)',
  description,
  accentColor = 'rgba(43, 213, 13, 0.64)',
  dotColor = 'rgba(54, 213, 6, 0.69)',
  glowColor,
  actions,
}: PanelHeaderProps) {
  return (
    <header
      className="relative panel overflow-hidden animate-slide-up"
      style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{
          backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
          backgroundSize: '14px 14px',
        }}
      />
      {/* Glow top-right */}
      <div
        className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${glowColor ?? accentColor} 0%, transparent 70%)` }}
      />
      {/* Bottom accent bar */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

      <div className="relative flex items-start justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
        <div className="min-w-0">
          {(micro || microIcon) && (
            <div className="label-micro mb-3 flex items-center gap-2">
              {microIcon}
              {micro}
            </div>
          )}

          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
            {titleHighlight ? (
              <>
                {title}{' '}
                <em className="not-italic relative inline-block">
                  <span className="relative z-10 text-gradient-y">{titleHighlight}</span>
                  <span
                    className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                    style={{ background: highlightColor }}
                  />
                </em>
              </>
            ) : (
              title
            )}
          </h1>

          {description && (
            <p className="mt-3 text-sm text-ink-500 max-w-xl">{description}</p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  )
}