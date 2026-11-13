import React, { useEffect, useState, ReactNode } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Clock,
  Building2,
  ChevronRight,
  Menu,
  X,
  MapPin,
  Network,
  Layers,
  Briefcase,
  Settings,
  Target,
  Sparkles,
  FileSignature 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type NavItem = {
  to: string;
  label: string;
  icon: any;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    title: tt("Pilotage"),
    items: [
      { to: '/', label: tt("Tableau de bord"), icon: LayoutDashboard },
      { to: '/agents', label: tt("Repertoire Agents"), icon: Users},
      { to: '/dac', label: tt("Manage DAC"), icon:Users},
      { to: '/organigramme', label: tt("Organigramme"), icon:Users},
      { to: '/digitaliser', label: tt("Digitaliser"), icon:LayoutDashboard},
      { to: '/terminaux', label: tt("Terminaux"), icon:LayoutDashboard},
    ]
  },
  
];

const FLAT_NAV = NAV_SECTIONS.flatMap((s) => s.items);

function SidebarLink({ to, label, icon: Icon, end }: NavItem & { end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-2.5 mx-2 px-3 h-10 rounded-md text-[13px] font-medium transition-all duration-150 select-none active:translate-y-px',
          isActive
            ? 'text-white font-semibold'
            : 'text-ink-600 hover:text-ink-900 hover:bg-ink-100/70'
        )
      }>
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute inset-0 rounded-md pointer-events-none bg-accent-500"
              style={{
                boxShadow:
                  'inset 0 0 0 1px rgb(255 255 255 / 0.18), 0 1px 0 0 rgb(0 0 0 / 0.05), 0 2px 8px -1px rgb(164 189 1 / 0.55)'
              }}
              aria-hidden
            />
          )}
          {isActive && (
            <span
              className="absolute -start-2 top-1.5 bottom-1.5 w-[3px] rounded-e bg-accent-700"
              aria-hidden
            />
          )}
          <span
            className={cn(
              'relative z-10 h-7 w-7 shrink-0 rounded flex items-center justify-center transition-all',
              isActive
                ? 'bg-white/20 shadow-flat'
                : 'bg-transparent group-hover:bg-white group-hover:shadow-flat group-hover:border-ink-200 border border-transparent'
            )}>
            <Icon
              className={cn(
                'h-3.5 w-3.5 transition-colors',
                isActive ? 'text-white' : 'text-ink-500 group-hover:text-ink-900'
              )}
              strokeWidth={isActive ? 2.4 : 2}
            />
          </span>
          <span className="relative z-10 truncate flex-1">{label}</span>
          {isActive && (
            <ChevronRight
              className="relative z-10 ms-auto h-3.5 w-3.5 text-white"
              strokeWidth={2.4}
            />
          )}
        </>
      )}
    </NavLink>
  );
}

export default function AppShell({ children }: { children?: ReactNode }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const currentItem =
    FLAT_NAV.find((n) => location.pathname === n.to) ||
    FLAT_NAV.find((n) => location.pathname.startsWith(n.to) && n.to !== '/') ||
    FLAT_NAV[0];

  const currentSection =
    NAV_SECTIONS.find((s) => s.items.some((i) => i.to === currentItem?.to))?.title ||
    'Pilotage';

  const dateLabel = now.toLocaleDateString(appLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const timeLabel = now.toLocaleTimeString(appLocale(), {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="flex h-screen text-ink-800 overflow-hidden bg-ink-50">
      {/* SIDEBAR */}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 w-64 flex flex-col bg-white border-e border-ink-200 shadow-raise transition-transform duration-200 lg:relative lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}>
        <div className="relative h-16 flex items-center gap-3 px-4 border-b border-ink-200 shrink-0">
          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-accent-500" />
          <Link to="/" className="flex items-center gap-3 min-w-0 flex-1 group">
            <div className="h-9 w-9 rounded-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform bg-white border border-ink-200 shadow-flat overflow-hidden p-1">
              <img src="/prodac.png" alt={tt("Prodac")} className="w-full h-full object-contain" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="text-sm font-bold text-ink-900 tracking-tight truncate">{tt("Prodac RH")}</div>
              <div className="text-[10px] text-ink-500 uppercase tracking-[0.18em] font-semibold">{tt("Administration")}</div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden h-7 w-7 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="px-5 mb-2 flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-900">
                  {section.title}
                </span>
                <span className="flex-1 h-px bg-ink-200" />
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <SidebarLink key={item.to} {...item} end={item.to === '/'} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-ink-200 p-4 bg-ink-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-accent-500 flex items-center justify-center text-white font-bold shadow-flat">{tt("PR")}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-ink-900 truncate">{tt("Admin PRODAC")}</div>
              <div className="text-[10px] text-ink-500 truncate font-mono">{tt("Système Central")}</div>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink-900/40 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center px-4 lg:px-8 border-b border-ink-200 bg-white/85 backdrop-blur-md sticky top-0 z-20 shadow-flat shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden h-9 w-9 rounded-md flex items-center justify-center text-ink-700 hover:text-ink-900 hover:bg-ink-100 transition-colors me-2">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat bg-accent-500">
              {currentItem?.icon && (
                <currentItem.icon className="h-3.5 w-3.5" strokeWidth={2.4} />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">
                {currentSection}
              </div>
              <div className="font-display text-lg text-ink-900 leading-none truncate">
                {currentItem?.label || tt("Tableau de bord")}
              </div>
            </div>
          </div>

          <div className="ms-auto flex items-center gap-3">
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
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-60" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-success" />
              </span>{tt("En ligne")}</div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto animate-fade-in">
          <div className="p-4 lg:p-8 max-w-[1500px] mx-auto">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}