import React, { useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { tt } from '@/i18n/translate';

/** Pile des dialogues ouverts : seul celui du dessus réagit à Échap / Tab. */
const modalStack: string[] = []

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

const WIDTHS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' } as const

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  children,
  footer,
  wide = false,
  size,
  closeOnBackdrop = true,
  draggable = true,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: any
  children: React.ReactNode
  footer?: React.ReactNode
  /** Compat : équivaut à size="lg" */
  wide?: boolean
  size?: keyof typeof WIDTHS
  closeOnBackdrop?: boolean
  /** Déplaçable par la barre de titre (défaut : oui) */
  draggable?: boolean
}) {
  const id = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const width = WIDTHS[size ?? (wide ? 'lg' : 'md')]

  useEffect(() => {
    if (!open) return
    restoreRef.current = document.activeElement as HTMLElement | null
    modalStack.push(id)
    setOffset({ x: 0, y: 0 })

    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current
      if (!dialog || dialog.contains(document.activeElement)) return
      const first = dialog.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]), textarea, select')
      ;(first ?? dialog).focus({ preventScroll: true })
    }, 30)

    const onKey = (e: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== id) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)
      if (!items.length) {
        e.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey, true)
      const i = modalStack.lastIndexOf(id)
      if (i >= 0) modalStack.splice(i, 1)
      restoreRef.current?.focus?.({ preventScroll: true })
    }
  }, [open, id])

  const startDrag = (e: React.PointerEvent) => {
    if (!draggable || e.button !== 0) return
    if ((e.target as HTMLElement).closest('button,a,input,select,textarea')) return
    const startX = e.clientX - offset.x
    const startY = e.clientY - offset.y
    const move = (ev: PointerEvent) => setOffset({ x: ev.clientX - startX, y: ev.clientY - startY })
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const titleId = `${id}-title`

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
        >
          <div className="absolute inset-0 bg-ink-900/40" onMouseDown={closeOnBackdrop ? () => onClose() : undefined} />

          <div
            className="pointer-events-none relative flex h-full w-full items-center justify-center"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.985 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className={`ui-modal pointer-events-auto relative flex max-h-full w-full ${width} flex-col rounded-xl border border-ink-200/70 bg-paper outline-none`}
            >
              <div
                onPointerDown={startDrag}
                className={`flex shrink-0 select-none items-start justify-between gap-3 border-b border-ink-200/70 px-4 py-3 ${draggable ? 'cursor-move' : ''}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {Icon && (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white shadow-raise">
                      <Icon size={16} strokeWidth={2.4} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 id={titleId} className="truncate font-display text-base leading-tight text-ink-900">
                      {title}
                    </h3>
                    {subtitle && <p className="truncate text-xs text-ink-500">{subtitle}</p>}
                  </div>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={tt("Fermer")} shortcut="Échap">
                  <X size={16} />
                </Button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>

              {footer && (
                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-ink-200/70 px-4 py-3">{footer}</div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}