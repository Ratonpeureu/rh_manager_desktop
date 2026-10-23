import React, { useId } from 'react'
/* Sparkline / line chart (carte Portfolio) */
export function LineChart({
  color = '#6366f1',
  className = '',
}: {
  color?: string
  className?: string
}) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 320 90"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0,60 C40,58 55,30 90,34 C130,38 150,70 190,64 C230,58 250,18 290,24 L320,22"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M0,60 C40,58 55,30 90,34 C130,38 150,70 190,64 C230,58 250,18 290,24 L320,22 L320,90 L0,90 Z"
        fill={`url(#fill-${id})`}
      />
    </svg>
  )
}
/* Mini sparkline pour les petites cartes */
export function MiniSpark({ color = '#10b981' }: { color?: string }) {
  return (
    <svg viewBox="0 0 60 24" className="h-5 w-14" aria-hidden="true">
      <path
        d="M0,18 C8,16 12,6 20,10 C28,14 32,4 40,8 C48,12 52,2 60,5"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
/* Histogramme (carte Activity) */
export function BarChart() {
  const bars = [40, 62, 30, 78, 52, 90, 44, 68, 34, 58, 80, 48]
  return (
    <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
      {bars.map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-full"
          style={{
            height: `${h}%`,
            background: i % 3 === 0 ? '#ec4899' : '#f9a8d4',
          }}
        />
      ))}
    </div>
  )
}
/* Jauge demi-cercle (carte Leads 67.5) */
export function Gauge({ value = 67.5 }: { value?: number }) {
  const id = useId()
  const pct = Math.min(100, Math.max(0, value))
  const circumference = Math.PI * 52 // demi-cercle r=52
  const offset = circumference - (pct / 100) * circumference
  return (
    <svg viewBox="0 0 120 70" className="w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path
        d="M8,64 A52,52 0 0 1 112,64"
        fill="none"
        stroke="#f1f5f9"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M8,64 A52,52 0 0 1 112,64"
        fill="none"
        stroke={`url(#g-${id})`}
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  )
}
