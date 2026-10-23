import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
    ShieldCheck,
    ShieldAlert,
    RefreshCw,
    Loader2,
    BookOpen,
    ArrowLeft,
    Lightbulb,
    Check,
    X,
    Tag,
    Sliders,
    ListChecks,
    Clock,
    ArrowUpRight,
    Power,
    Scale,
    SlidersHorizontal,
    Layers,
    Lock,
    FilePlus,
    Zap,
    GitBranch,
    Flag,
    type LucideIcon,
} from "lucide-react";
import { Footer } from '../components/home_components/sections/footer';
import { Header } from "@/components/home_components/sections/Header";
// ── Illustrations (chemins relatifs depuis src/docs/) — chacune utilisée UNE seule fois ──
import imgDocumentation from "../assets/images_home/documentation_pai.webp";
import imgConfigPai from "../assets/images_home/config_pai.webp";
import imgAllConfig from "../assets/images_home/all_config_compil_pai.webp";
import imgRegimeRegles from "../assets/images_home/regime_regles.webp";
import imgChiffrement from "../assets/images_home/chiffrement_messagerie.webp";
import imgCreerBulletin from "../assets/images_home/creer_bulletin.webp";
import imgFinalBulletin from "../assets/images_home/final_bulletin_pai.webp";
import imgExcel from "../assets/last/tableaur_exel.webp";

const ENDPOINT =
    "https://rhmanager.site/api/legal/guide-configuration-paie";

type Section = { id: string; title: string; content: string };
type Guide = {
    title: string;
    description: string;
    sections: Section[];
};

/* ──────────────────────────────────────────────
   Métadonnées par section : icône + image unique
   ────────────────────────────────────────────── */
const SECTION_META: Record<
    string,
    { icon: LucideIcon; image?: string; caption?: string }
> = {
    "1": {
        icon: BookOpen,
        image: imgDocumentation,
        caption: "Le module Paie de RH_manager",
    },
    "2": {
        icon: Power,
        image: imgConfigPai,
        caption: "Initialisation en un clic",
    },
    "3": {
        icon: Scale,
        image: imgAllConfig,
        caption: "Paramètres légaux configurables",
    },
    "4": {
        icon: SlidersHorizontal,
        image: imgRegimeRegles,
        caption: "Règles & régimes de paie",
    },
    "5": { icon: Layers },
    "6": {
        icon: Lock,
        image: imgChiffrement,
        caption: "Moyens de paiement chiffrés",
    },
    "7": { icon: Clock },
    "8": {
        icon: FilePlus,
        image: imgCreerBulletin,
        caption: "Éléments manuels du mois",
    },
    "9": { icon: Zap, image: imgExcel, caption: "Export & automatisations" },
    "10": {
        icon: Lightbulb,
        image: imgFinalBulletin,
        caption: "Configurations avancées appliquées",
    },
    "11": { icon: GitBranch },
    "12": { icon: Flag },
};

/* ──────────────────────────────────────────────
   Traduction des configs JSON → libellés RH
   ────────────────────────────────────────────── */
const FIELD_LABELS: Record<string, string> = {
    code: "Code",
    libelle: "Libellé",
    categorie: "Catégorie",
    mode_calcul: "Mode de calcul",
    pourcentage: "Pourcentage",
    montant_fixe: "Montant fixe",
    imposable: "Imposable",
    prorata_presence: "Prorata présence",
    mi_prime_seuil_pct: "Seuil demi-prime",
    zero_si_pct: "Seuil zéro",
    heures_normales_semaine: "Heures normales / semaine",
    mode_tarif_hs: "Mode de tarification HS",
    plafond_hs_par_mois_h: "Plafond HS (heures/mois)",
    plafond_hs_montant_fcfa: "Plafond HS (FCFA)",
    exonere_css: "Exonéré CSS",
};

