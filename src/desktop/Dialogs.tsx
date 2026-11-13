import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X, Keyboard, RotateCcw } from 'lucide-react'
import { useUI, uiStore, usePrefs, setPrefs } from './prefs'
import { useCommands } from './commands'
import { eventToCombo, formatCombo } from './shortcuts'
import { applyZoom, callRust, checkForUpdates, win, isTauri } from './platform'
import logoUrl from '@/assets/logo.webp'
import { assistantPrefs, MASCOT_MODES, type MascotMode } from './assistantStore'
import { tt } from '@/i18n/translate';
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(window as any).__rebinding) onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return createPortal(
    <div className="dk-chrome fixed inset-0 z-[150] flex items-center justify-center bg-ink-900/40 backdrop-blur-[2px] animate-fade-in" onMouseDown={onClose}>
      <div className={`panel ${wide ? 'w-[760px]' : 'w-[520px]'} max-w-[94vw] max-h-[84vh] flex flex-col animate-slide-up`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="px-5 h-12 flex items-center border-b border-ink-200">
          <h2 className="font-display text-xl text-ink-900 flex-1">{title}</h2>
          <button onClick={onClose} className="btn-ghost h-8 w-8 p-0"><X className="h-4 w-4" /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

const Switch = ({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) => (
  <button onClick={() => onChange(!on)} className="relative h-[22px] w-10 rounded-full transition-colors" style={{ background: on ? 'linear-gradient(180deg,#FFD43B,#E0AE00)' : '#D9D6C6' }}>
    <span className="absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow transition-all" style={{ left: on ? 20 : 2 }} />
  </button>
)

/* ── Raccourcis (consultables ET modifiables) ── */
export function ShortcutsDialog() {
  const ui = useUI()
  const prefs = usePrefs()
  const { commands, shortcutOf } = useCommands()
  const [filter, setFilter] = useState('')
  const [rebind, setRebind] = useState<string | null>(null)

  useEffect(() => {
    if (!rebind) { (window as any).__rebinding = false; return }
    ;(window as any).__rebinding = true
    const k = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation()
      if (e.key === 'Escape') { setRebind(null); return }
      if (e.key === 'Backspace' && !e.ctrlKey) { setPrefs((p) => ({ keybindings: { ...p.keybindings, [rebind]: '' } })); setRebind(null); return }
      const combo = eventToCombo(e)
      if (!combo) return
      setPrefs((p) => ({ keybindings: { ...p.keybindings, [rebind]: combo } }))
      setRebind(null)
    }
    window.addEventListener('keydown', k, true)
    return () => { window.removeEventListener('keydown', k, true); (window as any).__rebinding = false }
  }, [rebind])

  if (!ui.shortcuts) return null
  const list = commands.filter((c) => !c.id.startsWith('tab.') || /^tab\.\D/.test(c.id)).filter((c) => `${c.title} ${c.group}`.toLowerCase().includes(filter.toLowerCase()))
  const groups = Array.from(new Set(list.map((c) => c.group)))

  return (
    <Modal title={tt("Raccourcis clavier")} wide onClose={() => uiStore.set({ shortcuts: false })}>
      <div className="flex items-center gap-2 mb-4">
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={tt("Filtrer les commandes…")} className="input-base select-text" autoFocus />
        <button className="btn-outline whitespace-nowrap" onClick={() => setPrefs({ keybindings: {} })}><RotateCcw className="h-3.5 w-3.5" />{" "}{tt("Réinitialiser")}</button>
      </div>
      <p className="text-[11.5px] text-ink-500 mb-4">{tt("Cliquez sur un raccourci pour le modifier ·")}{" "}<b>{tt("Retour arrière")}</b>{" "}{tt("pour le supprimer ·")}{" "}<b>{tt("Échap")}</b>{" "}{tt("pour annuler.")}</p>
      {groups.map((g) => (
        <div key={g} className="mb-4">
          <div className="label-micro mb-1.5">{g}</div>
          <div className="rounded-md border border-ink-200 divide-y divide-ink-100">
            {list.filter((c) => c.group === g).map((c) => {
              const sc = shortcutOf(c.id)
              return (
                <div key={c.id} className="flex items-center gap-3 px-3 h-9">
                  <span className="flex-1 text-[12.5px] text-ink-800 truncate">{c.title}</span>
                  <button onClick={() => setRebind(c.id)} className={['min-w-[110px] h-6 px-2 rounded border text-[11px] font-mono', rebind === c.id ? 'border-accent-500 bg-accent-50 text-ink-900' : 'border-ink-200 bg-ink-50 text-ink-600 hover:bg-white'].join(' ')}>
                    {rebind === c.id ? tt("Appuyez sur une touche…") : sc ? sc.split('|').map(formatCombo).join('  ·  ') : '—'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </Modal>
  )
}

/* ── Préférences ── */
export function SettingsDialog() {
  const ui = useUI()
  const prefs = usePrefs()
  const ai = assistantPrefs.use()
  if (!ui.settings) return null
  const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
    <div className="flex items-center gap-4 py-3 border-b border-ink-100 last:border-0">
      <div className="flex-1"><div className="text-[13px] font-semibold text-ink-900">{label}</div>{hint && <div className="text-[11.5px] text-ink-500">{hint}</div>}</div>
      {children}
    </div>
  )
  return (
    <Modal title={tt("Préférences")} onClose={() => uiStore.set({ settings: false })}>
      <Row label={tt("Réduire dans la zone de notification")} hint={tt("La croix ferme la fenêtre mais l'application reste active (pointage, alertes).")}>
        <Switch on={prefs.closeToTray} onChange={(v) => { setPrefs({ closeToTray: v }); callRust('set_close_to_tray', { enabled: v }) }} />
      </Row>
      <Row label={tt("Notifications du système")} hint={tt("Alerte native à l'arrivée d'une notification ou d'un message.")}>
        <Switch on={prefs.nativeNotifs} onChange={(v) => setPrefs({ nativeNotifs: v })} />
      </Row>
      <Row label={tt("Toujours au premier plan")}>
        <Switch on={prefs.alwaysOnTop} onChange={(v) => { setPrefs({ alwaysOnTop: v }); win.setAlwaysOnTop(v) }} />
      </Row>
      <Row label={tt("Barre de statut")}><Switch on={prefs.statusbar} onChange={(v) => setPrefs({ statusbar: v })} /></Row>
      <Row label={tt("Assistant ancré à droite")} hint={tt("Décale la page au lieu de la recouvrir.")}>
        <Switch on={ai.dock === 'side'} onChange={(v) => assistantPrefs.set({ dock: v ? 'side' : 'floating' })} />
      </Row>
      <Row label={tt("Mascotte Rubi")} hint={MASCOT_MODES.find((m) => m.v === ai.mascot)?.hint}>
        <select className="input-base !w-36 !h-8" value={ai.mascot} onChange={(e) => assistantPrefs.set({ mascot: e.target.value as MascotMode })}>
          {MASCOT_MODES.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
        </select>
      </Row>
      <Row label={tt("Barre latérale développée")}><Switch on={prefs.sidebarOpen} onChange={(v) => setPrefs({ sidebarOpen: v })} /></Row>
      <Row label={tt("Zoom de l'interface : {{round}} %", { round: Math.round(prefs.zoom * 100) })}>
        <input type="range" min={0.67} max={2} step={0.05} value={prefs.zoom} onChange={(e) => { const z = Number(e.target.value); setPrefs({ zoom: z }); applyZoom(z) }} className="w-40 accent-[#F5C518]" />
      </Row>
      <Row label={tt("Raccourcis clavier")}><button className="btn-outline" onClick={() => uiStore.set({ settings: false, shortcuts: true })}><Keyboard className="h-3.5 w-3.5" />{" "}{tt("Personnaliser")}</button></Row>
      {isTauri && <Row label={tt("Mises à jour")}><button className="btn-outline" onClick={() => checkForUpdates(false)}>{tt("Rechercher")}</button></Row>}
      <Row label={tt("Réinitialiser les onglets mémorisés")}>
        <button className="btn-danger" onClick={() => { Object.keys(localStorage).filter((k) => k.startsWith('rh_desktop_tabs:')).forEach((k) => localStorage.removeItem(k)); location.reload() }}>{tt("Réinitialiser")}</button>
      </Row>
    </Modal>
  )
}

export function AboutDialog() {
  const ui = useUI()
  const [v, setV] = useState('')
  useEffect(() => { if (ui.about) callRust<string>('app_version').then((x) => setV(x ?? 'web')) }, [ui.about])
  if (!ui.about) return null
  return (
    <Modal title={tt("À propos")} onClose={() => uiStore.set({ about: false })}>
      <div className="text-center py-4">
        <img src={logoUrl} alt={tt("RH Manager")} draggable={false} className="mx-auto h-16 w-16 object-contain" />
        <h3 className="font-display text-2xl mt-3">{tt("RH Manager Desktop")}</h3>
        <p className="text-sm text-ink-500">{tt("Version")}{" "}{v || '…'}</p>
        <p className="text-xs text-ink-400 mt-4">{tt("Logiciel de gestion RH · pointage · paie · congés · messagerie chiffrée")}</p>
        <button className="btn-outline mt-5" onClick={() => checkForUpdates(false)}>{tt("Rechercher une mise à jour")}</button>
      </div>
    </Modal>
  )
}