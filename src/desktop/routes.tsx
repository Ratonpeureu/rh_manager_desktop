import { useNavigate, type RouteObject } from 'react-router-dom'
import { Plus } from 'lucide-react'
import {
  abonnementAlwaysOpenRoutes,
  AbonnementGuardLazy,
  buildGuardedRoutes,
} from '@/routes/app-routes'
import { NAV, NAV_GROUPS, resolveNav } from './nav'
import { usePrefs } from './prefs'
import { formatCombo } from './shortcuts'
import { preloadIntent } from './preload'

// ── Pages du quotidien : import STATIQUE → aucun Suspense au premier rendu ──
import DashboardPage from '@/pages/DashboardPage'
import PointagePage from '@/pages/PointagePage'
import EmployesPage from '@/pages/EmployesPage'
import CongesPage from '@/pages/CongesPage'
import NotificationsPage from '@/pages/NotificationsPage'
import PaiePage from '@/paie/PaiePage'
import { tt } from '@/i18n/translate';

const guarded = buildGuardedRoutes({
  '/app': DashboardPage,
  '/app/pointage': PointagePage,
  '/app/employes': EmployesPage,
  '/app/conges': CongesPage,
  '/app/notifications': NotificationsPage,
  '/app/paie': PaiePage,
})

function NewTabPage() {
  const nav = useNavigate()
  const prefs = usePrefs()
  const go = (p: string) => nav(p, { replace: true })
  return (
    <div className="max-w-5xl mx-auto py-8 space-y-8">
      <div>
        <div className="label-micro mb-2">{tt("Nouvel onglet")}</div>
        <h1 className="font-display text-4xl text-ink-900">{tt("Où souhaitez-vous aller ?")}</h1>
        <p className="text-sm text-ink-500 mt-2">{tt("Astuce :")}{" "}<kbd className="px-1.5 py-0.5 text-[11px] bg-white border border-ink-200 rounded">Ctrl+K</kbd>{" "}{tt("ouvre la palette de commandes.")}</p>
      </div>
      {prefs.recent.length > 0 && (
        <section>
          <div className="label-micro mb-3">{tt("Récents")}</div>
          <div className="flex flex-wrap gap-2">
            {prefs.recent.slice(0, 8).map((p) => {
              const n = resolveNav(p)
              return (
                <button key={p} onClick={() => go(p)} onMouseEnter={() => preloadIntent(p)} className="tag hover:bg-accent-50">
                  <n.icon className="h-3 w-3" /> {n.label}
                </button>
              )
            })}
          </div>
        </section>
      )}
      {NAV_GROUPS.map((g) => (
        <section key={g}>
          <div className="label-micro mb-3">{g}</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {NAV.filter((n) => n.group === g && !n.hidden).map((n) => (
              <button
                key={n.id}
                onClick={() => go(n.path)}
                onMouseEnter={() => preloadIntent(n.path)}
                onFocus={() => preloadIntent(n.path)}
                className="panel panel-hover p-4 text-start flex items-center gap-3"
              >
                <span className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shrink-0" style={{ background: 'linear-gradient(135deg,#FFE26B,#F5C518)' }}>
                  <n.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink-900 truncate">{n.label}</span>
                  {n.shortcut && <span className="text-[10px] font-mono text-ink-400">{formatCombo(n.shortcut)}</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function TabNotFound() {
  const nav = useNavigate()
  return (
    <div className="py-24 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white border border-ink-200 shadow-raise mb-3">
        <Plus className="h-6 w-6 text-ink-400 rotate-45" />
      </div>
      <h2 className="font-display text-2xl text-ink-900">{tt("Page introuvable")}</h2>
      <button className="btn-accent mt-4" onClick={() => nav('/app', { replace: true })}>{tt("Retour au tableau de bord")}</button>
    </div>
  )
}

export const tabRoutes: RouteObject[] = [
  { path: '/app/__nouvel-onglet', Component: NewTabPage },
  ...abonnementAlwaysOpenRoutes,
  { Component: AbonnementGuardLazy as any, children: guarded },
  { path: '*', Component: TabNotFound },
]