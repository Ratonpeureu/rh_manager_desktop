import React, { useEffect, useMemo, useState, useRef, Fragment } from "react";
import {
    FileText,
    FileSpreadsheet,
    Video,
    Mail,
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Pause,
    Play,
    Calendar as CalendarIcon,
    Clock,
    Activity,
    Sparkles,
    Bell,
    Calendar,
    CheckCircle2,
    MailOpen,
    ShieldCheck,
    Wallet,
    TrendingUp,
    Lock,
} from "lucide-react";
import {
    useApi,
    currentPeriode,
    fmtFcfa,
    type HeuresSupMois,
    type BulletinResume,
    type SecurePackageMeta,
} from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Panel, EmptyState } from "../components/Panel";
import { Badge } from "../components/Badge";
import { Skeleton, SkeletonList } from "../components/Skeleton";
import { useFetch } from "../lib/useFetch";
import { useAppData } from "../contexts/AppDataContext";
type Props = {
    pendingForms?: any[];
    pendingFormsLoading?: boolean;
    onNavigate?: (k: any) => void;
    onOpenForm?: (a: any) => void;
};
export function Dashboard({ onNavigate, onOpenForm }: Props = {}) {
    const go = (route: string) => {
        const key = route.replace("/", "") || "dashboard";
        onNavigate?.(key);
    };
    const { user } = useAuth();
    const { pendingForms, pendingFormsLoading } = useAppData();
    const periode = currentPeriode();
    // ── Fetchs sécurisés (annulés au unmount / changement session) ──
    const { data: demandes, loading: lD } = useFetch<any[]>("/demandes", []);
    const { data: meets, loading: lM } = useFetch<any[]>("/meets", []);
    const { data: emails, loading: lE } = useFetch<any[]>("/emails", []);
    const { data: pointages } = useFetch<any[]>("/pointages?limit=1", []);
    const { data: heuresSup } = useFetch<HeuresSupMois>(
        `/heures-sup?periode=${periode}`,
        null as any,
    );
    const { data: bulletins } = useFetch<BulletinResume[]>("/bulletins", []);
    const { data: securePkgs } = useFetch<SecurePackageMeta[]>(
        "/secure-send/received",
        [],
    );
    const today = useMemo(
        () =>
            new Date().toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric",
            }),
        [],
    );
    const pendingDemandes = (demandes || []).filter(
        (d) => d.statut === "en_attente",
    );
    const upcomingMeets = useMemo(() => {
        return (meets || [])
            .filter((m) => m.status === "planned")
            .sort((a, b) => {
                const aT = a.scheduled_at
                    ? new Date(a.scheduled_at).getTime()
                    : Infinity;
                const bT = b.scheduled_at
                    ? new Date(b.scheduled_at).getTime()
                    : Infinity;
                return aT - bT;
            });
    }, [meets]);
    const nextMeet = upcomingMeets[0];
    const unreadEmails = (emails || []).filter((e) => !e.is_read);
    const todayPointage = (pointages || [])[0];
    const lastBulletin = (bulletins || [])[0];
    const securePending = (securePkgs || []).filter(
        (p) => !p.is_opened && !p.is_revoked && !p.is_expired,
    );
    const loading = lD || lM || lE;
    const openForm = (a: any) =>
        onOpenForm ? onOpenForm(a) : go("formulaires");
    return (
        <div className="space-y-6">
            {/* HERO */}
            <div
                className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-raise"
                style={{
                    boxShadow:
                        "0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)",
                }}
            >
                <div
                    className="pointer-events-none absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full opacity-50 blur-3xl"
                    style={{
                        background:
                            "radial-gradient(circle, rgba(245,197,24,0.4) 0%, transparent 60%)",
                    }}
                />

                <div className="pointer-events-none absolute inset-0 bg-dotted bg-dot-18 opacity-40" />
                <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
                            Espace employé · en direct
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">
                            Bonjour{" "}
                            <span className="font-display italic font-normal">
                                {user?.prenom || ""}
                            </span>
                            ,
                            <span className="relative inline-block ml-2">
                                <span className="relative z-10 capitalize">
                                    {today}
                                </span>
                                <span
                                    className="absolute left-0 right-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                                    style={{
                                        background:
                                            "linear-gradient(90deg, #F5C518 0%, transparent 100%)",
                                    }}
                                />
                            </span>
                        </h1>
                        <p className="mt-2 text-sm text-ink-500 max-w-xl">
                            Votre journée en un coup d'œil — pointage, paie,
                            formulaires et messagerie synchronisés.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            onClick={() => go("/pointages")}
                            className="btn-accent shadow-glow-y"
                        >
                            <Clock className="w-4 h-4" /> Pointage
                        </button>
                        <button
                            onClick={() => go("/reunions")}
                            className="btn-outline"
                        >
                            <CalendarIcon className="w-4 h-4" /> Réunions
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI */}
            {loading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[0, 1, 2, 3].map((i) => (
                        <Skeleton key={i} height="h-32" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard
                        label="Demandes en attente"
                        value={pendingDemandes.length}
                        sub={
                            pendingDemandes.length === 0
                                ? "aucune en attente"
                                : "à suivre"
                        }
                        Icon={FileText}
                        gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
                        solid="#EF4444"
                        delay={0}
                        onClick={() => go("/demandes")}
                    />

                    <KpiCard
                        label="Formulaires à remplir"
                        value={pendingForms.length}
                        sub={
                            pendingForms.length === 0
                                ? "tout à jour"
                                : "à compléter"
                        }
                        Icon={FileSpreadsheet}
                        gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
                        solid="#F5C518"
                        delay={80}
                        onClick={() => go("/formulaires")}
                    />

                    <KpiCard
                        label="Réunions planifiées"
                        value={upcomingMeets.length}
                        sub={
                            nextMeet
                                ? `prochaine ${fmtRelativeFuture(nextMeet.scheduled_at)}`
                                : "aucune planifiée"
                        }
                        Icon={Video}
                        gradient="linear-gradient(135deg, #22D3EE 0%, #0891B2 100%)"
                        solid="#06B6D4"
                        delay={160}
                        onClick={() => go("/reunions")}
                    />

                    <KpiCard
                        label="Messages non lus"
                        value={unreadEmails.length}
                        sub={
                            unreadEmails.length === 0 ? "boîte vide" : "à lire"
                        }
                        Icon={Mail}
                        gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
                        solid="#10B981"
                        delay={240}
                        onClick={() => go("/messagerie")}
                    />
                </div>
            )}

            {/* PAIE / HS / SECURE */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <HeuresSupCard
                    hs={heuresSup}
                    loading={heuresSup === null}
                    onOpen={() => go("/pointages")}
                />

                <BulletinCard
                    bulletin={lastBulletin}
                    loading={bulletins === null}
                    onOpen={() => go("/bulletins")}
                />

                <SecureCard
                    count={securePending.length}
                    loading={securePkgs === null}
                    onOpen={() => go("/messagerie")}
                />
            </div>

            {/* MAIN GRID — formulaires + pointage du jour + dernier email */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2">
                    <Panel
                        title="Formulaires à remplir"
                        subtitle={
                            pendingFormsLoading
                                ? ""
                                : `${pendingForms.length} en attente`
                        }
                        icon={<FileSpreadsheet className="w-4 h-4" />}
                        right={
                            pendingForms.length > 0 && (
                                <button
                                    onClick={() => go("/formulaires")}
                                    className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1 transition-colors"
                                >
                                    Voir tous <ArrowRight className="w-3 h-3" />
                                </button>
                            )
                        }
                    >
                        {pendingFormsLoading ? (
                            <SkeletonList count={3} height="h-16" />
                        ) : pendingForms.length === 0 ? (
                            <EmptyState
                                title="Tout est à jour"
                                description="Vous avez répondu à tous les formulaires qui vous sont assignés."
                                icon={<CheckCircle2 className="w-7 h-7" />}
                            />
                        ) : (
                            <div className="space-y-2">
                                {pendingForms.slice(0, 4).map((a, i) => (
                                    <FormRow
                                        key={a.assignment_id}
                                        a={a}
                                        delay={i * 40}
                                        onOpen={() => openForm(a)}
                                    />
                                ))}
                            </div>
                        )}
                    </Panel>
                </div>

                <div className="space-y-5">
                    <Panel
                        title="Aujourd'hui"
                        subtitle="Pointage du jour"
                        icon={<Clock className="w-4 h-4" />}
                    >
                        <PointageTimeline
                            pointage={todayPointage}
                            loading={pointages === null}
                        />
                    </Panel>

                    <Panel
                        title="Dernier message"
                        icon={<Mail className="w-4 h-4" />}
                        right={
                            emails &&
                            emails.length > 0 && (
                                <button
                                    onClick={() => go("/messagerie")}
                                    className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1 transition-colors"
                                >
                                    Boîte <ArrowRight className="w-3 h-3" />
                                </button>
                            )
                        }
                    >
                        {emails === null ? (
                            <Skeleton height="h-16" />
                        ) : emails.length === 0 ? (
                            <EmptyState
                                title="Boîte vide"
                                description="Aucun message pour le moment."
                                icon={<MailOpen className="w-6 h-6" />}
                            />
                        ) : (
                            (() => {
                                const last = emails[0];
                                return (
                                    <button
                                        onClick={() => go("/messagerie")}
                                        className="w-full text-left flex items-start gap-3 p-3 rounded-xl hover:bg-ink-50 transition-colors"
                                    >
                                        <div
                                            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-ink-900 shadow-raise"
                                            style={{
                                                background:
                                                    "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                                            }}
                                        >
                                            {(last.sender || "?")
                                                .slice(0, 2)
                                                .toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`text-sm truncate ${last.is_read ? "font-medium text-ink-700" : "font-semibold text-ink-900"}`}
                                                >
                                                    {last.sender}
                                                </span>
                                                {!last.is_read && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-accent-500 shrink-0" />
                                                )}
                                            </div>
                                            <div
                                                className={`text-sm truncate ${last.is_read ? "text-ink-500" : "text-ink-900 font-medium"}`}
                                            >
                                                {last.subject}
                                            </div>
                                            <div className="text-[11px] text-ink-400 mt-0.5">
                                                {fmtRelative(last.timestamp)}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })()
                        )}
                    </Panel>
                </div>
            </div>

            {/* DEMANDES + NOTIFS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Panel
                    title="Demandes récentes"
                    subtitle={demandes ? `${demandes.length} au total` : ""}
                    icon={<FileText className="w-4 h-4" />}
                    right={
                        <button
                            onClick={() => go("/demandes")}
                            className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1 transition-colors"
                        >
                            Voir toutes <ArrowRight className="w-3 h-3" />
                        </button>
                    }
                >
                    {demandes === null ? (
                        <SkeletonList count={3} height="h-12" />
                    ) : demandes.length === 0 ? (
                        <EmptyState
                            title="Aucune demande"
                            description="Vos congés, RTT et autres demandes apparaîtront ici."
                        />
                    ) : (
                        <div className="space-y-2">
                            {demandes.slice(0, 4).map((d, i) => (
                                <DemandeRow key={d.id} d={d} delay={i * 40} />
                            ))}
                        </div>
                    )}
                </Panel>

                <Panel
                    title="Notifications"
                    icon={<Bell className="w-4 h-4" />}
                >
                    {unreadEmails.length === 0 &&
                    pendingForms.length === 0 &&
                    pendingDemandes.length === 0 &&
                    securePending.length === 0 ? (
                        <EmptyState
                            title="Tout est calme"
                            description="Aucune action requise pour le moment."
                            icon={<CheckCircle2 className="w-7 h-7" />}
                        />
                    ) : (
                        <div className="space-y-2">
                            {securePending.length > 0 && (
                                <AlertRow
                                    icon={ShieldCheck}
                                    gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)"
                                    solid="#1F2937"
                                    title={`${securePending.length} message${securePending.length > 1 ? "s" : ""} sécurisé${securePending.length > 1 ? "s" : ""}`}
                                    description="À ouvrir avec le code communiqué hors-bande."
                                    onClick={() => go("/messagerie")}
                                />
                            )}
                            {pendingForms.length > 0 && (
                                <AlertRow
                                    icon={FileSpreadsheet}
                                    gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
                                    solid="#F5C518"
                                    title={`${pendingForms.length} formulaire${pendingForms.length > 1 ? "s" : ""} à remplir`}
                                    description="Pensez à y répondre avant l'échéance."
                                    onClick={() => go("/formulaires")}
                                />
                            )}
                            {unreadEmails.length > 0 && (
                                <AlertRow
                                    icon={Mail}
                                    gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
                                    solid="#10B981"
                                    title={`${unreadEmails.length} message${unreadEmails.length > 1 ? "s" : ""} non lu${unreadEmails.length > 1 ? "s" : ""}`}
                                    description="Consultez votre boîte interne."
                                    onClick={() => go("/messagerie")}
                                />
                            )}
                            {pendingDemandes.length > 0 && (
                                <AlertRow
                                    icon={FileText}
                                    gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
                                    solid="#F59E0B"
                                    title={`${pendingDemandes.length} demande${pendingDemandes.length > 1 ? "s" : ""} en attente`}
                                    description="Réponse RH à venir."
                                    onClick={() => go("/demandes")}
                                />
                            )}
                        </div>
                    )}
                </Panel>
            </div>
        </div>
    );
}
/* ─── NOUVEAU : Carte Heures Sup ──────────────────────────────────── */
function HeuresSupCard({
    hs,
    loading,
    onOpen,
}: {
    hs: HeuresSupMois | null;
    loading: boolean;
    onOpen: () => void;
}) {
    if (loading) return <Skeleton height="h-32" />;
    const total = hs?.total_heures_sup ?? 0;
    const travaillees = hs?.total_heures_travaillees ?? 0;
    return (
        <button
            onClick={onOpen}
            className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 text-left transition-all hover:-translate-y-1 hover:shadow-raise-lg"
            style={{
                boxShadow:
                    "0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)",
            }}
        >
            <div
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
                style={{
                    background:
                        "radial-gradient(circle, #8B5CF655 0%, transparent 70%)",
                }}
            />

            <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
                        Heures sup. ce mois
                    </p>
                    <p className="mt-2 text-3xl font-black tracking-tight text-ink-900 tabular-nums">
                        {total.toFixed(1)}
                        <span className="text-lg text-ink-500 font-bold">
                            h
                        </span>
                    </p>
                    <p className="mt-1.5 text-xs text-ink-500">
                        sur {travaillees.toFixed(1)}h travaillées
                    </p>
                </div>
                <div
                    className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
                    style={{
                        background:
                            "linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)",
                    }}
                >
                    <TrendingUp className="w-6 h-6" strokeWidth={2.4} />
                </div>
            </div>
            <div
                className="absolute left-0 right-0 bottom-0 h-1"
                style={{
                    background:
                        "linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)",
                }}
            />
        </button>
    );
}
/* ─── NOUVEAU : Carte dernier Bulletin ────────────────────────────── */
function BulletinCard({
    bulletin,
    loading,
    onOpen,
}: {
    bulletin?: BulletinResume;
    loading: boolean;
    onOpen: () => void;
}) {
    if (loading) return <Skeleton height="h-32" />;
    return (
        <button
            onClick={onOpen}
            className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 text-left transition-all hover:-translate-y-1 hover:shadow-raise-lg"
            style={{
                boxShadow:
                    "0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)",
            }}
        >
            <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
                        Dernier bulletin
                    </p>
                    {bulletin ? (
                        <>
                            <p className="mt-2 text-2xl font-black tracking-tight text-ink-900 tabular-nums leading-tight">
                                {fmtFcfa(bulletin.net_a_payer)}
                            </p>
                            <p className="mt-1.5 text-xs text-ink-500">
                                Net · {bulletin.periode} ·{" "}
                                <Badge
                                    label={bulletin.statut}
                                    tone={
                                        bulletin.statut === "paye"
                                            ? "success"
                                            : "warn"
                                    }
                                />
                            </p>
                        </>
                    ) : (
                        <>
                            <p className="mt-2 text-2xl font-black tracking-tight text-ink-400 leading-tight">
                                —
                            </p>
                            <p className="mt-1.5 text-xs text-ink-500">
                                Aucun bulletin disponible
                            </p>
                        </>
                    )}
                </div>
                <div
                    className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
                    style={{
                        background:
                            "linear-gradient(135deg, #34D399 0%, #059669 100%)",
                    }}
                >
                    <Wallet className="w-6 h-6" strokeWidth={2.4} />
                </div>
            </div>
            <div
                className="absolute left-0 right-0 bottom-0 h-1"
                style={{
                    background:
                        "linear-gradient(135deg, #34D399 0%, #059669 100%)",
                }}
            />
        </button>
    );
}
/* ─── NOUVEAU : Carte Sécurité ────────────────────────────────────── */
function SecureCard({
    count,
    loading,
    onOpen,
}: {
    count: number;
    loading: boolean;
    onOpen: () => void;
}) {
    if (loading) return <Skeleton height="h-32" />;
    return (
        <button
            onClick={onOpen}
            className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 text-left transition-all hover:-translate-y-1 hover:shadow-raise-lg"
            style={{
                boxShadow:
                    "0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)",
            }}
        >
            <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
                        Paquets sécurisés
                    </p>
                    <p className="mt-2 text-3xl font-black tracking-tight text-ink-900 tabular-nums">
                        {count}
                    </p>
                    <p className="mt-1.5 text-xs text-ink-500">
                        {count === 0 ? "aucun en attente" : "à déchiffrer"}
                    </p>
                </div>
                <div
                    className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
                    style={{
                        background:
                            "linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)",
                    }}
                >
                    <ShieldCheck className="w-6 h-6" strokeWidth={2.4} />
                </div>
            </div>
            <div
                className="absolute left-0 right-0 bottom-0 h-1"
                style={{
                    background:
                        "linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)",
                }}
            />
        </button>
    );
}
/* ─── KPI Card ─────────────────────────────────────────────────────── */
function KpiCard({
    label,
    value,
    sub,
    Icon,
    gradient,
    solid,
    delay = 0,
    onClick,
}: {
    label: string;
    value: number | string;
    sub?: string;
    Icon: any;
    gradient: string;
    solid: string;
    delay?: number;
    onClick?: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
            style={{
                animationDelay: `${delay}ms`,
                animationFillMode: "both",
                boxShadow:
                    "0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)",
            }}
        >
            <div
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
                style={{
                    background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`,
                }}
            />

            <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
                        {label}
                    </p>
                    <p className="mt-2 text-4xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
                        {value}
                    </p>
                    {sub && (
                        <p className="mt-1.5 text-xs text-ink-500">{sub}</p>
                    )}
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
            <div
                className="absolute left-0 right-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
                style={{
                    background: gradient,
                }}
            />
        </button>
    );
}
function FormRow({
    a,
    delay,
    onOpen,
}: {
    a: any;
    delay: number;
    onOpen: () => void;
}) {
    return (
        <button
            onClick={onOpen}
            className="w-full text-left flex items-center gap-3 px-3 py-3 rounded-xl border border-ink-150 hover:border-accent-300 hover:bg-accent-50/40 transition-all animate-fade-in"
            style={{
                animationDelay: `${delay}ms`,
                animationFillMode: "both",
            }}
        >
            <div
                className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-ink-900 shadow-raise"
                style={{
                    background:
                        "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                }}
            >
                <FileSpreadsheet className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-ink-900 truncate">
                    {a.form_name}
                </div>
                <div className="text-[11px] text-ink-500 mt-0.5">
                    {a.form_type || "standard"} · Assigné{" "}
                    {fmtRelative(a.assigned_at)}
                </div>
            </div>
            <div className="shrink-0">
                {a.is_anonymous ? (
                    <Badge label="Anonyme" tone="accent" />
                ) : a.is_public ? (
                    <Badge label="Public" tone="success" />
                ) : (
                    <Badge label="Nominatif" />
                )}
            </div>
            <ArrowRight className="w-4 h-4 text-ink-400 shrink-0" />
        </button>
    );
}
function DemandeRow({ d, delay }: { d: any; delay: number }) {
    const tone =
        d.statut === "en_attente"
            ? "warn"
            : ["approuvé", "approuve", "approved"].includes(d.statut)
              ? "success"
              : ["refusé", "refuse", "refused"].includes(d.statut)
                ? "danger"
                : "neutral";
    const label =
        d.statut === "en_attente"
            ? "En attente"
            : ["approuvé", "approuve", "approved"].includes(d.statut)
              ? "Approuvé"
              : ["refusé", "refuse", "refused"].includes(d.statut)
                ? "Refusé"
                : d.statut;
    return (
        <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-ink-150 hover:bg-ink-50 transition-colors animate-fade-in"
            style={{
                animationDelay: `${delay}ms`,
                animationFillMode: "both",
            }}
        >
            <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-ink-900 capitalize">
                    {d.type_demande}
                </div>
                <div className="text-[11px] text-ink-500 tabular-nums mt-0.5">
                    {fmtD(d.date_debut)} → {fmtD(d.date_fin)}
                </div>
            </div>
            <Badge label={label} tone={tone as any} />
        </div>
    );
}
function AlertRow({
    icon: Icon,
    gradient,
    solid,
    title,
    description,
    onClick,
}: {
    icon: any;
    gradient: string;
    solid: string;
    title: string;
    description: string;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className="relative w-full text-left pl-3 pr-3 py-2.5 rounded-xl border border-ink-200/60 bg-white hover:shadow-raise transition-all animate-fade-in"
        >
            <span
                className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                style={{
                    background: gradient,
                }}
            />

            <div className="ml-2 flex items-start gap-3">
                <div
                    className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-raise"
                    style={{
                        background: gradient,
                        boxShadow: `0 4px 10px -2px ${solid}80`,
                    }}
                >
                    <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900 truncate">
                        {title}
                    </p>
                    <p className="text-[11px] text-ink-500 line-clamp-1">
                        {description}
                    </p>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-400 shrink-0" />
            </div>
        </button>
    );
}
function PointageTimeline({
    pointage,
    loading,
}: {
    pointage: any;
    loading: boolean;
}) {
    if (loading) return <Skeleton height="h-20" />;
    const slots = [
        {
            label: "08:00",
            time: "08:00",
            kind: "arrive" as const,
        },
        {
            label: "12:30",
            time: "12:30",
            kind: "pause-start" as const,
        },
        {
            label: "13:30",
            time: "13:30",
            kind: "pause-end" as const,
        },
        {
            label: "17:00",
            time: "17:00",
            kind: "depart" as const,
        },
    ];

    const arrivee = pointage?.heure_arrivee;
    const depart = pointage?.heure_depart;
    const filled = (slot: (typeof slots)[0]) => {
        if (!arrivee) return false;
        if (slot.kind === "arrive") return !!arrivee;
        if (slot.kind === "depart") return !!depart;
        return !!arrivee && !depart && nowAfter(slot.time);
    };
    const currentLabel = !arrivee
        ? "Pas encore pointé"
        : depart
          ? `Journée terminée · ${arrivee} → ${depart}`
          : `Au travail depuis ${arrivee}`;
    return (
        <div>
            <div className="text-xs text-ink-500 mb-3">{currentLabel}</div>
            <div className="flex items-center gap-0 px-2">
                {slots.map((s, i) => {
                    const isFilled = filled(s);
                    return (
                        <Fragment key={i}>
                            <div className="flex flex-col items-center gap-1.5 shrink-0">
                                <div
                                    className={`w-3 h-3 rounded-full transition-all ${isFilled ? "shadow-raise" : ""}`}
                                    style={{
                                        background: isFilled
                                            ? "linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)"
                                            : "transparent",
                                        border: isFilled
                                            ? "none"
                                            : "1.5px solid #BFBBA8",
                                    }}
                                />

                                <div className="text-[10px] text-ink-500 font-mono tabular-nums">
                                    {s.label}
                                </div>
                            </div>
                            {i < slots.length - 1 && (
                                <div
                                    className="flex-1 h-px mb-4"
                                    style={{
                                        background: filled(slots[i + 1])
                                            ? "linear-gradient(90deg, #F5C518 0%, #D9A60D 100%)"
                                            : "#E5E3D6",
                                    }}
                                />
                            )}
                        </Fragment>
                    );
                })}
            </div>
        </div>
    );
}
function nowAfter(t: string): boolean {
    const [h, m] = t.split(":").map(Number);
    const now = new Date();
    return (
        now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m)
    );
}
function fmtD(s?: string): string {
    if (!s) return "—";
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
    });
}
function fmtRelative(s?: string): string {
    if (!s) return "—";
    const d = new Date(s).getTime();
    const diff = Math.round((Date.now() - d) / 1000);
    if (diff < 60) return "à l'instant";
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    return `il y a ${Math.floor(diff / 86400)} j`;
}
function fmtRelativeFuture(iso?: string): string {
    if (!iso) return "";
    const d = new Date(iso).getTime();
    const diff = Math.round((d - Date.now()) / 1000);
    if (diff < 0) return "dépassée";
    if (diff < 3600) return `dans ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `dans ${Math.floor(diff / 3600)} h`;
    return `dans ${Math.floor(diff / 86400)} j`;
}
