import React from 'react'
import { etatDocument, etatModele } from './docxRender'
import { Receipt } from 'lucide-react'
import { tt } from '@/i18n/translate';
/** Bandeau de section harmonisé. */
export function DocSection({
  icon: Icon,
  title,
  subtitle,
  solid = '#A4BD01',
  action,
  children,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  subtitle?: string
  solid?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
      <div className="relative flex items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-raise"
            style={{ background: solid }}
          >
            <Icon className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl leading-tight text-ink-900">{title}</h2>
            {subtitle && (
              <p className="truncate text-[11px] font-semibold uppercase tracking-[.14em] text-ink-500">{subtitle}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="relative px-5 pb-6 sm:px-6">{children}</div>
    </div>
  )
}

const TONS: Record<'info' | 'ok' | 'erreur' | 'neutre', string> = {
  ok: 'bg-accent-50 border-accent-300 text-accent-700',
  info: 'bg-blue-50 border-blue-300 text-blue-700',
  erreur: 'bg-red-50 border-red-300 text-red-700',
  neutre: 'bg-ink-100 border-ink-300 text-ink-600',
}

const TON_DOCUMENT: Record<string, 'info' | 'ok' | 'erreur' | 'neutre'> = {
  genere: 'info',
  signe: 'ok',
  archive: 'neutre',
}

/** Badge d'état lisible par un RH (modèle ou document), à partir du statut renvoyé . */
export function StatutBadge({ statut, type = 'modele' }: { statut?: string; type?: 'modele' | 'document' }) {
  if (!statut) {
    return (
      <span className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TONS.neutre}`}>
        —
      </span>
    )
  }
  const { texte, ton } =
    type === 'document'
      ? { texte: etatDocument({ statut }), ton: TON_DOCUMENT[statut] ?? 'neutre' }
      : etatModele({ statut })

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TONS[ton]}`}
    >
      {ton === 'info' && type === 'modele' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />}
      {texte}
    </span>
  )
}




/** Tag « Modèle de paie » : ce modèle est proposé dans la configuration des bulletins de la Paie. */
export function TagBulletinPaie({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded border border-accent-300 bg-accent-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-700 ${className}`}
    >
      <Receipt size={11} />{tt("Modèle de paie")}</span>
  )
}




