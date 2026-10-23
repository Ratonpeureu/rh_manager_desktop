import React from 'react'

interface KpiCardProps {
  label: string
  value: number | string
  sub?: string
  Icon: React.ElementType
  gradient: string
  solid: string
  delay?: number
}

export function KpiCard({ label, value, sub, Icon, gradient, solid, delay = 0 }: KpiCardProps) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow: '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)',
      }}
    >
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{label}</p>
          <p className="mt-2 text-4xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300"
          style={{ background: gradient, boxShadow: `0 8px 20px -6px ${solid}80` }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute left-0 right-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
        style={{ background: gradient }}
      />
    </div>
  )
}