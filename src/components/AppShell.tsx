import { ReactNode, useEffect, useMemo, useState } from "react";
import {
    NavLink,
    useNavigate,
    Outlet,
    useLocation,
    Link,
} from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    Clock,
    BookUser,
    Bell,
    Settings,
    IdCard,
    CalendarDays,
    LogOut,
    Menu,
    X,
    Building2,
    ChevronRight,
    Workflow,
    Gavel,
    Sparkles,
    Mail,
    FolderOpen,
    Coins,
    BookOpen,
    CreditCard,
    Headphones,
    Puzzle,
} from "lucide-react";
import { useCall } from "@/lib/video/CallProvider";
import { useAuth } from "@/lib/auth";
import { useAbonnement } from "@/lib/AbonnementContext";
import { cn } from "@/lib/utils";
import { CallProvider } from "@/lib/video/CallProvider";
import CallShell from "@/components/video/CallShell";
import { TrialBanner } from "@/abonnement/src/components/TrialBanner";
import { rhEmailsUnreadCount } from "@/lib/api_routes/email_api";
//import ExtensionsNavGroup from "@/components/ExtensionsNavGroup";

import { congesTableauDeBord } from "@/lib/api_routes/conge_api";
import { discDemandesList } from "@/lib/api_routes/displinaire_api";
import {
    calendarEventsForMonth,
    type CalEventPayload,
} from "@/lib/api_routes/calendar_event_api";



type NavItem = { to: string; label: string; icon: any; badge?: string };
type NavSection = { title: string; items: NavItem[]; condition?: string; };

const NAV_SECTIONS: NavSection[] = [
    {
        title: "Pilotage",
        items: [
            { to: "/app", label: "Tableau de bord", icon: LayoutDashboard },
            //*{ to: "/app/pointage", label: "Gestion Pointage", icon: Clock },
            { to: "/app/calendrier", label: "Gestion Calendriers & Events", icon: CalendarDays },
        ],
    },
    {
        title: "Effectif",
        items: [
            { to: "/app/employes", label: "Gestion Employés", icon: Users },
            { to: "/app/manage_demande", label: "Gestion Demandes", icon: LayoutDashboard },
            { to: "/app/outils", label: "Gestion Archives", icon: FolderOpen },
            { to: "/app/gouvernance",label: "Gouvernance Access", icon: LayoutDashboard },
            
        ],
    },
    {
        title: "Paie",
        items: [
            { to: "/app/paie", label: "Gestion Paie", icon: Coins },
            { to: "/app/conges", label: "Gestion Conges", icon: Gavel },
            { to: "/app/facturation", label: "Gestion Factures", icon:Coins},
            
        ],
    },

    {
        title: 'Directions & Services',
        items: [
        { to: "/app/dac", label: 'Gestion DEC & SRV', icon:Users},
        { to: "/app/recrutement", label: "Gestion Recrutement", icon: BookOpen },
        ]
    },
    {
        title: "Système",
        items: [
            { to: "/app/emails", label: "Messagerie", icon: Mail },
            { to: "/app/notifications", label: "Alertes", icon: Bell },
            { to: "/app/visio", label: "Appels vidéo", icon: Users },
            { to: "/app/docs", label: "Documentation Général", icon: BookOpen },
        ],
    },
   
    {
        title: 'Digitalisation',
        items: [
        { to: "/app/digitalisation", label: 'Digitaliser', icon:LayoutDashboard},
        ]
    },
    /*
    {
        title: "Marketplace",
        render: "extensions",
        items: [],
    },
    */
    {
        title: "Compte",
        items: [
            { to: "/app/abonnement", label: "Abonnement", icon: CreditCard },
            
        ],
    },
    
    
];

/* ════════════════════════════════════════════════════════════════════════
   EMAILS BELL BADGE
   ════════════════════════════════════════════════════════════════════════ */