const CONDITION_LABELS: Record<string, string> = {
    anciennete_min_mois: "Ancienneté minimale",
    anciennete_max_mois: "Ancienneté maximale",
    presence_min_pct: "Présence minimale",
    jours_travailles_min: "Jours travaillés min.",
    presentiel_obligatoire: "Présentiel obligatoire",
    types_contrat: "Types de contrat",
    types_contrat_eligibles: "Types de contrat éligibles",
    postes: "Postes éligibles",
    departements: "Départements",
    departements_exclus: "Départements exclus",
    postes_exclus: "Postes exclus",
    hors_periode_essai: "Hors période d'essai",
    score_min: "Score minimum",
    kpi_atteint: "KPI atteint",
    mois_application: "Mois d'application",
    invalide_si_sanction: "Annulée si sanction",
    invalide_si_absence_injustifiee_min: "Annulée si absences injustifiées",
    invalide_si_demission_en_cours: "Annulée si démission en cours",
    non_cumulable_avec: "Non cumulable avec",
};

const CATEGORY_LABELS: Record<string, string> = {
    prime_competence: "Prime de compétence",
    prime_resultat: "Prime de résultat",
    indemnite_transport: "Indemnité transport",
    indemnite_repas: "Indemnité repas",
    indemnite_logement: "Indemnité logement",
    retenue: "Retenue",
    autre: "Autre",
};

const CALC_LABELS: Record<string, string> = {
    fixe: "Montant fixe",
    pct_brut: "% du salaire brut",
    pct_base: "% du salaire de base",
    pct_salaire_ref: "% d'un salaire de référence",
    pourcentage: "Par pourcentage",
    taux_horaire: "Taux horaire de base",
};

const PCT_FIELDS = new Set([
    "pourcentage",
    "mi_prime_seuil_pct",
    "zero_si_pct",
    "presence_min_pct",
]);

const MONEY_FIELDS = new Set([
    "montant_fixe",
    "plafond_hs_montant_fcfa",
    "montant",
]);

const fmtNumber = (n: number) => n.toLocaleString("fr-FR");

function BoolBadge({ value }: { value: boolean }) {
    return value ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold px-2 py-0.5">
            <Check className="h-3 w-3" /> Oui
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 border border-ink-200 text-ink-500 text-xs font-semibold px-2 py-0.5">
            <X className="h-3 w-3" /> Non
        </span>
    );
}

function Chips({ items }: { items: (string | number)[] }) {
    return (
        <span className="inline-flex flex-wrap gap-1.5 justify-end">
            {items.map((it, i) => (
                <span
                    key={i}
                    className="rounded-md bg-accent-50 border border-accent-200 text-accent-800 text-xs font-medium px-2 py-0.5"
                >
                    {String(it)}
                </span>
            ))}
        </span>
    );
}

function FieldValue({ field, value }: { field: string; value: unknown }) {
    if (typeof value === "boolean") return <BoolBadge value={value} />;
    if (Array.isArray(value)) return <Chips items={value} />;
    if (typeof value === "number") {
        if (PCT_FIELDS.has(field))
            return <span className="font-semibold">{value} %</span>;
        if (MONEY_FIELDS.has(field))
            return (
                <span className="font-semibold">{fmtNumber(value)} FCFA</span>
            );
        if (field === "anciennete_min_mois" || field === "anciennete_max_mois")
            return <span className="font-semibold">{value} mois</span>;
        if (field === "score_min")
            return <span className="font-semibold">{value} / 5</span>;
        return <span className="font-semibold">{fmtNumber(value)}</span>;
    }
    if (typeof value === "string") {
        if (field === "categorie")
            return (
                <span className="inline-flex items-center gap-1 rounded-md bg-ink-900 text-white text-xs font-semibold px-2 py-1">
                    <Tag className="h-3 w-3 text-accent-400" />
                    {CATEGORY_LABELS[value] ?? value}
                </span>
            );
        if (field === "mode_calcul" || field === "mode_tarif_hs")
            return (
                <span className="font-semibold">
                    {CALC_LABELS[value] ?? value}
                </span>
            );
        if (field === "code")
            return (
                <code className="font-mono text-xs bg-ink-100 text-ink-700 rounded px-1.5 py-0.5">
                    {value}
                </code>
            );
        return <span className="font-medium text-ink-800">{value}</span>;
    }
    return <span className="text-ink-500">—</span>;
}

