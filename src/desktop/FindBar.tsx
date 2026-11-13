import { useEffect, useRef, useState } from 'react'
import { ChevronUp, ChevronDown, X, CaseSensitive } from 'lucide-react'
import { useUI, uiStore } from './prefs'
import { tt } from '@/i18n/translate';

export function FindBar() {
  const ui = useUI()
  const [q, setQ] = useState('')
  const [cs, setCs] = useState(false)
  const [miss, setMiss] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => { if (ui.find) setTimeout(() => { ref.current?.focus(); ref.current?.select() }, 0) }, [ui.find])
  if (!ui.find) return null

  const find = (back = false) => {
    if (!q) return
    const found = (window as any).find(q, cs, back, true, false, false, false)
    setMiss(!found)
    // window.find déplace le focus dans le document : on le rend au champ
    setTimeout(() => ref.current?.focus(), 0)
  }
  const close = () => { window.getSelection()?.removeAllRanges(); uiStore.set({ find: false }) }

  return (
    <div className="dk-chrome absolute top-2 end-5 z-30 flex items-center gap-1 rounded-lg border border-ink-200 bg-white p-1.5 shadow-raise-lg animate-fade-in">
      <input
        ref={ref}
        value={q}
        onChange={(e) => { setQ(e.target.value); setMiss(false) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey) }
          if (e.key === 'F3') { e.preventDefault(); find(e.shiftKey) }
          if (e.key === 'Escape') close()
        }}
        placeholder={tt("Rechercher dans la page")}
        className={['h-7 w-56 px-2 rounded border text-[12px] outline-none select-text', miss ? 'border-red-400 bg-red-50' : 'border-ink-200 focus:border-accent-500'].join(' ')}
      />
      <button onClick={() => setCs(!cs)} title={tt("Respecter la casse")} className={['h-7 w-7 inline-flex items-center justify-center rounded', cs ? 'bg-accent-100 text-ink-900' : 'text-ink-500 hover:bg-ink-100'].join(' ')}><CaseSensitive className="h-4 w-4" /></button>
      <button onClick={() => find(true)} title={tt("Précédent (Maj+Entrée)")} className="h-7 w-7 inline-flex items-center justify-center rounded text-ink-600 hover:bg-ink-100"><ChevronUp className="h-4 w-4" /></button>
      <button onClick={() => find(false)} title={tt("Suivant (Entrée)")} className="h-7 w-7 inline-flex items-center justify-center rounded text-ink-600 hover:bg-ink-100"><ChevronDown className="h-4 w-4" /></button>
      <button onClick={close} title={tt("Fermer (Échap)")} className="h-7 w-7 inline-flex items-center justify-center rounded text-ink-600 hover:bg-ink-100"><X className="h-4 w-4" /></button>
    </div>
  )
}