import { ReactNode, useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Receipt, UserSquare2, Wallet,
  ClipboardList, BarChart3, Table2, Menu, Sparkles, FolderOpen
} from 'lucide-react'
import { cn } from '@/tools_rh/lib/utils'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type NavItem = { href: string; label: string; icon: any; gradient?: string; solid?: string }
type NavSection = { title: string; items: NavItem[] }

const NAV_SECTIONS: NavSection[] = [
  {
    title: tt("Pilotage"),
    items: [
      {
        href: '',
        label: tt("Tableau de bord"),
        icon: LayoutDashboard,
        gradient: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)',
        solid: '#1F2937',
      },
      {
        href: 'documents',
        label: tt("Tous les documents"),
        icon: FolderOpen,
        gradient: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)',
        solid: '#F5C518',
      },
    ],
  },
  {
    title: tt("Documents"),
    items: [
      {
        href: 'factures',
        label: tt("Factures"),
        icon: Receipt,
        gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
        solid: '#10B981',
      },
      {
        href: 'cv',
        label: tt("CV & Candidats"),
        icon: UserSquare2,
        gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
        solid: '#3B82F6',
      },
      {
        href: 'payes',
        label: tt("Fiches de paie"),
        icon: Wallet,
        gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
        solid: '#8B5CF6',
      },
      {
        href: 'documents-rh',
        label: tt("Documents RH"),
        icon: FileText,
        gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
        solid: '#F59E0B',
      },
    ],
  },
  {
    title: tt("Outils"),
    items: [
      {
        href: 'formulaires',
        label: tt("Formulaires"),
        icon: ClipboardList,
        gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)',
        solid: '#EC4899',
      },
      {
        href: 'rapports',
        label: tt("Rapports"),
        icon: BarChart3,
        gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
        solid: '#64748B',
      },
      {
        href: 'tableaux',
        label: tt("Tableaux Excel"),
        icon: Table2,
        gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
        solid: '#F59E0B',
      },
    ],
  },
]

// Aplatir tous les items
const FLAT_NAV = NAV_SECTIONS.flatMap(s => s.items)

/* =========================================================================
   Navigation Card Component
   ========================================================================= */
function NavCard({ href, label, icon: Icon, gradient, solid }: NavItem) {
  const location = useLocation()
  const isActive =
    location.pathname === `/app/outils/${href}` ||
    (href !== '' && location.pathname.startsWith(`/app/outils/${href}`))

  return (
    <Link
      to={href}
      className={cn(
        'group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300',
        'hover:-translate-y-1 hover:shadow-raise-lg',
        isActive ? 'ring-2 ring-accent-500 shadow-glow-y' : ''
      )}
      style={{
        boxShadow: isActive
          ? '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18), 0 0 0 2px #F5C518'
          : '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)',
      }}
    >
      {/* halo gradient on hover */}
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{label}</p>
          <p className="mt-1 text-sm font-medium text-ink-700">{tt("Accéder")}</p>
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`,
          }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      {/* bottom accent bar */}
      <div
        className="absolute start-0 end-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
        style={{ background: gradient }}
      />
    </Link>
  )
}

/* =========================================================================
   AppShell
   ========================================================================= */
export default function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const currentItem =
    FLAT_NAV.find(n => location.pathname === `/app/outils/${n.href}`) ||
    FLAT_NAV.find(n => location.pathname.startsWith(`/app/outils/${n.href}`) && n.href !== '') ||
    FLAT_NAV[0]

  const currentSection =
    NAV_SECTIONS.find(s => s.items.some(i => `/app/outils/${i.href}` === location.pathname))?.title ||
    'Pilotage'

  const dateLabel = now.toLocaleDateString(appLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const timeLabel = now.toLocaleTimeString(appLocale(), {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="tools-rh-scope">   {/* ← AJOUTE CE CONTENEUR */}
      <div className="flex flex-col h-screen text-ink-800 overflow-hidden bg-paper">
        {/* Topbar */}
        <header className="h-16 flex items-center px-4 lg:px-8 border-b border-ink-200 bg-white/85 backdrop-blur-md sticky top-0 z-20 shadow-flat shrink-0">
          {/* Bouton menu mobile (pour la grille de navigation) */}
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden h-9 w-9 rounded-md flex items-center justify-center text-ink-700 hover:text-ink-900 hover:bg-ink-100 transition-colors me-2"
            aria-label={tt("Ouvrir le menu")}
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="h-8 w-8 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
              style={{
                background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                boxShadow:
                  'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
              }}
            >
              {currentItem?.icon && <currentItem.icon className="h-3.5 w-3.5" strokeWidth={2.4} />}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">
                {currentSection}
              </div>
              <div className="font-serif text-lg text-ink-900 leading-none truncate">
                {currentItem?.label || tt("Tableau de bord")}
              </div>
            </div>
          </div>

          {/* Right side */}
          <div className="ms-auto flex items-center gap-3">
            {/* Date/heure */}
            <div className="hidden md:flex items-center gap-2 px-3 h-9 rounded-md bg-white border border-ink-200 shadow-flat">
              <Sparkles className="h-3 w-3 text-accent-600" />
              <span className="text-[11px] font-mono font-semibold text-ink-700 capitalize">
                {dateLabel}
              </span>
              <span className="h-3.5 w-px bg-ink-200" />
              <span className="text-[11px] font-mono font-bold tabular-nums text-ink-900">
                {timeLabel}
              </span>
            </div>

            {/* Status */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>{tt("En ligne")}</div>
          </div>
        </header>

        {/* Overlay mobile */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-ink-900/40 backdrop-blur-sm lg:hidden animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* MAIN CONTENT */}
        <div className="flex-1 overflow-y-auto">
          {/* Grille de navigation (outils) */}
          <div className="p-4 lg:p-8 max-w-[1500px] mx-auto">
            {/* Section : Navigation principale sous forme de cartes */}
            <div className="mb-8">
              <h2 className="font-serif text-2xl text-ink-900 mb-4">{tt("Accès rapide")}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {FLAT_NAV.map((item) => (
                  <NavCard key={item.href} {...item} />
                ))}
              </div>
            </div>

            {/* Contenu de la page */}
            <div className="animate-fade-in">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}