function ConditionsList({
    conditions,
}: {
    conditions: Record<string, unknown>;
}) {
    const entries = Object.entries(conditions);
    if (entries.length === 0) return null;
    return (
        <div className="mt-1">
            <div className="flex items-center gap-2 mb-2">
                <ListChecks className="h-4 w-4 text-accent-600" />
                <span className="font-semibold text-ink-900 text-sm">
                    Conditions d'attribution
                </span>
            </div>
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                {entries.map(([k, v]) => (
                    <li
                        key={k}
                        className="flex items-center justify-between gap-3 text-sm border-b border-dashed border-ink-150 pb-1.5"
                    >
                        <span className="text-ink-600">
                            {CONDITION_LABELS[k] ?? k}
                        </span>
                        <FieldValue field={k} value={v} />
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Carte lisible pour une règle / config de paie (issue d'un JSON) */
function RuleCard({ data }: { data: Record<string, unknown> }) {
    const conditions = (data.conditions as Record<string, unknown>) || {};
    const tranches = data.tranches_hs as
        | {
              libelle: string;
              de_heure: number;
              a_heure: number | null;
              pourcentage: number;
          }[]
        | undefined;
    const mainFields = Object.keys(data).filter(
        (k) => k !== "conditions" && k !== "tranches_hs",
    );
    const title =
        (data.libelle as string) || (data.code as string) || "Configuration";
    return (
        <div className="my-5 rounded-xl border border-ink-200 bg-white shadow-flat overflow-hidden">
            <div className="flex items-center gap-3 bg-ink-50 border-b border-ink-150 px-5 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-accent-400 shrink-0">
                    <Sliders className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                    <p className="font-display text-base text-ink-900 leading-tight truncate">
                        {title}
                    </p>
                    <p className="text-xs text-ink-500">
                        Exemple de configuration
                    </p>
                </div>
            </div>
            <div className="p-5 space-y-5">
                <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                    {mainFields.map((k) => (
                        <div
                            key={k}
                            className="flex items-center justify-between gap-3 border-b border-dashed border-ink-150 pb-1.5"
                        >
                            <dt className="text-sm text-ink-600">
                                {FIELD_LABELS[k] ?? k}
                            </dt>
                            <dd>
                                <FieldValue field={k} value={data[k]} />
                            </dd>
                        </div>
                    ))}
                </dl>
                {tranches && tranches.length > 0 && (
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Clock className="h-4 w-4 text-accent-600" />
                            <span className="font-semibold text-ink-900 text-sm">
                                Tranches d'heures supplémentaires
                            </span>
                        </div>
                        <div className="space-y-2">
                            {tranches.map((t, i) => (
                                <div
                                    key={i}
                                    className="flex items-center justify-between rounded-lg bg-accent-50 border border-accent-200 px-3 py-2 text-sm"
                                >
                                    <span className="font-medium text-ink-900">
                                        {t.libelle}
                                    </span>
                                    <span className="text-ink-600">
                                        {t.de_heure}h →{" "}
                                        {t.a_heure
                                            ? `${t.a_heure}h`
                                            : "illimité"}
                                    </span>
                                    <span className="font-semibold text-accent-800">
                                        {t.pourcentage} %
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {Object.keys(conditions).length > 0 && (
                    <ConditionsList conditions={conditions} />
                )}
            </div>
        </div>
    );
}

/* ──────────────────────────────────────────────
   Helpers de rendu texte
   ────────────────────────────────────────────── */
const SUBHEADING = /^\d+(\.\d+)+\s/;

const linkify = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\S+@\S+\.\w+|www\.[^\s)]+)/g);
    return parts.map((p, i) => {
        if (/^\S+@\S+\.\w+$/.test(p))
            return (
                <a
                    key={i}
                    href={`mailto:${p}`}
                    className="text-accent-700 font-semibold hover:underline"
                >
                    {p}
                </a>
            );
        if (/^www\./.test(p))
            return (
                <a
                    key={i}
                    href={`https://${p}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-700 font-semibold hover:underline"
                >
                    {p}
                </a>
            );
        return <React.Fragment key={i}>{p}</React.Fragment>;
    });
};

function withBreaks(text: string) {
    const lines = text.split("\n");
    return lines.map((l, i) => (
        <React.Fragment key={i}>
            {linkify(l)}
            {i < lines.length - 1 && <br />}
        </React.Fragment>
    ));
}

function ContentBlock({ block }: { block: string }) {
    const lines = block.split("\n");
    const trimmed = block.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed))
                return (
                    <>
                        {parsed.map((p, i) => (
                            <RuleCard key={i} data={p} />
                        ))}
                    </>
                );
            return <RuleCard data={parsed} />;
        } catch {
            return (
                <p className="text-ink-700 leading-relaxed my-2">
                    {withBreaks(block)}
                </p>
            );
        }
    }
    const tabLines = lines.filter((l) => l.includes("\t"));
    if (tabLines.length >= 2) {
        const [head, ...body] = tabLines;
        const headers = head.split("\t");
        return (
            <div className="my-4 rounded-xl overflow-hidden border border-ink-200 shadow-flat">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-ink-900 text-white">
                            {headers.map((h, i) => (
                                <th
                                    key={i}
                                    className="text-left font-semibold px-4 py-3"
                                >
                                    {h.trim()}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {body.map((row, ri) => (
                            <tr
                                key={ri}
                                className={
                                    ri % 2 === 0 ? "bg-white" : "bg-ink-50"
                                }
                            >
                                {row.split("\t").map((c, ci) => (
                                    <td
                                        key={ci}
                                        className={`px-4 py-2.5 align-top text-ink-700 border-t border-ink-100 ${
                                            ci === 0
                                                ? "font-semibold text-ink-900 whitespace-nowrap"
                                                : ""
                                        }`}
                                    >
                                        {c.trim()}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }
    if (SUBHEADING.test(lines[0])) {
        const [first, ...rest] = lines;
        const isExample = /exemple/i.test(first);
        if (isExample) {
            return (
                <div className="my-4 rounded-xl border-l-4 border-accent-400 bg-accent-50 p-4">
                    <h3 className="flex items-center gap-2 font-semibold text-ink-900 mb-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-400 text-ink-900">
                            <Lightbulb className="h-3.5 w-3.5" />
                        </span>
                        {first}
                    </h3>
                    {rest.length > 0 && (
                        <p className="text-ink-700 leading-relaxed">
                            {withBreaks(rest.join("\n"))}
                        </p>
                    )}
                </div>
            );
        }
        return (
            <div className="my-4">
                <h3 className="font-semibold text-ink-900 mb-1.5">{first}</h3>
                {rest.length > 0 && (
                    <p className="text-ink-700 leading-relaxed">
                        {withBreaks(rest.join("\n"))}
                    </p>
                )}
            </div>
        );
    }
    if (lines.every((l) => l.trim() === "" || l.trimStart().startsWith("-"))) {
        const items = lines
            .map((l) => l.trim())
            .filter((l) => l.startsWith("-"))
            .map((l) => l.replace(/^-\s?/, ""));
        if (items.length > 1) {
            return (
                <ul className="my-3 space-y-2">
                    {items.map((it, i) => (
                        <li
                            key={i}
                            className="flex items-start gap-3 text-ink-700 leading-relaxed"
                        >
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />
                            <span>{linkify(it)}</span>
                        </li>
                    ))}
                </ul>
            );
        }
    }
    if (/^exemple\s*:/i.test(trimmed)) {
        return (
            <div className="my-4 flex gap-3 rounded-xl border-l-4 border-accent-400 bg-accent-50 p-4">
                <Lightbulb className="h-5 w-5 shrink-0 text-accent-600" />
                <p className="text-ink-700 leading-relaxed">
                    {withBreaks(block)}
                </p>
            </div>
        );
    }
    return (
        <p className="text-ink-700 leading-relaxed my-2">{withBreaks(block)}</p>
    );
}

function SectionContent({ content }: { content: string }) {
    const blocks = content.split("\n\n");
    return (
        <>
            {blocks.map((b, i) => (
                <ContentBlock key={i} block={b} />
            ))}
        </>
    );
}

/** Aperçu court pour les cartes de la grille */
function getExcerpt(content: string): string {
    const block = content
        .split("\n\n")
        .map((b) => b.trim())
        .find(
            (b) =>
                b &&
                !b.startsWith("{") &&
                !b.startsWith("[") &&
                !b.includes("\t") &&
                !SUBHEADING.test(b),
        );
    if (!block) return "";
    const text = block
        .split("\n")
        .map((l) => l.replace(/^-\s?/, "").trim())
        .filter(Boolean)
        .join(" ");
    return text.length > 130 ? text.slice(0, 130).trimEnd() + "…" : text;
}

/* ──────────────────────────────────────────────
   Carte de la grille
   ────────────────────────────────────────────── */
function SectionCard({
    section,
    index,
    onOpen,
}: {
    section: Section;
    index: number;
    onOpen: () => void;
}) {
    const meta = SECTION_META[section.id] ?? { icon: BookOpen };
    const Icon = meta.icon;
    const excerpt = getExcerpt(section.content);
    return (
        <motion.button
            onClick={onOpen}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
            whileHover={{ y: -4 }}
            className="group flex flex-col text-left rounded-2xl border border-ink-200 bg-white shadow-flat hover:shadow-raise hover:border-accent-300 transition-all overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
        >
            {/* Miniature ou bandeau icône */}
            {meta.image ? (
                <div className="relative h-36 overflow-hidden bg-ink-100">
                    <img
                        src={meta.image}
                        alt={meta.caption ?? section.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900/90 backdrop-blur text-accent-400">
                        <Icon className="h-4.5 w-4.5" />
                    </span>
                </div>
            ) : (
                <div className="h-36 flex items-center justify-center bg-ink-900">
                    <Icon className="h-10 w-10 text-accent-400" />
                </div>
            )}
            <div className="flex flex-col flex-1 p-5">
                <h2 className="font-display text-2xl md:text-[1.75rem] text-ink-900 leading-tight font-semibold mb-2">
                    {section.title}
                </h2>
                {excerpt && (
                    <p className="text-sm text-ink-600 leading-relaxed line-clamp-3 flex-1">
                        {excerpt}
                    </p>
                )}
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700">
                    Lire l'étape
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
            </div>
        </motion.button>
    );
}

/* ──────────────────────────────────────────────
   Panneau latéral de détail (drawer)
   ────────────────────────────────────────────── */
function SectionDrawer({
    section,
    onClose,
}: {
    section: Section;
    onClose: () => void;
}) {
    const meta = SECTION_META[section.id] ?? { icon: BookOpen };
    const Icon = meta.icon;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <motion.aside
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{
                type: "tween",
                duration: 0.32,
                ease: [0.32, 0.72, 0, 1],
            }}
            className="fixed top-0 right-0 z-[100] h-full w-full max-w-xl bg-ink-50 shadow-raise border-l border-ink-200 flex flex-col"
            role="dialog"
            aria-modal="false"
            aria-label={section.title}
        >
            {/* En-tête */}
            <div className="flex items-center gap-3 bg-ink-50/95 backdrop-blur border-b border-ink-200 px-5 py-4 shrink-0">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-accent-400 shrink-0">
                    <Icon className="h-5 w-5" />
                </span>
                <h2 className="flex-1 font-display text-xl text-ink-900 leading-tight">
                    {section.title}
                </h2>
                <button
                    onClick={onClose}
                    aria-label="Fermer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Corps */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6">
                {meta.image && (
                    <figure className="mb-6 rounded-xl overflow-hidden border border-ink-200 bg-ink-100 shadow-flat">
                        <img
                            src={meta.image}
                            alt={meta.caption ?? section.title}
                            className="w-full object-cover"
                        />
                        {meta.caption && (
                            <figcaption className="text-xs text-ink-500 px-4 py-2 border-t border-ink-150 bg-ink-50">
                                {meta.caption}
                            </figcaption>
                        )}
                    </figure>
                )}
                <SectionContent content={section.content} />
            </div>
        </motion.aside>
    );
}

/* ──────────────────────────────────────────────
   Page
   ────────────────────────────────────────────── */
export default function GuideConfigurationPaie() {
    const [data, setData] = useState<Guide | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetch(ENDPOINT);
            if (!res.ok) throw new Error(String(res.status));
            const json = (await res.json()) as Guide;
            setData(json);
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const sections = useMemo(() => data?.sections ?? [], [data]);
    const openSection = sections.find((s) => s.id === openId) ?? null;

    return (
        <div className="w-full bg-ink-50 text-ink-900 min-h-screen overflow-x-hidden">
            {/* Conteneur qui se décale quand le panneau s'ouvre */}
            <motion.div
                animate={{
                    marginRight: openSection ? "min(36rem, 100vw)" : "0rem",
                }}
                transition={{
                    type: "tween",
                    duration: 0.32,
                    ease: [0.32, 0.72, 0, 1],
                }}
            >
                {/* Header */}
                <Header />
                {/* Hero */}
                <section className="relative pt-16 pb-12 overflow-hidden border-b border-ink-200">
                    <div
                        className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[300px] pointer-events-none opacity-40"
                        style={{
                            background:
                                "radial-gradient(circle at top, rgba(245,197,24,0.15) 0%, transparent 70%)",
                        }}
                    />
                    <div className="max-w-7xl mx-auto px-6 relative z-10">
                        <div className="label-micro mb-3 flex items-center gap-2">
                            <BookOpen className="h-3.5 w-3.5" />
                            Documentation
                        </div>
                        <h1 className="section-title text-4xl md:text-5xl max-w-3xl">
                            {data?.title ??
                                (loading
                                    ? "Chargement…"
                                    : "Guide de configuration de la paie")}
                        </h1>
                        {data?.description && (
                            <p className="text-ink-600 text-lg leading-relaxed max-w-3xl mt-4">
                                {data.description}
                            </p>
                        )}
                    </div>
                </section>

                <main className="max-w-7xl mx-auto px-6 py-12">
                    {/* Loading */}
                    {loading && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="rounded-2xl border border-ink-200 bg-white overflow-hidden"
                                >
                                    <div className="h-36 bg-ink-150 animate-pulse" />
                                    <div className="p-5 space-y-3">
                                        <div className="h-5 w-2/3 rounded bg-ink-150 animate-pulse" />
                                        <div className="h-4 w-full rounded bg-ink-150 animate-pulse" />
                                        <div className="h-4 w-4/5 rounded bg-ink-150 animate-pulse" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="max-w-xl mx-auto text-center py-16">
                            <div className="panel p-8">
                                <div className="h-12 w-12 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center mx-auto mb-4">
                                    <ShieldAlert className="h-6 w-6 text-danger" />
                                </div>
                                <h2 className="font-display text-2xl text-ink-900 mb-2">
                                    Impossible de charger le guide
                                </h2>
                                <p className="text-sm text-ink-600 mb-6">
                                    Une erreur est survenue lors de la
                                    récupération du document. Vérifiez votre
                                    connexion et réessayez.
                                </p>
                                <button
                                    onClick={load}
                                    className="btn-outline inline-flex items-center gap-2"
                                >
                                    <RefreshCw className="h-4 w-4" />
                                    Réessayer
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Empty */}
                    {!loading && !error && sections.length === 0 && (
                        <div className="max-w-xl mx-auto text-center py-16">
                            <div className="panel p-8">
                                <Loader2 className="h-8 w-8 text-ink-400 mx-auto mb-3" />
                                <p className="text-ink-600">
                                    Aucune section disponible pour le moment.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Grille de cartes */}
                    {!loading && !error && sections.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {sections.map((s, idx) => (
                                <SectionCard
                                    key={s.id}
                                    section={s}
                                    index={idx}
                                    onOpen={() => setOpenId(s.id)}
                                />
                            ))}
                        </div>
                    )}
                </main>

                {/* Footer */}
                <Footer />
            </motion.div>

            {/* Panneau latéral */}
            <AnimatePresence>
                {openSection && (
                    <SectionDrawer
                        section={openSection}
                        onClose={() => setOpenId(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
