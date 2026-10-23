import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
    ShieldCheck,
    ArrowRight,
    CheckCircle2,
    Shield,
    Globe,
    Zap,
    Clock,
    CalendarDays,
    Users,
    FileText,
    BarChart3,
    Scale,
    MessageSquare,
    Bell,
    Badge,
    Database,
    CalendarCheck,
    FileSignature,
    Check,
    ShieldAlert,
    KeyRound,
    Network,
    UserX,
    Lock,
    FileSpreadsheet,
    Play,
    Coffee,
    LogOut,
    LogIn,
    MousePointerClick,
    ExternalLink,
    Calculator,
    GitBranch,
    Layers,
    Receipt,
    Percent,
    Banknote,
    Smartphone,
    Sparkles,
    Server,
    Cloud,
    Wallet,
    CreditCard,
    TrendingDown,
} from "lucide-react";
import logoRhManager from "../assets/logo.webp";
import { Header } from "@/components/home_components/sections/Header";
import { HomeJobPreview } from "@/components/home_components/sections/HomeJobPreview";

import img1 from "../assets/images_h/images_1.webp";
import img2 from "../assets/images_h/images_2.webp";
import img3 from "../assets/images_h/images_3.webp";
import img4 from "../assets/images_h/images_4.webp";
import img5 from "../assets/images_h/images_5.webp";
import img6 from "../assets/images_h/images_6.webp";
import img7 from "../assets/images_h/images_7.webp";
import { HomeBlogPreview } from "../components/home_components/sections/HomeBlogPreview";

import { HomeSection } from "@/components/HomeSection";
import { Link } from "react-router-dom";
import { DemoEmpApp } from "../demo_emp/App";
import { Footer } from '../components/home_components/sections/footer';
/* Chemins corrigés : tout est sous components/home_components/ */
import { HomePhotoBand } from "../components/home_components/sections/HomePhotoBand";
import { HomeFloatingPhoto } from "../components/home_components/sections/HomeFloatingPhoto";
import { ExtensionsShowcase } from "../components/home_components/sections/ExtensionsShowcase";
import { FooterExtensions } from "../components/home_components/sections/FooterExtension";
import { ModulesShowcase } from "../components/home_components/sections/ModulesShowcase";
import { RegimeRegles } from "../components/home_components/sections/RegimeRegles";

const PRIX_PAR_EMPLOYE = 2000; // FCFA / employé / mois
const PRIX_FORFAIT = 25000; // FCFA / mois (illimité)
const PALIERS = [1, 3, 6, 12];
const DUREES = [1, 3, 6, 12];

