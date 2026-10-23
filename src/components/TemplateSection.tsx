import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FileText,
    Files,
    Layers,
    Tag,
    Search,
    RefreshCw,
    UploadCloud,
    Trash2,
    Save,
    X,
    Sparkles,
    FileType2,
    Braces,
    CheckCircle2,
    Power,
} from "lucide-react";
import toast from "react-hot-toast";
import {
    templatesImpressionList,
    templatesImpressionPlaceholders,
    templateImpressionGet,
    templateImpressionUpdate,
    templateImpressionDelete,
    templateImpressionScan,
    type TemplateImpression,
    type TypeCibleTemplate,
    type PlaceholdersStandardsResult,
    type ScanTemplateResult,
} from "@/lib/api_routes/templating_api";
import {
    congesListTypes,
} from '@/lib/api_routes/conge_api'
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Field } from "@/components/ui/Field";
import { LoadingBlock, Spinner } from "@/components/ui/Spinner";
import { PageHeader, EmptyState } from "@/components/Helper";

/* ════════════════════════════════════════════════════════════════════════
   PARAMÈTRES · TEMPLATES D'IMPRESSION
   Liste (groupée par cible) · Import (scan) · Édition · Suppression
   100% backend — aucune logique métier côté front
   ════════════════════════════════════════════════════════════════════════ */

const TYPES_CIBLE: { value: TypeCibleTemplate; label: string }[] = [
    { value: "demande_rh", label: "Demande RH" },
    { value: "sanction", label: "Sanction" },
    { value: "conge", label: "Congé" },
    { value: "autre", label: "Autre" },
];

const FORMATS: { value: "docx" | "xlsx"; label: string }[] = [
    { value: "docx", label: "Word (.docx)" },
    { value: "xlsx", label: "Excel (.xlsx)" },
];

/* ── Sous-types statiques (référentiel backend) ───────────────────────── */
// demande_rh -> TYPE_DEMANDE_LIBELLES (backend)
const SOUS_TYPES_DEMANDE_RH: { value: string; label: string }[] = [
    { value: "justification_absence", label: "Justification d'absence" },
    { value: "justification_retard", label: "Justification de retard" },
    { value: "demande_explication", label: "Demande d'explication" },
    { value: "avertissement", label: "Avertissement" },
    { value: "mise_en_demeure", label: "Mise en demeure" },
    { value: "autre", label: "Autre demande" },
];
// sanction -> TYPE_SANCTION_LIBELLES (backend)
const SOUS_TYPES_SANCTION: { value: string; label: string }[] = [
    { value: "avertissement_ecrit", label: "Avertissement écrit" },
    { value: "blâme", label: "Blâme" },
    { value: "mise_a_pied", label: "Mise à pied" },
    { value: "retenue_salaire", label: "Retenue sur salaire" },
    { value: "licenciement", label: "Licenciement" },
    { value: "autre", label: "Sanction disciplinaire" },
];

type SousTypeOption = { value: string; label: string };

function cibleLabel(c: TypeCibleTemplate) {
    return TYPES_CIBLE.find((t) => t.value === c)?.label ?? c;
}

/* ── Sélecteur de sous-type piloté par le type de cible ───────────────── */
function SousTypeSelect({
    typeCible,
    value,
    onChange,
    congeTypes,
}: {
    typeCible: TypeCibleTemplate;
    value: string;
    onChange: (v: string) => void;
    congeTypes: SousTypeOption[];
}) {
    let options: SousTypeOption[] | null = null;
    if (typeCible === "demande_rh") options = SOUS_TYPES_DEMANDE_RH;
    else if (typeCible === "sanction") options = SOUS_TYPES_SANCTION;
    else if (typeCible === "conge") options = congeTypes;

    // "autre" ou aucun référentiel → champ libre (pas de valeurs définies côté backend)
    if (!options) {
        return (
            <Input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Optionnel"
            />
        );
    }

    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm focus:border-accent-400 outline-none"
        >
            <option value="">— Aucun</option>
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    );
}