function EmailsBellBadge() {
    const navigate = useNavigate();
    const [unread, setUnread] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const fetchUnread = async () => {
            if (document.visibilityState !== "visible") return;
            try {
                const s = await rhEmailsUnreadCount();
                if (!cancelled) setUnread(s?.unread ?? 0);
            } catch {
                /* noop */
            }
        };
        fetchUnread();
        const t = setInterval(fetchUnread, 400_000); // 45s au lieu de 20s
        const onVisible = () => {
            if (document.visibilityState === "visible") fetchUnread();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            cancelled = true;
            clearInterval(t);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, []);

    return (
        <button
            onClick={() => navigate("/app/emails")}
            title="Messagerie RH"
            className="relative inline-flex items-center justify-center h-9 w-9 rounded-md bg-white border border-ink-200 shadow-flat text-ink-700 hover:text-ink-900 hover:border-ink-300 transition-colors"
        >
            <Mail className="h-4 w-4" strokeWidth={2.2} />
            {unread > 0 && (
                <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-ink-900 border-2 border-white"
                    style={{
                        background: "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                        boxShadow: "0 2px 6px -1px rgba(245,197,24,0.55)",
                    }}
                >
                    {unread > 99 ? "99+" : unread}
                </span>
            )}
        </button>
    );
}



const HUIT_HEURES_MS = 8 * 60 * 60 * 1000;


function extractEvents(payload: unknown): CalEventPayload[] {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload as CalEventPayload[];
    if (typeof payload !== "object") return [];
    const d = payload as Record<string, unknown>;
    if (Array.isArray(d.events)) return d.events as CalEventPayload[];
    if (Array.isArray(d.data)) return d.data as CalEventPayload[];
    return [];
}

function useNavBadges() {
    const [emailsUnread, setEmailsUnread] = useState(0);
    const [alertsCount, setAlertsCount] = useState(0);
    const [congesEnAttente, setCongesEnAttente] = useState(0);
    const [demandesEnAttente, setDemandesEnAttente] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const fetchAll = async () => {
            if (document.visibilityState !== "visible") return;

            // Emails non lus
            try {
                const s = await rhEmailsUnreadCount();
                if (!cancelled) setEmailsUnread(s?.unread ?? 0);
            } catch { /* noop */ }

            // Événements < 8h
            try {
                const now = new Date();
                const evts = await calendarEventsForMonth(
                    now.getFullYear(),
                    now.getMonth() + 1,
                );
                const list = extractEvents(evts);
                const nowMs = Date.now();
                const prochains = list.filter((e) => {
                    if (!e.edate) return false;
                    const at = e.all_day
                        ? new Date(`${e.edate}T23:59:59`)
                        : new Date(`${e.edate}T${e.h0 || "00:00"}:00`);
                    const t = at.getTime();
                    return t > nowMs && t - nowMs <= HUIT_HEURES_MS;
                }).length;
                if (!cancelled) setAlertsCount(prochains);
            } catch { /* noop */ }

            // Congés en attente
            try {
                const tb = await congesTableauDeBord();
                const c = tb?.compteurs?.en_attente ?? 0;
                if (!cancelled) setCongesEnAttente(c);
            } catch { /* noop */ }

            // Demandes RH en attente
            try {
                const rows = await discDemandesList({ statut: "en_attente" });
                const n = Array.isArray(rows) ? rows.length : 0;
                if (!cancelled) setDemandesEnAttente(n);
            } catch { /* noop */ }
        };

        fetchAll();
        const t = setInterval(fetchAll, 60_000);
        const onVisible = () => {
            if (document.visibilityState === "visible") fetchAll();
        };
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            cancelled = true;
            clearInterval(t);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, []);

    return { emailsUnread, alertsCount, congesEnAttente, demandesEnAttente };
}



const FLAT_NAV = NAV_SECTIONS.flatMap((s) => s.items);
/*
const EXTENSIONS_NAV: NavItem = {
    to: "/app/extensions",
    label: "Extensions",
    icon: Puzzle,
};
*/
/* ════════════════════════════════════════════════════════════════════════
   SIDEBAR LINK
   ════════════════════════════════════════════════════════════════════════ */
