import React, { useEffect } from 'react'
import {
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { motion, AnimatePresence } from 'framer-motion'
import { tt } from '@/i18n/translate';



/* ═══════════════════════════════════════════════════════════════════════
   Briques UI génériques (modale, champ, select) — sans dépendance externe
═══════════════════════════════════════════════════════════════════════ */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  children,
  footer,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: any
  children: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center p-4 sm:p-8 overflow-y-auto"
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
        >
          <div
            className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{
              opacity: 0,
              y: 16,
              scale: 0.98,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 16,
              scale: 0.98,
            }}
            transition={{
              duration: 0.2,
              ease: 'easeOut',
            }}
            className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-ink-200/70 bg-paper shadow-raise-lg my-auto`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink-200/70 px-5 py-4">
              <div className="flex items-center gap-3 min-w-0">
                {Icon && (
                  <span className="shrink-0 w-10 h-10 rounded-xl bg-ink-900 text-white flex items-center justify-center shadow-raise">
                    <Icon size={18} strokeWidth={2.4} />
                  </span>
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-lg text-ink-900 leading-tight truncate">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-xs text-ink-500 truncate">{subtitle}</p>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                aria-label={tt("Fermer")}
              >
                <X size={16} />
              </Button>
            </div>
            <div className="px-5 py-5 max-h-[70vh] overflow-y-auto">
              {children}
            </div>
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-ink-200/70 px-5 py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