export function TemplatesImpressionSection() {
    const [loading, setLoading] = useState(true);
    const [templates, setTemplates] = useState<TemplateImpression[]>([]);
    const [search, setSearch] = useState("");
    const [filtreCible, setFiltreCible] = useState<"" | TypeCibleTemplate>("");
    const [actifOnly, setActifOnly] = useState(false);

    const [openId, setOpenId] = useState<string | null>(null);
    const [busyId, setBusyId] = useState("");
    const [importOpen, setImportOpen] = useState(false);

    // Types de congé (sous-types dynamiques) — chargés une fois depuis le backend
    const [congeTypes, setCongeTypes] = useState<SousTypeOption[]>([]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const r = await templatesImpressionList({
                type_cible: filtreCible || undefined,
                actif_only: actifOnly || undefined,
            });
            setTemplates(Array.isArray(r) ? r : []);
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur de chargement");
            setTemplates([]);
        } finally {
            setLoading(false);
        }
    }, [filtreCible, actifOnly]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        (async () => {
            try {
                const r = await congesListTypes(false);
                const list = (Array.isArray(r) ? r : []).map((t: any) => ({
                    value: t.code,
                    label: t.libelle || t.code,
                }));
                setCongeTypes(list);
            } catch {
                setCongeTypes([]);
            }
        })();
    }, []);

    const sousTypeLabel = useCallback(
        (t: TemplateImpression): string => {
            if (!t.sous_type) return "";
            const pools: Record<string, SousTypeOption[]> = {
                demande_rh: SOUS_TYPES_DEMANDE_RH,
                sanction: SOUS_TYPES_SANCTION,
                conge: congeTypes,
            };
            const found = pools[t.type_cible]?.find(
                (o) => o.value === t.sous_type,
            );
            return found?.label ?? t.sous_type;
        },
        [congeTypes],
    );

    const filtered = useMemo(() => {
        const s = search.toLowerCase().trim();
        if (!s) return templates;
        return templates.filter(
            (t) =>
                (t.nom ?? "").toLowerCase().includes(s) ||
                (t.sous_type ?? "").toLowerCase().includes(s),
        );
    }, [templates, search]);

    const groupes = useMemo(() => {
        const g: Record<string, TemplateImpression[]> = {};
        filtered.forEach((t) => {
            (g[t.type_cible] ??= []).push(t);
        });
        return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0]));
    }, [filtered]);

    const supprimer = async (t: TemplateImpression) => {
        if (!window.confirm(`Supprimer le template « ${t.nom} » ?`)) return;
        setBusyId(t.id);
        try {
            await templateImpressionDelete(t.id);
            toast.success("Template supprimé");
            if (openId === t.id) setOpenId(null);
            await load();
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur");
        } finally {
            setBusyId("");
        }
    };

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Paramètres · Templates d'impression"
                title="Templates"
                highlight="d'impression"
                subtitle="Importez vos modèles de documents, configurez leurs paramètres et gérez les placeholders disponibles par type."
                glow="rgba(59,130,246,0.35)"
                icon={Files}
                actions={
                    <Button onClick={() => setImportOpen(true)} className="btn-accent">
                        <UploadCloud className="h-4 w-4" strokeWidth={2.6} /> Importer un
                        template
                    </Button>
                }
            />

            <div className="relative">
                <motion.div
                    animate={{ marginRight: openId ? "min(34rem, 100vw)" : "0rem" }}
                    transition={{
                        type: "tween",
                        duration: 0.32,
                        ease: [0.32, 0.72, 0, 1],
                    }}
                    className="space-y-6"
                >
                    <section className="panel p-4 flex flex-wrap items-end gap-3 justify-between animate-slide-up">
                        <div className="label-micro flex items-center gap-1.5">
                            <Layers className="h-3 w-3 text-accent-600" /> Templates groupés par
                            type de cible
                        </div>
                        <div className="flex flex-wrap items-end gap-3">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Rechercher un template…"
                                    className="pl-9 w-[220px]"
                                />
                            </div>
                            <Field label="Type de cible" className="w-[180px]">
                                <select
                                    value={filtreCible}
                                    onChange={(e) =>
                                        setFiltreCible(
                                            e.target.value as "" | TypeCibleTemplate,
                                        )
                                    }
                                    className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm focus:border-accent-400 outline-none"
                                >
                                    <option value="">Tous les types</option>
                                    {TYPES_CIBLE.map((t) => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <label className="inline-flex items-center gap-2 h-10 px-3 rounded-md border-2 border-ink-200 bg-white text-sm text-ink-700 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={actifOnly}
                                    onChange={(e) => setActifOnly(e.target.checked)}
                                    className="accent-accent-500"
                                />
                                Actifs uniquement
                            </label>
                            <Button onClick={load} disabled={loading} className="btn-outline">
                                {loading ? (
                                    <Spinner className="h-4 w-4" />
                                ) : (
                                    <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
                                )}
                                Actualiser
                            </Button>
                        </div>
                    </section>

                    {loading ? (
                        <LoadingBlock label="Chargement des templates…" />
                    ) : groupes.length === 0 ? (
                        <EmptyState
                            icon={Files}
                            title="Aucun template"
                            text="Importez un modèle de document pour commencer."
                        />
                    ) : (
                        <div className="space-y-6">
                            {groupes.map(([cible, items]) => (
                                <section
                                    key={cible}
                                    className="panel overflow-hidden animate-slide-up"
                                >
                                    <div className="px-4 py-3 border-b border-ink-200 flex items-center justify-between">
                                        <div className="label-micro flex items-center gap-1.5">
                                            <Tag className="h-3 w-3 text-accent-600" />
                                            {cibleLabel(cible as TypeCibleTemplate)}
                                            <span className="font-mono text-[10px] text-ink-500">
                                                {cible}
                                            </span>
                                        </div>
                                        <span className="font-mono text-[11px] text-ink-500">
                                            {items.length}
                                        </span>
                                    </div>
                                    <ul className="divide-y divide-ink-100">
                                        {items.map((t) => {
                                            const active = openId === t.id;
                                            const sLabel = sousTypeLabel(t);
                                            return (
                                                <li
                                                    key={t.id}
                                                    onClick={() =>
                                                        setOpenId(active ? null : t.id)
                                                    }
                                                    className={[
                                                        "px-4 py-3 flex flex-wrap items-center gap-3 cursor-pointer transition-colors",
                                                        active
                                                            ? "bg-accent-50"
                                                            : "hover:bg-ink-50",
                                                    ].join(" ")}
                                                >
                                                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900 text-accent-400 shrink-0">
                                                        <FileText className="h-4 w-4" />
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="text-sm font-semibold text-ink-900 truncate">
                                                            {t.nom}
                                                            {sLabel && (
                                                                <span className="ml-2 text-ink-600 font-normal">
                                                                    · {sLabel}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[12px] text-ink-600 font-mono mt-0.5 flex items-center gap-2">
                                                            <span className="inline-flex items-center gap-1">
                                                                <FileType2 className="h-3 w-3" />
                                                                {t.format_recommande}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1">
                                                                <Braces className="h-3 w-3" />
                                                                {(t.placeholders ?? []).length}{" "}
                                                                placeholder(s)
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`inline-flex items-center h-6 px-2 rounded-md text-[11px] font-semibold ${
                                                            t.actif
                                                                ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                                                                : "bg-ink-50 text-ink-500 border border-ink-200"
                                                        }`}
                                                    >
                                                        {t.actif ? "Actif" : "Inactif"}
                                                    </span>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            supprimer(t);
                                                        }}
                                                        disabled={busyId === t.id}
                                                        className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-rose-300 bg-rose-50 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 disabled:opacity-50"
                                                    >
                                                        {busyId === t.id ? (
                                                            <Spinner className="h-3.5 w-3.5" />
                                                        ) : (
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        )}
                                                        Supprimer
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    )}
                </motion.div>

                <AnimatePresence>
                    {openId && (
                        <TemplateDrawer
                            key="template-drawer"
                            templateId={openId}
                            congeTypes={congeTypes}
                            onClose={() => setOpenId(null)}
                            onSaved={load}
                        />
                    )}
                </AnimatePresence>
            </div>

            <AnimatePresence>
                {importOpen && (
                    <ImportModal
                        congeTypes={congeTypes}
                        onClose={() => setImportOpen(false)}
                        onScanned={async () => {
                            setImportOpen(false);
                            await load();
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════════════
   DRAWER — Édition d'un template (templateImpressionGet / templateImpressionUpdate)
   ════════════════════════════════════════════════════════════════════════ */

function TemplateDrawer({
    templateId,
    congeTypes,
    onClose,
    onSaved,
}: {
    templateId: string;
    congeTypes: SousTypeOption[];
    onClose: () => void;
    onSaved: () => void | Promise<void>;
}) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [template, setTemplate] = useState<TemplateImpression | null>(null);

    const [nom, setNom] = useState("");
    const [typeCible, setTypeCible] = useState<TypeCibleTemplate>("autre");
    const [sousType, setSousType] = useState("");
    const [format, setFormat] = useState<"docx" | "xlsx">("docx");
    const [actif, setActif] = useState(true);
    const [structure, setStructure] = useState("");
    const [placeholdersStr, setPlaceholdersStr] = useState("");

    const [stdLoading, setStdLoading] = useState(false);
    const [std, setStd] = useState<PlaceholdersStandardsResult | null>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const t = await templateImpressionGet(templateId);
            setTemplate(t);
            setNom(t.nom ?? "");
            setTypeCible(t.type_cible);
            setSousType(t.sous_type ?? "");
            setFormat(t.format_recommande);
            setActif(t.actif);
            setStructure(t.structure_markdown ?? "");
            setPlaceholdersStr((t.placeholders ?? []).join(", "));
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur de chargement");
            setTemplate(null);
        } finally {
            setLoading(false);
        }
    }, [templateId]);

    useEffect(() => {
        load();
    }, [load]);

    // Si le type change, on réinitialise le sous-type (référentiels différents)
    const onTypeCibleChange = (v: TypeCibleTemplate) => {
        setTypeCible(v);
        setSousType("");
    };

    const chargerStandards = async () => {
        setStdLoading(true);
        try {
            const r = await templatesImpressionPlaceholders(typeCible);
            setStd(r);
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur");
            setStd(null);
        } finally {
            setStdLoading(false);
        }
    };

    const save = async () => {
        if (!nom.trim()) return toast.error("Nom obligatoire");
        setSaving(true);
        try {
            const placeholders = placeholdersStr
                .split(/[,\n]/)
                .map((p) => p.trim())
                .filter(Boolean);
            await templateImpressionUpdate(templateId, {
                nom: nom.trim(),
                type_cible: typeCible,
                sous_type: sousType.trim() ? sousType.trim() : null,
                format_recommande: format,
                actif,
                structure_markdown: structure,
                placeholders,
            });
            toast.success("Template mis à jour");
            await onSaved();
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur lors de l'enregistrement");
        } finally {
            setSaving(false);
        }
    };

    return (
        <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="fixed top-0 right-0 z-[100] h-full w-full max-w-xl bg-ink-50 shadow-raise border-l border-ink-200 flex flex-col"
            role="dialog"
            aria-modal="false"
            aria-label="Édition du template"
        >
            <div className="flex items-center gap-3 bg-ink-50/95 backdrop-blur border-b border-ink-200 px-5 py-4 shrink-0">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-accent-400 shrink-0">
                    <FileText className="h-5 w-5" />
                </span>
                <div className="flex-1 min-w-0">
                    <div className="font-display text-xl text-ink-900 leading-tight truncate">
                        {template?.nom || "Template"}
                    </div>
                    <div className="text-xs text-ink-500">
                        {cibleLabel(typeCible)} · {format}
                    </div>
                </div>
                <button
                    onClick={onClose}
                    aria-label="Fermer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-5">
                {loading ? (
                    <LoadingBlock label="Chargement du template…" />
                ) : !template ? (
                    <EmptyState
                        icon={FileText}
                        title="Introuvable"
                        text="Ce template est indisponible."
                    />
                ) : (
                    <>
                        <div className="panel p-4 space-y-3">
                            <Field label="Nom">
                                <Input
                                    value={nom}
                                    onChange={(e) => setNom(e.target.value)}
                                    placeholder="Nom du template"
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Type de cible">
                                    <select
                                        value={typeCible}
                                        onChange={(e) =>
                                            onTypeCibleChange(
                                                e.target.value as TypeCibleTemplate,
                                            )
                                        }
                                        className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm focus:border-accent-400 outline-none"
                                    >
                                        {TYPES_CIBLE.map((t) => (
                                            <option key={t.value} value={t.value}>
                                                {t.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="Format recommandé">
                                    <select
                                        value={format}
                                        onChange={(e) =>
                                            setFormat(e.target.value as "docx" | "xlsx")
                                        }
                                        className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm focus:border-accent-400 outline-none"
                                    >
                                        {FORMATS.map((f) => (
                                            <option key={f.value} value={f.value}>
                                                {f.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                            </div>
                            <Field label="Sous-type">
                                <SousTypeSelect
                                    typeCible={typeCible}
                                    value={sousType}
                                    onChange={setSousType}
                                    congeTypes={congeTypes}
                                />
                            </Field>
                            <button
                                onClick={() => setActif((v) => !v)}
                                className="inline-flex items-center gap-2 h-9 px-3 rounded-md border-2 border-ink-200 bg-white text-sm font-semibold text-ink-700 hover:bg-ink-50"
                            >
                                <Power
                                    className={`h-4 w-4 ${actif ? "text-emerald-600" : "text-ink-400"}`}
                                    strokeWidth={2.6}
                                />
                                {actif ? "Actif" : "Inactif"}
                            </button>
                        </div>

                        <div className="panel p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="label-micro flex items-center gap-1.5">
                                    <Braces className="h-3 w-3 text-accent-600" /> Placeholders
                                </div>
                                <Button
                                    onClick={chargerStandards}
                                    disabled={stdLoading}
                                    className="btn-outline"
                                >
                                    {stdLoading ? (
                                        <Spinner className="h-4 w-4" />
                                    ) : (
                                        <Sparkles className="h-4 w-4" strokeWidth={2.6} />
                                    )}
                                    Placeholders standards
                                </Button>
                            </div>
                            <textarea
                                value={placeholdersStr}
                                onChange={(e) => setPlaceholdersStr(e.target.value)}
                                rows={3}
                                placeholder="Séparés par des virgules"
                                className="w-full rounded-md border-2 border-ink-200 bg-white px-3 py-2 text-sm font-mono focus:border-accent-400 outline-none"
                            />
                            {std && (
                                <div className="rounded-md border border-ink-200 bg-white p-3">
                                    <div className="label-micro mb-2">
                                        Disponibles pour {cibleLabel(std.type_cible)}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {std.placeholders.length === 0 ? (
                                            <span className="text-[12px] text-ink-500">
                                                Aucun placeholder standard.
                                            </span>
                                        ) : (
                                            std.placeholders.map((p) => (
                                                <button
                                                    key={p}
                                                    onClick={() =>
                                                        setPlaceholdersStr((cur) => {
                                                            const list = cur
                                                                .split(/[,\n]/)
                                                                .map((x) => x.trim())
                                                                .filter(Boolean);
                                                            if (list.includes(p)) return cur;
                                                            return [...list, p].join(", ");
                                                        })
                                                    }
                                                    className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-ink-200 bg-ink-50 text-ink-700 text-[11px] font-mono hover:bg-accent-50"
                                                >
                                                    {p}
                                                </button>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="panel p-4 space-y-3">
                            <div className="label-micro flex items-center gap-1.5">
                                <FileText className="h-3 w-3 text-accent-600" /> Structure
                                (Markdown)
                            </div>
                            <textarea
                                value={structure}
                                onChange={(e) => setStructure(e.target.value)}
                                rows={12}
                                placeholder="Structure markdown du document"
                                className="w-full rounded-md border-2 border-ink-200 bg-white px-3 py-2 text-sm font-mono focus:border-accent-400 outline-none"
                            />
                        </div>

                        <Button
                            onClick={save}
                            disabled={saving}
                            className="btn-accent w-full"
                        >
                            {saving ? (
                                <Spinner className="h-4 w-4" />
                            ) : (
                                <Save className="h-4 w-4" strokeWidth={2.6} />
                            )}
                            Enregistrer les modifications
                        </Button>
                    </>
                )}
            </div>
        </motion.aside>
    );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE D'IMPORT — templateImpressionScan (asynchrone via Celery)
   ════════════════════════════════════════════════════════════════════════ */

function ImportModal({
    congeTypes,
    onClose,
    onScanned,
}: {
    congeTypes: SousTypeOption[];
    onClose: () => void;
    onScanned: () => void | Promise<void>;
}) {
    const fileRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [typeCible, setTypeCible] = useState<TypeCibleTemplate>("demande_rh");
    const [sousType, setSousType] = useState("");
    const [nom, setNom] = useState("");
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<ScanTemplateResult | null>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const onTypeCibleChange = (v: TypeCibleTemplate) => {
        setTypeCible(v);
        setSousType("");
    };

    const scan = async () => {
        if (!file) return toast.error("Sélectionnez un fichier");
        setBusy(true);
        try {
            const r = await templateImpressionScan(
                file,
                typeCible,
                sousType.trim() || undefined,
                nom.trim() || undefined,
            );
            if (!r.ok) {
                toast.error(r.erreur ?? "Échec de l'analyse");
                setResult(null);
            } else {
                setResult(r);
                toast.success("Template analysé");
            }
        } catch (e: any) {
            toast.error(e?.message ?? "Erreur lors de l'analyse");
        } finally {
            setBusy(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-ink-900/40 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="panel w-full max-w-lg overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Importer un template"
            >
                <div className="px-5 py-4 border-b border-ink-200 flex items-center justify-between">
                    <div className="label-micro flex items-center gap-1.5">
                        <UploadCloud className="h-3 w-3 text-accent-600" /> Importer un
                        template
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Fermer"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    <button
                        onClick={() => fileRef.current?.click()}
                        className="w-full rounded-md border-2 border-dashed border-ink-200 bg-white px-4 py-6 text-center hover:border-accent-400 transition-colors"
                    >
                        <UploadCloud className="h-6 w-6 mx-auto text-ink-400" />
                        <div className="mt-2 text-sm font-semibold text-ink-900">
                            {file ? file.name : "Choisir un fichier"}
                        </div>
                        <div className="text-[11px] text-ink-500 mt-0.5">
                            Image du document (JPEG, PNG, .webp)
                        </div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                                setFile(e.target.files?.[0] ?? null);
                                setResult(null);
                            }}
                        />
                    </button>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Type de cible">
                            <select
                                value={typeCible}
                                onChange={(e) =>
                                    onTypeCibleChange(
                                        e.target.value as TypeCibleTemplate,
                                    )
                                }
                                className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm focus:border-accent-400 outline-none"
                            >
                                {TYPES_CIBLE.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Sous-type">
                            <SousTypeSelect
                                typeCible={typeCible}
                                value={sousType}
                                onChange={setSousType}
                                congeTypes={congeTypes}
                            />
                        </Field>
                    </div>
                    <Field label="Nom">
                        <Input
                            value={nom}
                            onChange={(e) => setNom(e.target.value)}
                            placeholder="Optionnel"
                        />
                    </Field>

                    {result && (
                        <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 space-y-2">
                            <div className="flex items-center gap-1.5 text-emerald-700 text-sm font-semibold">
                                <CheckCircle2 className="h-4 w-4" /> {result.nom}
                            </div>
                            <div className="text-[12px] text-ink-600 font-mono">
                                {cibleLabel(result.type_cible)}
                                {result.sous_type ? ` · ${result.sous_type}` : ""} ·{" "}
                                {result.format_recommande}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {result.placeholders_detectes.map((p) => (
                                    <span
                                        key={p}
                                        className="inline-flex items-center h-6 px-2 rounded-md border border-ink-200 bg-white text-ink-700 text-[11px] font-mono"
                                    >
                                        {p}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-5 py-4 border-t border-ink-200 flex gap-2 justify-end">
                    <Button onClick={onClose} className="btn-outline">
                        {result ? "Fermer" : "Annuler"}
                    </Button>
                    {result ? (
                        <Button onClick={onScanned} className="btn-accent">
                            <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} /> Terminer
                        </Button>
                    ) : (
                        <Button onClick={scan} disabled={busy} className="btn-accent">
                            {busy ? (
                                <Spinner className="h-4 w-4" />
                            ) : (
                                <Sparkles className="h-4 w-4" strokeWidth={2.6} />
                            )}
                            Analyser
                        </Button>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
}

export default TemplatesImpressionSection;