function SidebarLink({
    to,
    label,
    icon: Icon,
    end,
    badge,
}: NavItem & { end?: boolean }) {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
                cn(
                    "group relative flex items-center gap-2.5 mx-2 px-3 h-10 rounded-md",
                    "text-[13px] font-medium transition-all duration-150 select-none",
                    "active:translate-y-px",
                    isActive
                        ? "text-ink-900 font-semibold"
                        : "text-ink-600 hover:text-ink-900 hover:bg-ink-100/70",
                )
            }
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <span
                            className="absolute inset-0 rounded-md pointer-events-none"
                            style={{
                                background:
                                    "linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)",
                                boxShadow:
                                    "inset 0 0 0 1px #F5C518, 0 1px 0 0 rgb(184 136 0 / 0.08), 0 2px 6px -1px rgb(245 197 24 / 0.25)",
                            }}
                            aria-hidden
                        />
                    )}
                    {isActive && (
                        <span
                            className="absolute -left-2 top-1.5 bottom-1.5 w-[3px] rounded-r"
                            style={{
                                background:
                                    "linear-gradient(180deg, #FFD43B 0%, #B88800 100%)",
                            }}
                            aria-hidden
                        />
                    )}
                    <span
                        className={cn(
                            "relative z-10 h-7 w-7 shrink-0 rounded flex items-center justify-center transition-all",
                            isActive
                                ? "shadow-flat"
                                : "bg-transparent group-hover:bg-white group-hover:shadow-flat group-hover:border-ink-200 border border-transparent",
                        )}
                        style={
                            isActive
                                ? {
                                      background:
                                          "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                                      boxShadow:
                                          "inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)",
                                  }
                                : undefined
                        }
                    >
                        <Icon
                            className={cn(
                                "h-3.5 w-3.5 transition-colors",
                                isActive
                                    ? "text-ink-900"
                                    : "text-ink-500 group-hover:text-ink-900",
                            )}
                            strokeWidth={isActive ? 2.4 : 2}
                        />
                    </span>
                    <span className="relative z-10 truncate flex-1">
                        {label}
                    </span>
                    {badge && (
                        <span
                            className="relative z-10 px-1.5 h-4 rounded-full text-[9px] font-bold flex items-center
                         bg-red-500 text-white"
                        >
                            {badge}
                        </span>
                    )}
                    {isActive && (
                        <ChevronRight
                            className="relative z-10 ml-auto h-3.5 w-3.5 text-accent-700"
                            strokeWidth={2.4}
                        />
                    )}
                </>
            )}
        </NavLink>
    );
}

/* ════════════════════════════════════════════════════════════════════════
   CALL INDICATORS
   ════════════════════════════════════════════════════════════════════════ */
function CallTopbarIndicator() {
    useCall();
    return null;
}

function CallActiveBadge() {
    const { meet, view, setView, startedAt } = useCall();
    const [, force] = useState(0);

    useEffect(() => {
        if (!meet) return;
        const t = setInterval(() => force((n) => n + 1), 1000);
        return () => clearInterval(t);
    }, [meet]);

    if (!meet || view === "expanded") return null;

    const s = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
    const m = Math.floor(s / 60);
    const sec = s % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    const label = `${pad(m)}:${pad(sec)}`;

    return (
        <button
            onClick={() => setView("expanded")}
            title="Reprendre l'appel en cours"
            className="hidden md:inline-flex items-center gap-2 px-3 h-9 rounded-md border bg-red-50 border-red-200 hover:bg-red-100 transition-colors group"
        >
            <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-70" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-700">
                En appel
            </span>
            <span className="text-[11px] font-mono font-bold tabular-nums text-red-900">
                {label}
            </span>
            <span className="text-[11px] text-red-600 max-w-[120px] truncate font-medium">
                · {meet.titre}
            </span>
        </button>
    );
}

/* ════════════════════════════════════════════════════════════════════════
   APP SHELL
   ════════════════════════════════════════════════════════════════════════ */