function formatFCFA(n: number) {
    return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

// Mois offerts sur les longs engagements
function moisOfferts(mois: number) {
    if (mois === 12) return 2;
    if (mois === 6) return 1;
    return 0;
}

/* ============================================================
   DÉMARCATIONS À BASE DE FORMES (remplacent les traits)
   ============================================================ */

// Vague douce — transition fluide entre deux sections
function WaveDivider({
    flip = false,
    fill = "#ffffff",
    bg = "transparent",
}: {
    flip?: boolean;
    fill?: string;
    bg?: string;
}) {
    return (
        <div
            aria-hidden="true"
            className="relative w-full leading-none overflow-hidden"
            style={{
                background: bg,
                transform: flip ? "rotate(180deg)" : "none",
            }}
        >
            <svg
                className="block w-full h-[60px] md:h-[90px]"
                viewBox="0 0 1440 90"
                preserveAspectRatio="none"
            >
                <path
                    d="M0,45 C240,90 480,0 720,25 C960,50 1200,90 1440,55 L1440,90 L0,90 Z"
                    fill={fill}
                />
            </svg>
        </div>
    );
}

// Démarcation "diagonale + point" minimaliste impactante (remplace divider-y)
function AngleDivider() {
    return (
        <div aria-hidden="true" className="w-full py-10">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex items-center gap-4">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-ink-200 to-ink-300" />
                    <span className="h-2.5 w-2.5 rotate-45 bg-accent-500 shadow-flat" />
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-ink-200 to-ink-300" />
                </div>
            </div>
        </div>
    );
}

/* ============================================================
   ÉLÉMENTS PHOTO DYNAMIQUES (décalés, jamais en colonne)
   ============================================================ */

// Accent photo en saignée dans une section dense (asymétrique)
// isolate : le calque -z-0 ne peut plus peindre par-dessus la section précédente
function InlinePhotoAccent({
    src,
    alt,
    side = "right",
}: {
    src: string;
    alt: string;
    side?: "left" | "right";
}) {
    return (
        <motion.figure
            initial={{ opacity: 0, x: side === "right" ? 30 : -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={`relative isolate my-10 ${
                side === "right" ? "ml-auto" : "mr-auto"
            } w-full md:w-[62%]`}
        >
            <div
                className={`absolute -inset-2 bg-accent-100 rounded-3xl -z-0 ${
                    side === "right" ? "rotate-2" : "-rotate-2"
                }`}
                aria-hidden="true"
            />
            <img
                src={src}
                alt={alt}
                loading="lazy"
                className="relative z-10 w-full h-[260px] md:h-[320px] object-cover rounded-2xl border border-ink-200 shadow-raise"
            />
        </motion.figure>
    );
}

type Formule = "par_employe" | "forfait" | "sur_mesure";
type Method = "virement" | "paypal";

function PricingSection() {
    const [formule, setFormule] = useState<Formule>("forfait");
    const [palier, setPalier] = useState<number>(3);
    const [mois, setMois] = useState<number>(3);
    const [method, setMethod] = useState<Method>("paypal");

    const sim = useMemo(() => {
        if (formule === "sur_mesure") {
            return { total: 0, mensuel: 0, offerts: 0, surDevis: true };
        }
        const base =
            formule === "forfait" ? PRIX_FORFAIT : PRIX_PAR_EMPLOYE * palier;
        const offerts = moisOfferts(mois);
        const moisFactures = Math.max(mois - offerts, 1);
        const total = base * moisFactures;
        const mensuel = Math.round(total / mois);
        return { total, mensuel, offerts, surDevis: false };
    }, [formule, palier, mois]);

    return (
        <section id="pricing" className="py-24 bg-ink-50 border-t border-ink-200">
            <div className="max-w-7xl mx-auto px-6">
                <SectionHeader
                    eyebrow="Tarifs"
                    title="Une tarification simple, adaptée à votre structure"
                    description="Choisissez votre formule, votre durée d'engagement et votre mode de paiement. Le récapitulatif se met à jour en temps réel."
                    align="center"
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* ===== Colonne configuration ===== */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Type de formule */}
                        <div className="panel p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Sparkles className="h-4 w-4 text-accent-600" />
                                <span className="label-micro !mb-0">
                                    Type de formule
                                </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <FormuleCard
                                    active={formule === "forfait"}
                                    onClick={() => setFormule("forfait")}
                                    Icon={Sparkles}
                                    title="Forfait illimité"
                                    subtitle="Employés illimités"
                                    hint={`${formatFCFA(PRIX_FORFAIT)} / mois`}
                                />
                                <FormuleCard
                                    active={formule === "par_employe"}
                                    onClick={() => setFormule("par_employe")}
                                    Icon={Users}
                                    title="Par employé"
                                    subtitle="Évolutif par paliers"
                                    hint={`${formatFCFA(PRIX_PAR_EMPLOYE)} / employé`}
                                />
                                <FormuleCard
                                    active={formule === "sur_mesure"}
                                    onClick={() => setFormule("sur_mesure")}
                                    Icon={Server}
                                    title="Sur mesure"
                                    subtitle="Local / On-premise"
                                    hint="Sur devis"
                                />
                            </div>
                        </div>

                        {/* Paliers — uniquement par_employe */}
                        {formule === "par_employe" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Users className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Nombre d'employés
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {PALIERS.map((p) => (
                                        <SelectTile
                                            key={p}
                                            active={palier === p}
                                            onClick={() => setPalier(p)}
                                        >
                                            <span className="font-display text-2xl text-ink-900 leading-none">
                                                {p}
                                            </span>
                                            <span className="text-[11px] uppercase tracking-wider font-bold text-ink-500 mt-1">
                                                {p > 1 ? "employés" : "employé"}
                                            </span>
                                        </SelectTile>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Durée — sauf sur_mesure */}
                        {formule !== "sur_mesure" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Clock className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Durée d'engagement
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {DUREES.map((m) => {
                                        const off = moisOfferts(m);
                                        return (
                                            <SelectTile
                                                key={m}
                                                active={mois === m}
                                                onClick={() => setMois(m)}
                                            >
                                                <span className="font-display text-2xl text-ink-900 leading-none">
                                                    {m}
                                                </span>
                                                <span className="text-[11px] uppercase tracking-wider font-bold text-ink-500 mt-1">
                                                    {m > 1 ? "mois" : "mois"}
                                                </span>
                                                {off > 0 && (
                                                    <span className="tag-success mt-2 inline-flex items-center gap-1">
                                                        <TrendingDown className="h-3 w-3" />
                                                        +{off} offert
                                                        {off > 1 ? "s" : ""}
                                                    </span>
                                                )}
                                            </SelectTile>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Méthode de paiement — sauf sur_mesure */}
                        {formule !== "sur_mesure" && (
                            <div className="panel p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <CreditCard className="h-4 w-4 text-accent-600" />
                                    <span className="label-micro !mb-0">
                                        Mode de paiement
                                    </span>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <MethodTile
                                        active={method === "paypal"}
                                        onClick={() => setMethod("paypal")}
                                        Icon={CreditCard}
                                        title="Carte bancaire"
                                        subtitle="PayPal · Visa, Mastercard"
                                    />
                                    <MethodTile
                                        active={method === "virement"}
                                        onClick={() => setMethod("virement")}
                                        Icon={Wallet}
                                        title="Virement bancaire"
                                        subtitle="Local · Devise FCFA"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Bandeau Cloud → On-premise (mise en évidence) */}
                        <div className="panel-accent p-6">
                            <div className="flex items-start gap-4">
                                <div className="h-11 w-11 rounded-lg bg-white border border-ink-200 flex items-center justify-center shadow-flat shrink-0">
                                    <Server className="h-5 w-5 text-accent-600" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <h3 className="font-display text-xl text-ink-900">
                                            Cloud aujourd'hui, autonomie totale
                                            demain
                                        </h3>
                                        <span className="tag-accent">
                                            Formule sur mesure
                                        </span>
                                    </div>
                                    <p className="text-sm text-ink-600 leading-relaxed mb-4">
                                        rh_manager fonctionne par défaut{" "}
                                        <strong>en mode cloud</strong> géré et
                                        sécurisé. Mais il peut aussi être{" "}
                                        <strong>
                                            installé directement sur
                                            l'infrastructure réseau de votre
                                            entreprise
                                        </strong>{" "}
                                        — en local, sur vos propres serveurs,
                                        pour une{" "}
                                        <strong>
                                            maîtrise et une autonomie totales
                                        </strong>{" "}
                                        de vos données RH sensibles.
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Cloud className="h-3.5 w-3.5 text-accent-600" />
                                            Cloud managé
                                        </span>
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Server className="h-3.5 w-3.5 text-accent-600" />
                                            On-premise / réseau local
                                        </span>
                                        <span className="tag inline-flex items-center gap-1.5">
                                            <Network className="h-3.5 w-3.5 text-accent-600" />
                                            Données 100 % chez vous
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ===== Récapitulatif sticky ===== */}
                    <div>
                        <div className="lg:sticky lg:top-24 panel p-6">
                            <div className="flex items-center gap-2 mb-5">
                                <Check className="h-4 w-4 text-accent-600" />
                                <span className="label-micro !mb-0">
                                    Récapitulatif
                                </span>
                            </div>

                            <div className="space-y-3">
                                <RecapRow
                                    label="Formule"
                                    value={
                                        formule === "forfait"
                                            ? "Forfait illimité"
                                            : formule === "par_employe"
                                              ? `Par employé · ${palier} max`
                                              : "Sur mesure (local)"
                                    }
                                />

                                {formule !== "sur_mesure" && (
                                    <>
                                        <RecapRow
                                            label="Durée"
                                            value={`${mois} mois`}
                                            small
                                        />
                                        {sim.offerts > 0 && (
                                            <RecapRow
                                                label="Mois offerts"
                                                value={`+${sim.offerts}`}
                                                small
                                            />
                                        )}
                                        <RecapRow
                                            label="Tarif mensuel"
                                            value={formatFCFA(sim.mensuel)}
                                            small
                                        />
                                        <RecapRow
                                            label="Méthode"
                                            value={
                                                method === "paypal"
                                                    ? "Carte bancaire"
                                                    : "Virement bancaire"
                                            }
                                            small
                                        />
                                    </>
                                )}
                            </div>

                            <div className="border-t border-ink-200 pt-4 mt-4">
                                <div className="flex items-baseline justify-between">
                                    <span className="text-[11px] uppercase tracking-wider font-semibold text-ink-500">
                                        {sim.surDevis
                                            ? "Tarif"
                                            : "Total à régler"}
                                    </span>
                                    <span className="font-display text-2xl text-ink-900 tabular-nums">
                                        {sim.surDevis
                                            ? "Sur devis"
                                            : formatFCFA(sim.total)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2">
                                {sim.surDevis ? (
                                    <Link
                                        to="/signup"
                                        className="btn-accent w-full inline-flex items-center justify-center"
                                    >
                                        Demander un devis
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </Link>
                                ) : (
                                    <Link
                                        to="/signup"
                                        className="btn-accent w-full inline-flex items-center justify-center"
                                    >
                                        {method === "paypal"
                                            ? "Payer par carte"
                                            : "Procéder au virement"}
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </Link>
                                )}
                                <Link
                                    to="/modules"
                                    className="btn-outline w-full inline-flex items-center justify-center"
                                >
                                    Voir les modules
                                </Link>
                            </div>

                            <div className="mt-5 pt-5 border-t border-ink-200 space-y-2 text-[11px] text-ink-500">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                    Paiement sécurisé
                                </div>
                                <div className="flex items-center gap-2">
                                    <Globe className="h-3.5 w-3.5 text-blue-600" />
                                    Conversion EUR au taux BCEAO
                                </div>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5 text-accent-600" />
                                    Accès immédiat après confirmation
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-12 text-center text-sm text-ink-500">
                    Période d'essai gratuite disponible. Aucun moyen de paiement
                    requis pour tester.
                </div>
            </div>
        </section>
    );
}

function FormuleCard({
    active,
    onClick,
    Icon,
    title,
    subtitle,
    hint,
}: {
    active: boolean;
    onClick: () => void;
    Icon: any;
    title: string;
    subtitle: string;
    hint: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover text-left p-5 transition-all ${active ? "border-accent-500 ring-1 ring-accent-500 shadow-raise" : ""}`}
        >
            <div className="flex items-start justify-between mb-3">
                <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center border border-ink-200 shadow-flat ${active ? "bg-accent-50" : "bg-ink-50"}`}
                >
                    <Icon className="h-5 w-5 text-accent-600" />
                </div>
                {active && (
                    <Check className="h-4 w-4 text-accent-600 shrink-0" />
                )}
            </div>
            <div className="font-display text-lg text-ink-900 leading-tight">
                {title}
            </div>
            <div className="text-xs text-ink-500 mt-0.5">{subtitle}</div>
            <div className="text-xs font-semibold text-ink-800 mt-2 tabular-nums">
                {hint}
            </div>
        </button>
    );
}

function SelectTile({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover relative flex flex-col items-center text-center p-4 transition-all ${active ? "border-accent-500 ring-1 ring-accent-500 shadow-raise" : ""}`}
        >
            {active && (
                <Check className="absolute top-2 right-2 h-3.5 w-3.5 text-accent-600" />
            )}
            {children}
        </button>
    );
}

function MethodTile({
    active,
    onClick,
    Icon,
    title,
    subtitle,
}: {
    active: boolean;
    onClick: () => void;
    Icon: any;
    title: string;
    subtitle: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`panel panel-hover text-left p-4 flex items-center gap-3 transition-all ${active ? "border-accent-500 ring-1 ring-accent-500 shadow-raise" : ""}`}
        >
            <div className="h-10 w-10 rounded-lg bg-ink-50 border border-ink-200 flex items-center justify-center shadow-flat shrink-0">
                <Icon className="h-5 w-5 text-accent-600" />
            </div>
            <div className="flex-1">
                <div className="text-sm font-bold text-ink-900">{title}</div>
                <div className="text-xs text-ink-500">{subtitle}</div>
            </div>
            {active && (
                <Check className="h-4 w-4 text-accent-600 shrink-0" />
            )}
        </button>
    );
}

function RecapRow({
    label,
    value,
    small,
}: {
    label: string;
    value: string;
    small?: boolean;
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span
                className={`uppercase tracking-wider font-semibold text-ink-500 ${small ? "text-[10px]" : "text-[11px]"}`}
            >
                {label}
            </span>
            <span
                className={`font-semibold tabular-nums text-ink-900 ${small ? "text-xs" : "text-sm"}`}
            >
                {value}
            </span>
        </div>
    );
}

const FEATURES = [
    {
        title: "Configuration de Paie",
        icon: Calculator,
        color: "text-violet-600",
        bg: "bg-violet-50",
        desc: "Paramétrez les taux légaux sénégalais : IPRES (tranches A & B), CSS maladie + AT/PF, barèmes TRIMF & IR, heures normales et majorations HS — modifiable à tout moment.",
        tags: ["IPRES & CSS", "Barèmes TRIMF/IR", "Régime par défaut"],
    },
    {
        title: "Masse Salariale & Éléments Manuels",
        icon: Receipt,
        color: "text-rose-600",
        bg: "bg-rose-50",
        desc: "Vue comptable agrégée par période (brut, net versé, cotisations, coût total entreprise) et saisie d'avances, acomptes, rappels ou retenues exceptionnelles par employé.",
        tags: ["Coût employeur", "Avances & rappels", "Workflow par statut"],
    },
    {
        title: "Pointage & Présence",
        icon: Clock,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        desc: "Station de badgeage temps réel, pointage rapide/manuel, statistiques et calendrier de présence.",
        tags: ["Arrivée/Départ", "Pauses", "Vue journalière"],
    },
    {
        title: "Gestion des Congés",
        icon: CalendarCheck,
        color: "text-teal-600",
        bg: "bg-teal-50",
        desc: "Demandes de congés, RTT et absences avec workflow d'approbation. Les soldes et jours pris alimentent automatiquement le moteur de paie : proratisation du salaire, retenues et maintien selon le type d'absence.",
        tags: ["Soldes & compteurs", "Validation RH", "Impact paie auto"],
    },
    {
        title: "Contrats de Travail",
        icon: FileSignature,
        color: "text-sky-600",
        bg: "bg-sky-50",
        desc: "Gérez le cycle de vie des contrats : CDI, CDD, période d'essai, avenants et fin de contrat. Type de contrat et statut conditionnent les règles de paie et les alertes d'échéance.",
        tags: ["CDI / CDD", "Période d'essai", "Alertes d'échéance"],
    },
    {
        title: "Suivi & Planning",
        icon: CalendarDays,
        color: "text-blue-600",
        bg: "bg-blue-50",
        desc: "Plannings mensuels et hebdomadaires. Comparaison automatique présence vs planning.",
        tags: ["Taux de présence", "Retards cumulés", "Heures sup"],
    },
    {
        title: "Répertoire Employés",
        icon: Users,
        color: "text-accent-600",
        bg: "bg-accent-50",
        desc: "Fiches complètes, gestion des régimes de paie et moyens de paiement chiffrés.",
        tags: ["Score d'évaluation", "KPI mensuel", "Export Excel"],
    },
    {
        title: "Documents & Formulaires",
        icon: FileText,
        color: "text-amber-600",
        bg: "bg-amber-50",
        desc: "Coffre-fort chiffré. Formulaires (NPS, Humeur) avec rapports et graphiques automatiques.",
        tags: ["Sondages anonymes", "Upload sécurisé"],
    },
    {
        title: "Discipline RH",
        icon: Scale,
        color: "text-rose-600",
        bg: "bg-rose-50",
        desc: "Demandes d'explication, sanctions avec effet sur la paie, jours de mise à pied et recours.",
        tags: ["Avertissements", "Retenues", "Tableau de bord"],
    },
    {
        title: "Communication",
        icon: MessageSquare,
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        desc: "Messagerie interne, visioconférence LiveKit intégrée et assistant Chat IA.",
        tags: ["Emails RH", "Entretiens vidéo", "Chat IA"],
    },
    {
        title: "Notifications Intelligentes",
        icon: Bell,
        color: "text-orange-600",
        bg: "bg-orange-50",
        desc: "Règles automatiques : absences consécutives, anniversaires, retards, fin de contrat.",
        tags: ["Évaluation Celery", "Centre de notifs"],
    },
    {
        title: "Génération de Badges",
        icon: Badge,
        color: "text-purple-600",
        bg: "bg-purple-50",
        desc: "Générez et exportez les badges employés (PDF/PNG) avec le logo de votre entreprise.",
        tags: ["Aperçu temps réel", "Configuration"],
    },
    {
        title: "Import & Migration",
        icon: Database,
        color: "text-slate-600",
        bg: "bg-slate-100",
        desc: "Connectez vos sources externes : SQL, MongoDB, SSH ou import de fichiers chiffrés.",
        tags: ["Migration fluide", "Import chiffré"],
    },
];

function SectionHeader({
    eyebrow,
    title,
    description,
    align = "left",
}: {
    eyebrow: string;
    title: string;
    description: string;
    align?: "left" | "center";
}) {
    return (
        <div
            className={`mb-12 ${align === "center" ? "text-center mx-auto max-w-3xl" : ""}`}
        >
            <div className="label-micro">{eyebrow}</div>
            <h2 className="font-display text-4xl md:text-5xl text-ink-900 tracking-tight leading-[1.1] mb-4">
                {title}
            </h2>
            <p className="text-base md:text-lg text-ink-600 leading-relaxed">
                {description}
            </p>
        </div>
    );
}

export function Home() {
    return (
        <div
            data-prerender-ready=""
            className="min-h-screen w-full bg-ink-50 text-ink-900"
        >
            {/* ===== Header ===== */}
            <Header />
            {/* ===== Hero ===== */}
            <section className="relative pt-24 pb-20 overflow-hidden">
                <div
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[500px] pointer-events-none opacity-40"
                    style={{
                        background:
                            "radial-gradient(circle at top, rgba(245,197,24,0.15) 0%, transparent 70%)",
                    }}
                />
                <div className="max-w-7xl mx-auto px-6 relative z-10">
                    <div className="max-w-4xl mx-auto text-center">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-ink-200 shadow-flat mb-8"
                        >
                            <span className="flex h-2 w-2 rounded-full bg-accent-500 animate-pulse" />
                            <span className="label-micro !mb-0">
                                Plateforme RH tout-en-un · Sénégal
                            </span>
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="font-display text-5xl md:text-7xl leading-[1.05] text-ink-900 tracking-tight mb-6"
                        >
                            Gérez vos talents avec une{" "}
                            <br className="hidden md:block" />
                            précision{" "}
                            <em className="not-italic relative inline-block">
                                <span className="relative z-10 text-gradient-y">
                                    chirurgicale
                                </span>
                                <span
                                    className="absolute left-0 right-0 bottom-2 h-3 -z-0 rounded-sm"
                                    style={{
                                        background:
                                            "linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)",
                                    }}
                                />
                            </em>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="text-lg md:text-xl text-ink-600 mb-10 max-w-2xl mx-auto leading-relaxed"
                        >
                            Pointage temps réel, paie conforme Sénégal,
                            discipline RH, documents chiffrés et messagerie
                            sécurisée. L'outil définitif pour les entreprises
                            d'Afrique francophone.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
                        >
                            <Link
                                to="/signup"
                                className="btn-primary h-12 px-8 text-base w-full sm:w-auto inline-flex items-center justify-center"
                            >
                                Démarrer l'essai gratuit
                                <ArrowRight className="h-4 w-4 ml-2" />
                            </Link>
                            <Link
                                to="/modules"
                                className="btn-outline h-12 px-8 text-base w-full sm:w-auto inline-flex items-center justify-center"
                            >
                                Découvrir les modules
                            </Link>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.4 }}
                            className="grid grid-cols-2 md:grid-cols-4 gap-4"
                        >
                            <div className="panel p-4 flex flex-col items-center text-center">
                                <Globe className="h-6 w-6 text-accent-600 mb-2" />
                                <span className="font-semibold text-ink-900 text-sm">
                                    Conforme Sénégal
                                </span>
                                <span className="text-xs text-ink-500 mt-1">
                                    Règles de paie intégrées
                                </span>
                            </div>
                            <div className="panel p-4 flex flex-col items-center text-center">
                                <Shield className="h-6 w-6 text-emerald-600 mb-2" />
                                <span className="font-semibold text-ink-900 text-sm">
                                    Chiffrement E2E
                                </span>
                                <span className="text-xs text-ink-500 mt-1">
                                    Messagerie & Documents
                                </span>
                            </div>
                            <div className="panel p-4 flex flex-col items-center text-center">
                                <Zap className="h-6 w-6 text-amber-500 mb-2" />
                                <span className="font-semibold text-ink-900 text-sm">
                                    Temps Réel
                                </span>
                                <span className="text-xs text-ink-500 mt-1">
                                    Pointage & Notifications
                                </span>
                            </div>
                            <div className="panel p-4 flex flex-col items-center text-center">
                                <CheckCircle2 className="h-6 w-6 text-blue-500 mb-2" />
                                <span className="font-semibold text-ink-900 text-sm">
                                    RGPD Ready
                                </span>
                                <span className="text-xs text-ink-500 mt-1">
                                    Export & Suppression
                                </span>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ===== Bande photo dynamique entre Hero et Features ===== */}
            <HomePhotoBand />

            {/* ===== Démarcation vague vers le fond blanc des Features ===== */}
            <WaveDivider fill="#ffffff" />

            {/* ===== Feature Grid ===== */}
            <section
                id="features"
                className="py-24 bg-white border-y border-ink-200"
            >
                <div className="max-w-7xl mx-auto px-6">
                    <SectionHeader
                        eyebrow="Modules & Capacités"
                        title="Une couverture fonctionnelle exhaustive"
                        description="De l'arrivée du collaborateur jusqu'à l'édition de sa fiche de paie, rh_manager centralise toutes vos opérations."
                        align="center"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {FEATURES.map((feat, idx) => (
                            <motion.div
                                key={feat.title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: idx * 0.05 }}
                                className="panel panel-hover p-6 flex flex-col h-full"
                            >
                                <div
                                    className={`h-12 w-12 rounded-lg flex items-center justify-center mb-5 shadow-flat border border-ink-200 ${feat.bg}`}
                                >
                                    <feat.icon
                                        className={`h-6 w-6 ${feat.color}`}
                                        strokeWidth={2}
                                    />
                                </div>
                                <h3 className="font-display text-2xl text-ink-900 mb-2">
                                    {feat.title}
                                </h3>
                                <p className="text-sm text-ink-600 mb-6 flex-1">
                                    {feat.desc}
                                </p>
                                <div className="flex flex-wrap gap-2 mt-auto">
                                    {feat.tags.map((tag) => (
                                        <span key={tag} className="tag">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ===== Démarcation vague (retour fond clair) ===== */}
            <WaveDivider flip fill="#ffffff" bg="#fafaf9" />

            {/* ===== Spotlight ===== */}
            <section id="paie" className="py-24 overflow-hidden">
                <div className="max-w-7xl mx-auto px-6 space-y-32">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                        >
                            <SectionHeader
                                eyebrow="Conformité Locale"
                                title="Moteur de paie complet, conforme Sénégal"
                                description="Gérez la paie sans friction grâce à un moteur de calcul robuste intégrant les règles légales sénégalaises par défaut."
                            />
                            <ul className="space-y-4 mb-8">
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>Règles & Taux légaux :</strong>{" "}
                                        Jeu de règles pré-rempli pour le
                                        Sénégal, modifiable selon vos régimes.
                                    </span>
                                </li>
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>Éléments manuels :</strong>{" "}
                                        Avances, rappels, et retenues
                                        exceptionnelles (fixes, %, horaires).
                                    </span>
                                </li>
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>
                                            Workflow de validation :
                                        </strong>{" "}
                                        Validation RH → Validation Comptable →
                                        Marqué comme payé.
                                    </span>
                                </li>
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>Automatisation :</strong> Calcul
                                        en lot (batch), export ZIP, et envoi
                                        automatique par email interne.
                                    </span>
                                </li>
                            </ul>
                            <Link
                                to="/modules"
                                className="btn-outline inline-flex items-center justify-center"
                            >
                                Voir le workflow de paie
                            </Link>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            className="relative"
                        >
                            {/* Photo décalée en arrière-plan de la carte */}
                            <HomeFloatingPhoto
                                src={img4}
                                alt="Document de paie et calcul financier"
                                variant="card-bottom-left"
                            />

                            <div className="panel-accent p-8 relative z-10">
                                <div className="space-y-4">
                                    <div className="panel p-4 flex items-center justify-between border-l-4 border-l-accent-500">
                                        <div className="flex items-center gap-3">
                                            <FileSpreadsheet className="h-5 w-5 text-ink-500" />
                                            <div>
                                                <div className="text-sm font-bold text-ink-900">
                                                    Bulletin_Octobre.xlsx
                                                </div>
                                                <div className="text-xs text-ink-500">
                                                    Calcul batch terminé
                                                </div>
                                            </div>
                                        </div>
                                        <span className="tag-success">
                                            Validé RH
                                        </span>
                                    </div>
                                    <div className="panel p-4 flex items-center justify-between opacity-70">
                                        <div className="flex items-center gap-3">
                                            <FileSpreadsheet className="h-5 w-5 text-ink-500" />
                                            <div>
                                                <div className="text-sm font-bold text-ink-900">
                                                    Masse_Salariale.csv
                                                </div>
                                                <div className="text-xs text-ink-500">
                                                    En attente compta
                                                </div>
                                            </div>
                                        </div>
                                        <span className="tag text-ink-500">
                                            Brouillon
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Démarcation losange (remplace divider-y) */}
                    <AngleDivider />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            className="order-2 lg:order-1 relative"
                        >
                            {/* Vignette photo flottante coin bas-gauche */}
                            <HomeFloatingPhoto
                                src={img5}
                                alt="Employé pointant son arrivée au bureau"
                                variant="round-top-left"
                            />

                            <div className="panel-marked p-8 relative z-10">
                                <div className="grid grid-cols-2 gap-3 mb-6">
                                    <div className="panel p-3 text-center border-emerald-200 bg-emerald-50/30">
                                        <LogIn className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
                                        <div className="text-xs font-bold text-ink-900">
                                            Arrivée
                                        </div>
                                    </div>
                                    <div className="panel p-3 text-center border-amber-200 bg-amber-50/30">
                                        <Coffee className="h-5 w-5 text-amber-600 mx-auto mb-1" />
                                        <div className="text-xs font-bold text-ink-900">
                                            Pause
                                        </div>
                                    </div>
                                    <div className="panel p-3 text-center border-blue-200 bg-blue-50/30">
                                        <Play className="h-5 w-5 text-blue-600 mx-auto mb-1" />
                                        <div className="text-xs font-bold text-ink-900">
                                            Fin pause
                                        </div>
                                    </div>
                                    <div className="panel p-3 text-center border-rose-200 bg-rose-50/30">
                                        <LogOut className="h-5 w-5 text-rose-600 mx-auto mb-1" />
                                        <div className="text-xs font-bold text-ink-900">
                                            Départ
                                        </div>
                                    </div>
                                </div>
                                <div className="panel p-4 bg-ink-900 text-white border-ink-800 flex items-center gap-4">
                                    <Lock className="h-6 w-6 text-accent-400" />
                                    <div>
                                        <div className="text-sm font-bold">
                                            Secure Send Actif
                                        </div>
                                        <div className="text-xs text-ink-300">
                                            Message chiffré de bout en bout
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="order-1 lg:order-2"
                        >
                            <SectionHeader
                                eyebrow="Temps Réel & Sécurité"
                                title="Pointage instantané et échanges inviolables"
                                description="Des outils du quotidien pensés pour la rapidité, couplés à une sécurité de niveau militaire pour vos données sensibles."
                            />
                            <ul className="space-y-4">
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>Station de badgeage :</strong>{" "}
                                        Interface optimisée pour le pointage
                                        rapide (Arrivée, Pause, Départ) avec
                                        raccourcis clavier.
                                    </span>
                                </li>
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>Secure Send :</strong>{" "}
                                        Messagerie E2E (modèle Tutanota). Le
                                        serveur ne voit jamais le code de
                                        déchiffrement. Révocation et expiration
                                        des accès.
                                    </span>
                                </li>
                                <li className="flex items-start text-ink-700">
                                    <span className="marker-dot mt-1.5" />
                                    <span>
                                        <strong>
                                            Discipline & Sanctions :
                                        </strong>{" "}
                                        Les mises à pied et retenues sur salaire
                                        impactent automatiquement le planning et
                                        la paie.
                                    </span>
                                </li>
                            </ul>
                        </motion.div>
                    </div>
                </div>
            </section>


            <WaveDivider fill="#ffffff" bg="#c78ddf" />
            {/* ===== Moteur de paie — Puissance & Robustesse ===== */}
            <div className="max-w-7xl mx-auto px-6 pb-24">
                <SectionHeader
                    eyebrow="Le cœur du réacteur"
                    title="Un moteur de paie robuste, pensé pour la complexité"
                    description="Derrière la simplicité d'usage se cache un moteur de calcul rigoureux : pointages, règles conditionnelles, heures supplémentaires, cotisations sénégalaises et workflow de validation orchestrés en une seule passe."
                    align="center"
                />

                {/* Accent photo en saignée — casse le bloc dense des 7 étapes */}
                <InlinePhotoAccent
                    src={img6}
                    alt="Équipe analysant des données financières sur écran"
                    side="left"
                />

                {/* Les 7 étapes du calcul */}
                <div className="mb-16">
                    <div className="label-micro mb-4">
                        Ce que fait le moteur, étape par étape
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            {
                                n: "01",
                                t: "Analyse du temps",
                                d: "Lecture des pointages, jours travaillés, absences, congés et taux de présence du mois.",
                                icon: Clock,
                            },
                            {
                                n: "02",
                                t: "Salaire de base",
                                d: "Mode fixe (proratisé sur les jours travaillés) ou mode horaire (taux × heures réelles).",
                                icon: Banknote,
                            },
                            {
                                n: "03",
                                t: "Heures supplémentaires",
                                d: "Application des tranches HS et des plafonds définis dans la configuration dédiée.",
                                icon: Percent,
                            },
                            {
                                n: "04",
                                t: "Évaluation des règles",
                                d: "Chaque règle est testée séparément : conditions vérifiées, montants éligibles produits.",
                                icon: Layers,
                            },
                            {
                                n: "05",
                                t: "Calcul du brut",
                                d: "Salaire de base − retenues retards + primes HS + primes imposables − retenues règles.",
                                icon: Calculator,
                            },
                            {
                                n: "06",
                                t: "Cotisations",
                                d: "IPRES (A & B), CSS (maladie + AT/PF), TRIMF et IR calculés selon les barèmes légaux.",
                                icon: Scale,
                            },
                            {
                                n: "07",
                                t: "Net à payer",
                                d: "Brut − cotisations salariales + indemnités exonérées + rappels − avances − retenues.",
                                icon: Receipt,
                            },
                            {
                                n: "↻",
                                t: "Recalculable à volonté",
                                d: "Tant que le bulletin est en brouillon, relancez le calcul autant de fois que nécessaire.",
                                icon: GitBranch,
                            },
                        ].map((step, idx) => (
                            <motion.div
                                key={step.t}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: idx * 0.04 }}
                                className="panel panel-hover p-5 flex flex-col"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <span className="font-mono text-2xl font-bold text-ink-300">
                                        {step.n}
                                    </span>
                                    <step.icon className="h-5 w-5 text-accent-600" />
                                </div>
                                <h4 className="font-display text-lg text-ink-900 leading-tight mb-1.5">
                                    {step.t}
                                </h4>
                                <p className="text-xs text-ink-600 leading-relaxed">
                                    {step.d}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Règles conditionnelles + Heures sup */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="panel p-6"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-ink-200 flex items-center justify-center shadow-flat">
                                <Layers className="h-5 w-5 text-indigo-600" />
                            </div>
                            <h3 className="font-display text-2xl text-ink-900">
                                Règles 100 % configurables
                            </h3>
                        </div>
                        <p className="text-sm text-ink-600 mb-5 leading-relaxed">
                            Primes, indemnités et retenues se modélisent en
                            règles conditionnelles. Le moteur teste chaque
                            condition avant d'appliquer le montant — et rejette
                            proprement celles qui ne sont pas éligibles, avec le
                            motif exact.
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {[
                                "Ancienneté min.",
                                "Type de contrat",
                                "Hors période d'essai",
                                "KPI atteint",
                                "Présence min. %",
                                "Invalide si sanction",
                                "Départements / postes",
                                "Prorata présence",
                            ].map((tag) => (
                                <span key={tag} className="tag">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="panel p-6"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="h-10 w-10 rounded-lg bg-blue-50 border border-ink-200 flex items-center justify-center shadow-flat">
                                <Percent className="h-5 w-5 text-blue-600" />
                            </div>
                            <h3 className="font-display text-2xl text-ink-900">
                                Heures sup. sur mesure
                            </h3>
                        </div>
                        <p className="text-sm text-ink-600 mb-5 leading-relaxed">
                            Au-delà des taux légaux (+25 % / +50 %), définissez
                            vos propres tranches, plafonds (en heures et en
                            FCFA) et conditions d'éligibilité. Idéal pour le
                            BTP, l'hôtellerie ou les transports.
                        </p>
                        <ul className="space-y-3">
                            <li className="flex items-start text-ink-700 text-sm">
                                <span className="marker-dot mt-1.5" />
                                <span>
                                    <strong>3 modes de tarification :</strong>{" "}
                                    taux horaire de base, montant fixe, ou
                                    pourcentage par tranche.
                                </span>
                            </li>
                            <li className="flex items-start text-ink-700 text-sm">
                                <span className="marker-dot mt-1.5" />
                                <span>
                                    <strong>Plafonds protecteurs :</strong>{" "}
                                    écrêtage automatique contre les erreurs de
                                    pointage.
                                </span>
                            </li>
                            <li className="flex items-start text-ink-700 text-sm">
                                <span className="marker-dot mt-1.5" />
                                <span>
                                    <strong>Exonérations :</strong> gestion fine
                                    de l'imposable et de l'exonération CSS.
                                </span>
                            </li>
                        </ul>
                    </motion.div>
                </div>

                {/* Accent photo en saignée — casse le bloc workflow */}
                <InlinePhotoAccent
                    src={img7}
                    alt="Validation de documents par une équipe administrative"
                    side="right"
                />

                {/* Workflow de validation 4 étapes */}
                <div className="mb-16">
                    <div className="label-micro mb-4">
                        Workflow de validation — aucun salaire ne sort sans
                        double contrôle
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        {[
                            {
                                n: "1",
                                label: "brouillon",
                                title: "Brouillon",
                                desc: "Calculé, modifiable, recalculable, supprimable.",
                                color: "#FBBF24",
                                locked: false,
                            },
                            {
                                n: "2",
                                label: "valide_rh",
                                title: "Validé RH",
                                desc: "Validé par le RH. Rejetable avec commentaire.",
                                color: "#3B82F6",
                                locked: false,
                            },
                            {
                                n: "3",
                                label: "valide_compta",
                                title: "Validé Compta",
                                desc: "Contrôlé par la comptabilité. Verrouillé.",
                                color: "#10B981",
                                locked: true,
                            },
                            {
                                n: "4",
                                label: "paye",
                                title: "Payé",
                                desc: "Date de paiement enregistrée. État final.",
                                color: "#059669",
                                locked: true,
                            },
                        ].map((step, idx) => (
                            <motion.div
                                key={step.label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.06 }}
                                className="relative panel p-4 overflow-hidden"
                            >
                                <div
                                    className="absolute inset-x-0 top-0 h-[3px]"
                                    style={{ background: step.color }}
                                />
                                <div className="flex items-center gap-2 mb-2">
                                    <span
                                        className="h-7 w-7 rounded-md flex items-center justify-center font-mono text-xs font-bold text-white shadow-flat"
                                        style={{ background: step.color }}
                                    >
                                        {step.n}
                                    </span>
                                    {step.locked && (
                                        <Lock className="h-3.5 w-3.5 text-ink-500" />
                                    )}
                                </div>
                                <div
                                    className="font-mono text-[10px] font-bold uppercase tracking-wider"
                                    style={{ color: step.color }}
                                >
                                    {step.label}
                                </div>
                                <div className="font-display text-base text-ink-900 leading-tight mt-0.5">
                                    {step.title}
                                </div>
                                <p className="text-xs text-ink-600 mt-1.5 leading-relaxed">
                                    {step.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Bandeau : calcul individuel vs batch + moyens de paiement */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="panel-accent p-6"
                    >
                        <h3 className="font-display text-2xl text-ink-900 mb-4">
                            Du bulletin unique au calcul en masse
                        </h3>
                        <div className="space-y-3">
                            <div className="panel p-4 flex items-start gap-3 border-l-4 border-l-accent-500">
                                <Calculator className="h-5 w-5 text-ink-500 mt-0.5 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-ink-900">
                                        Bulletin individuel
                                    </div>
                                    <div className="text-xs text-ink-500">
                                        Employé + période + contexte du mois
                                        (KPI, score, sanction, démission,
                                        période d'essai…).
                                    </div>
                                </div>
                            </div>
                            <div className="panel p-4 flex items-start gap-3">
                                <Users className="h-5 w-5 text-ink-500 mt-0.5 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-ink-900">
                                        Calcul en masse (batch)
                                    </div>
                                    <div className="text-xs text-ink-500">
                                        Tous les employés actifs en une passe,
                                        récapitulatif final, export ZIP et envoi
                                        automatique sécurisé.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="panel p-6"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <Lock className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-display text-2xl text-ink-900">
                                4 moyens de paiement, chiffrés
                            </h3>
                        </div>
                        <p className="text-sm text-ink-600 mb-5 leading-relaxed">
                            Coordonnées bancaires et numéros Mobile Money sont
                            chiffrés avant stockage — illisibles même pour un
                            administrateur de la base. Déchiffrement à la volée,
                            uniquement lors de l'ordre de virement groupé.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { icon: Banknote, t: "Virement bancaire" },
                                { icon: Smartphone, t: "Mobile Money" },
                                { icon: FileSpreadsheet, t: "Espèces" },
                                { icon: Check, t: "Chèque" },
                            ].map((m) => (
                                <div
                                    key={m.t}
                                    className="panel p-3 flex items-center gap-2"
                                >
                                    <m.icon className="h-4 w-4 text-accent-600 shrink-0" />
                                    <span className="text-xs font-semibold text-ink-800">
                                        {m.t}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* ===== Actualités (blog) ===== */}
            <WaveDivider flip fill="#ffffff" bg="#d55a26" />
            <HomeJobPreview />

            <WaveDivider flip fill="#ffffff" bg="#fafaf9" />

            {/* ===== Démarcation losange (remplace divider-y) ===== */}
            <AngleDivider />
            <WaveDivider fill="#ffffff" bg="#be9f7e" />
            
            {/* ===== Démo Live (interface employé intégrée) ===== */}
            <section id="demo" className="py-24 bg-ink-50">
                <div className="max-w-7xl mx-auto px-6">
                    <SectionHeader
                        eyebrow="Démo Interactive"
                        title="Testez l'interface employé en direct"
                        description="Une démo entièrement manipulable, directement intégrée ici. Scrollez, cliquez et explorez l'espace employé comme si vous y étiez."
                        align="center"
                    />

                    {/* Note : l'espace employé est un outil distinct du logiciel RH */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="panel p-5 mb-8 flex items-start gap-4 border-l-4 border-l-accent-500"
                    >
                        <div className="h-9 w-9 rounded-lg bg-accent-50 border border-ink-200 flex items-center justify-center shadow-flat shrink-0">
                            <Users className="h-5 w-5 text-accent-600" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-bold text-ink-900">
                                    Espace Employé (SIRH)
                                </span>
                                <span className="tag">
                                    Outil complémentaire
                                </span>
                            </div>
                            <p className="text-sm text-ink-600 leading-relaxed">
                                La démo ci-dessous présente l'
                                <strong>
                                    espace employé en libre-service (SIRH)
                                </strong>
                                , un outil{" "}
                                <strong>distinct et complémentaire</strong> au
                                logiciel de gestion RH. Il s'agit du portail
                                destiné aux collaborateurs (pointage, documents,
                                demandes,gestion
                                formulaire,messagerie,bulletin,et visio),
                            </p>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="panel overflow-hidden shadow-raise"
                    >
                        {/* Barre type navigateur */}
                        <div className="flex items-center gap-3 px-4 h-11 bg-ink-100 border-b border-ink-200">
                            <div className="flex items-center gap-1.5">
                                <span className="h-3 w-3 rounded-full bg-rose-400" />
                                <span className="h-3 w-3 rounded-full bg-amber-400" />
                                <span className="h-3 w-3 rounded-full bg-emerald-400" />
                            </div>
                            <div className="flex-1 flex items-center gap-2 mx-2 px-3 h-7 rounded-md bg-white border border-ink-200">
                                <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                <span className="text-xs font-mono text-ink-600 truncate">
                                    rhmanager.site/demo_emp
                                </span>
                            </div>
                            <a
                                href="https://rhmanager.site/demo_emp"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600 hover:text-ink-900 transition-colors shrink-0"
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">
                                    Plein écran
                                </span>
                            </a>
                        </div>

                        {/* Aperçu live scrollable & manipulable — hauteur bornée */}
                        <div
                            className="relative isolate w-full overflow-hidden bg-white"
                            style={{ height: "clamp(520px, 78vh, 900px)" }}
                        >
                            <DemoEmpApp />
                        </div>
                    </motion.div>

                    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-500">
                        <MousePointerClick className="h-4 w-4" />
                        <span>
                            Démo réelle et interactive — vos actions n'affectent
                            aucune donnée de production.
                        </span>
                    </div>
                </div>
            </section>
            <WaveDivider fill="#ffffff" bg="#6bc9d0"/>


    
            {/* ===== Marketplace & extensions (backend) ===== */}
            <ExtensionsShowcase />
            <WaveDivider flip fill="#ffffff" bg="#d6d666" />

            {/* ===== Actualités (blog) ===== */}
            <HomeBlogPreview />

            <WaveDivider flip fill="#ffffff" bg="#fafaf9" />



            <WaveDivider fill="#ffffff" />
            {/* ===== Pricing ===== */}
            <PricingSection />

            <WaveDivider flip fill="#ffffff" bg="#d6d666" />



            {/* ===== Footer ===== */}
            <Footer />
        </div>
    );
}
export default Home