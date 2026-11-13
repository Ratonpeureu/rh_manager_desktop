import { useEffect, useState, useSyncExternalStore } from 'react'
import { Wifi, WifiOff, Bell, Mail, Video, CreditCard,Sparkles } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useAbonnement } from '@/lib/AbonnementContext'
import { useCall } from '@/lib/video/CallProvider'
import { useTabs } from './TabsContext'
import { badgeStore, usePrefs, uiStore } from './prefs'
import { resolveNav } from './nav'
import { useCommands } from './commands'
import { assistantUI } from './assistantStore'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
export function StatusBar() {
  const { entreprise } = useAuth()
  const abo = useAbonnement()
  const call = useCall()
  const tabs = useTabs()
  const prefs = usePrefs()
  const { run } = useCommands()
  const badges = useSyncExternalStore(badgeStore.subscribe, badgeStore.get)
  const aiUnread = useSyncExternalStore(assistantUI.subscribe, () => assistantUI.get().unread)
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); clearInterval(t) }
  }, [])

  const aboLabel =
    abo.isBloque ? 'Abonnement expiré'
    : abo.isTrial ? `Essai · ${abo.trialJoursRestants ?? '?'} j`
    : abo.isActif ? `Actif${abo.joursRestantsAbo != null ? ' · ' + abo.joursRestantsAbo + ' j' : ''}` : ''

  const Item = ({ children, onClick, title, tone }: { children: React.ReactNode; onClick?: () => void; title?: string; tone?: string }) => (
    <button onClick={onClick} title={title} className={['h-full px-2.5 inline-flex items-center gap-1.5 hover:bg-white/10', tone ?? ''].join(' ')}>{children}</button>
  )

  return (
    <div className="dk-chrome h-[var(--statusbar)] flex items-center bg-ink-900 text-white/80 text-[11px] z-[80] relative">
      <Item title={online ? tt("Connecté") : tt("Hors ligne")} tone={online ? '' : 'text-red-300'}>
        {online ? <Wifi className="h-3 w-3 text-emerald-400" /> : <WifiOff className="h-3 w-3" />}
        {online ? tt("En ligne") : tt("Hors ligne")}
      </Item>
      <Item onClick={() => tabs.openOrFocus('/app/profil')}>{entreprise?.nom || entreprise?.email}</Item>
      <span className="px-2.5 text-white/50 truncate hidden md:inline">{resolveNav(tabs.active.path).label}</span>
      <div className="flex-1" />
      {call.meet && <Item onClick={() => call.setView('expanded')} tone="text-red-300"><Video className="h-3 w-3" />{" "}{tt("En appel · {{length}}", { length: call.participants.length })}</Item>}
      {abo.quotaAtteint && <Item onClick={() => tabs.openOrFocus('/app/abonnement')} tone="text-amber-300">{tt("Quota employés atteint")}</Item>}
      {aboLabel && <Item onClick={() => tabs.openOrFocus('/app/abonnement')} tone={abo.isBloque ? 'text-red-300' : ''}><CreditCard className="h-3 w-3" /> {aboLabel}</Item>}
      <Item onClick={() => run('assistant.toggle')} title={tt("Assistant IA (Rubi)")}><Sparkles className="h-3 w-3" />{" "}{tt("Rubi")}{aiUnread > 0 ? ` · ${aiUnread}` : ''}</Item>
      <Item onClick={() => tabs.openOrFocus('/app/emails')} title={tt("Messages non lus")}><Mail className="h-3 w-3" /> {badges.mails}</Item>
      <Item onClick={() => tabs.openOrFocus('/app/notifications')} title={tt("Notifications non lues")}><Bell className="h-3 w-3" /> {badges.notifs}</Item>
      <Item onClick={() => run('view.zoomReset')} title={tt("Zoom (cliquer pour réinitialiser)")}>{Math.round(prefs.zoom * 100)} %</Item>
      <Item onClick={() => uiStore.set({ shortcuts: true })} title={tt("Raccourcis clavier")}>{tt("F1")}</Item>
      <span className="px-2.5 font-mono">{now.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
  )
}