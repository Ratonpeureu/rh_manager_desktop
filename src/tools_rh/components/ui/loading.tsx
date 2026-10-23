"use client"

import { Loader2 } from 'lucide-react'

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />
}

export function LoadingBlock({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-500">
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-accent-300/40" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-ink-200 bg-white">
          <Spinner className="h-5 w-5 text-accent-600" />
        </div>
      </div>
      <div className="font-mono text-xs uppercase tracking-[0.2em]">{label}</div>
    </div>
  )
}

export function LoadingInline({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-ink-500">
      <Spinner className="h-4 w-4" />
      {label && <span>{label}</span>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-md bg-ink-100 animate-shimmer ${className}`} />
  )
}
