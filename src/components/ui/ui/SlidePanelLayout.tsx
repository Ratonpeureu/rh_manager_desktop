import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'

const EASE = 'cubic-bezier(0.16,1,0.3,1)'
const DEFAULT_WIDTH = 'min(520px, 92vw)'

type SlidePanelLayoutProps = {
  open: boolean
  onClose: () => void
  /** Largeur du panneau (CSS). Doit correspondre au `width` du Content. */
  width?: string
  side?: 'right' | 'left'
  /** Offset haut : sous la barre de titre + onglets (desktop) ou 0 (web). */
  top?: number | string
  /** Offset bas : au-dessus de la barre d'état (desktop) ou 0 (web). */
  bottom?: number | string
  zIndex?: number
  className?: string
  children: React.ReactNode
}

function SlidePanelLayoutRoot({
  open,
  onClose,
  width = DEFAULT_WIDTH,
  side = 'right',
  zIndex = 50,
  top = 'var(--header-h, 0px)',
  bottom = 'var(--panel-bottom, 0px)',
  className = '',
  children,
}: SlidePanelLayoutProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const isRight = side === 'right'
  const hiddenTransform = isRight ? 'translateX(100%)' : 'translateX(-100%)'

  const panel = (
    <aside
      role="complementary"
      aria-hidden={!open}
      className={`fixed flex flex-col overflow-y-auto bg-ink-50 shadow-raise-lg transition-transform duration-300 ${isRight ? 'right-0 border-l' : 'left-0 border-r'} border-ink-200 ${className}`}
      style={{
        top,
        bottom,
        width,
        maxWidth: '100vw',
        zIndex,
        transform: open ? 'translateX(0)' : hiddenTransform,
        pointerEvents: open ? 'auto' : 'none',
        transitionTimingFunction: EASE,
      }}
    >
      {children}
    </aside>
  )

  if (typeof document === 'undefined') return null
  return createPortal(panel, document.body)
}

/* ── Enrobe le contenu de la page pour qu'il se rétrécisse (non recouvert) ── */
function SlidePanelContent({
  shift,
  width = DEFAULT_WIDTH,
  side = 'right',
  className = '',
  children,
}: {
  shift: boolean
  width?: string
  side?: 'right' | 'left'
  className?: string
  children: React.ReactNode
}) {
  const marginKey = side === 'right' ? 'marginRight' : 'marginLeft'
  return (
    <div
      className={`transition-[margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
      style={{ [marginKey]: shift ? width : 0 } as React.CSSProperties}
    >
      {children}
    </div>
  )
}

export const SlidePanelLayout = Object.assign(SlidePanelLayoutRoot, {
  Content: SlidePanelContent,
})

export default SlidePanelLayout