export default function AppShell({ children }: { children?: ReactNode }) {
    const { entreprise, logout } = useAuth();
    const { status, isTrial, isBloque } = useAbonnement();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [now, setNow] = useState(() => new Date());
    const [isCallCenter, setIsCallCenter] = useState(false);
    const badges = useNavBadges();

    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    // Vérifier si l'entreprise est un centre d'appel
    useEffect(() => {
        const checkCallCenter = async () => {
            try {
                const result = await callCenterActif();
                setIsCallCenter(result.actif);
            } catch {
                setIsCallCenter(false);
            }
        };
        checkCallCenter();
    }, []);

    const handleLogout = () => {
        logout();
        navigate("/login");
    };
    //const onExtensions = location.pathname.startsWith("/app/extensions");
    /*
    const currentItem = onExtensions
        ? EXTENSIONS_NAV
        : FLAT_NAV.find((n) => location.pathname === n.to) ||
          FLAT_NAV.find(
              (n) => location.pathname.startsWith(n.to) && n.to !== "/app",
          ) ||
          FLAT_NAV[0];

    const currentSection = onExtensions
        ? "Marketplace"
        : NAV_SECTIONS.find((s) =>
              s.items.some((i) => i.to === currentItem?.to),
          )?.title || "Pilotage";
    */
    const dateLabel = now.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    const timeLabel = now.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    // ── Badge "!" sur le lien Abonnement quand bloqué ou trial urgent ──
    const abonnementBadge = useMemo(() => {
        if (isBloque) return "!";
        if (isTrial && (status?.trial_jours_restants ?? 99) <= 3) return "!";
        return undefined;
    }, [isBloque, isTrial, status?.trial_jours_restants]);

    // Injection dynamique du badge dans la section "Compte" et filtrage selon conditions
    const sections = useMemo<NavSection[]>(() => {
        return NAV_SECTIONS
            .filter((section) => {
                if (section.condition === "call_center" && !isCallCenter) {
                    return false;
                }
                return true;
            })
            .map((section) => ({
                ...section,
                items: section.items.map((it) => {
                    if (it.to === "/app/abonnement" && abonnementBadge) {
                        return { ...it, badge: abonnementBadge };
                    }
                    if (it.to === "/app/emails" && badges.emailsUnread > 0) {
                        return {
                            ...it,
                            badge:
                                badges.emailsUnread > 99
                                    ? "99+"
                                    : String(badges.emailsUnread),
                        };
                    }
                    if (it.to === "/app/notifications" && badges.alertsCount > 0) {
                        return { ...it, badge: String(badges.alertsCount) };
                    }
                    if (it.to === "/app/conges" && badges.congesEnAttente > 0) {
                        return { ...it, badge: String(badges.congesEnAttente) };
                    }
                    if (
                        it.to === "/app/manage_demande" &&
                        badges.demandesEnAttente > 0
                    ) {
                        return { ...it, badge: String(badges.demandesEnAttente) };
                    }
                    return it;
                }),
            }));
    }, [abonnementBadge, isCallCenter, badges]);

    return (
        <CallProvider>
            <CallTopbarIndicator />
            <div className="flex h-screen text-ink-800 overflow-hidden bg-paper">
                {/* ═══════ SIDEBAR ═══════ */}
                <aside
                    className={cn(
                        "fixed inset-y-0 left-0 z-40 w-64 flex flex-col",
                        "bg-white border-r border-ink-200 shadow-raise",
                        "transition-transform duration-200 lg:relative lg:translate-x-0",
                        mobileOpen ? "translate-x-0" : "-translate-x-full",
                    )}
                >
                    {/* ── Brand ── */}
                    <div className="relative h-16 flex items-center gap-3 px-4 border-b border-ink-200 shrink-0">
                        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
                        <Link
                            to="/app"
                            className="flex items-center gap-3 min-w-0 flex-1 group"
                        >
                            <div
                                className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shrink-0
                           group-hover:scale-105 transition-transform"
                                style={{
                                    background:
                                        "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                                    boxShadow:
                                        "0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.5)",
                                }}
                            >
                                <Building2
                                    className="h-4 w-4"
                                    strokeWidth={2.4}
                                />
                            </div>
                            <div className="leading-tight min-w-0">
                                <div className="text-sm font-bold text-ink-900 tracking-tight truncate">
                                    RH Manager
                                </div>
                                <div className="text-[10px] text-ink-500 uppercase tracking-[0.18em] font-semibold">
                                    Entreprise
                                </div>
                            </div>
                        </Link>
                        <button
                            onClick={() => setMobileOpen(false)}
                            className="lg:hidden h-7 w-7 rounded-md flex items-center justify-center
                         text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
                            aria-label="Fermer le menu"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* ── Nav ── */}
                    <nav className="flex-1 overflow-y-auto py-4 space-y-5">
                        {sections.map((section) => (
                            <div key={section.title}>
                                <div className="px-5 mb-2 flex items-center gap-2">
                                    <span className="label-micro">
                                        {section.title}
                                    </span>
                                    <span className="flex-1 h-px bg-ink-200" />
                                </div>
                                {/*
                                <div className="space-y-0.5">
                                    {section.render === "extensions" ? (
                                        <ExtensionsNavGroup />
                                    ) : (
                                        section.items.map((item) => (
                                            <SidebarLink
                                                key={item.to}
                                                {...item}
                                                end={item.to === "/app"}
                                            />
                                        ))
                                    )}
                                </div>
                                */}
                            </div>
                        ))}
                    </nav>

                    {/* ── Footer user ── */}
                    <div className="border-t border-ink-200 p-3 bg-gradient-to-b from-ink-50/60 to-ink-100/80 shrink-0">
                        <div className="flex items-center gap-3 mb-3 px-1.5">
                            <div
                                className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 text-sm font-bold shrink-0 shadow-raise"
                                style={{
                                    background:
                                        "linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)",
                                    boxShadow:
                                        "inset 0 0 0 2px #F5C518, 0 1px 0 0 rgb(184 136 0 / 0.3), 0 2px 6px -1px rgb(245 197 24 / 0.3)",
                                }}
                            >
                                <Link to="/app/profil">
                                    {(
                                        entreprise?.nom ||
                                        entreprise?.email ||
                                        "E"
                                    )
                                        .charAt(0)
                                        .toUpperCase()}
                                </Link>
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-ink-900 truncate">
                                    {entreprise?.nom || "Entreprise"}
                                </div>
                                <div className="text-[10px] text-ink-500 truncate font-mono">
                                    {entreprise?.email}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="btn-outline w-full text-xs justify-start"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            Se déconnecter
                        </button>
                    </div>
                </aside>

                {/* ═══════ OVERLAY MOBILE ═══════ */}
                {mobileOpen && (
                    <div
                        className="fixed inset-0 z-30 bg-ink-900/40 backdrop-blur-sm lg:hidden animate-fade-in"
                        onClick={() => setMobileOpen(false)}
                    />
                )}

                {/* ═══════ MAIN ═══════ */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* ─ Bandeau trial / fin d'abo ─ */}
                    <TrialBanner />

                    {/* ─ Topbar ─ */}
                    <header
                        className="h-16 flex items-center px-4 lg:px-8 border-b border-ink-200
                       bg-white/85 backdrop-blur-md sticky top-0 z-20 shadow-flat shrink-0"
                    >
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden h-9 w-9 rounded-md flex items-center justify-center
                         text-ink-700 hover:text-ink-900 hover:bg-ink-100 transition-colors mr-2"
                            aria-label="Ouvrir le menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        {/* Breadcrumb */}
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div
                                className="h-8 w-8 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
                                style={{
                                    background:
                                        "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                                    boxShadow:
                                        "inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)",
                                }}
                            >
                                {currentItem?.icon && (
                                    <currentItem.icon
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.4}
                                    />
                                )}
                            </div>
                            <div className="min-w-0 leading-tight">
                                <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">
                                    {currentSection}
                                </div>
                                <div className="font-display text-lg text-ink-900 leading-none truncate">
                                    {currentItem?.label || "Tableau de bord"}
                                </div>
                            </div>
                        </div>

                        {/* Right side */}
                        <div className="ml-auto flex items-center gap-3">
                            <EmailsBellBadge />
                            <CallActiveBadge />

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

                            <div
                                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full
                           bg-emerald-50 border border-emerald-200 text-[10px] font-bold uppercase
                           tracking-wider text-emerald-700"
                            >
                                <span className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-60" />
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-success" />
                                </span>
                                En ligne
                            </div>
                        </div>
                    </header>

                    {/* ─ Page content ─ */}
                    <main className="flex-1 overflow-y-auto animate-fade-in">
                        <div className="p-4 lg:p-8 max-w-[1500px] mx-auto">
                            {children ?? <Outlet />}
                        </div>
                    </main>
                </div>
                <CallShell />
                
            </div>
        </CallProvider>
    );
}
