import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Spinner({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const sz =
    size === 'sm' ? 'h-3 w-3 border' : size === 'lg' ? 'h-6 w-6 border-2' : 'h-4 w-4 border-2'
  return (
    <div
      role="status"
      aria-label="Chargement"
      className={cn(
        'inline-block border-ink-200 border-t-accent-500 border-e-accent-500 rounded-full animate-spin',
        sz,
        className,
      )}
    />
  )
}

export function LoadingBlock({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-ink-500">
      <div className="relative">
        <span className="absolute inset-0 rounded-full bg-accent-400/30 blur-xl animate-pulse" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-ink-200 bg-white shadow-raise">
          <Loader2 className="h-5 w-5 text-accent-600 animate-spin" />
        </div>
      </div>
      <div className="font-mono text-[11px] uppercase tracking-[0.22em] font-semibold text-ink-600">{label}</div>
    </div>
  )
}

export function LoadingInline({ label }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-ink-500">
      <Spinner />
      {label && <span className="font-medium">{label}</span>}
    </div>
  )
}