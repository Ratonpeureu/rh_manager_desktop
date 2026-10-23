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
    ArrowUpRight,
    Lock,
    KeyRound,
    Send,
    UserCog,
    User,
    Paperclip,
    Users,
    ListChecks,
    type LucideIcon,
} from "lucide-react";
import { Footer } from '../components/home_components/sections/footer';
import { Header } from "@/components/home_components/sections/Header";
// ── Illustration disponible (chiffrement messagerie) ──
import imgChiffrement from "../assets/images_home/chiffrement_messagerie.webp";

const ENDPOINT = "https://rhmanager.site/api/legal/guide_messagerie";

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
        icon: Lock,
        image: imgChiffrement,
        caption: "Messagerie interne chiffrée de bout en bout",
    },
    "2": { icon: KeyRound },
    "3": { icon: UserCog },
    "4": { icon: User },
    "5": { icon: Paperclip },
    "6": { icon: Users },
    "7": { icon: ListChecks },
};

/* ──────────────────────────────────────────────
   Helpers de rendu texte
   ────────────────────────────────────────────── */
const SUBHEADING = /^[a-z]\)\s/i;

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

    // Tableaux séparés par tabulations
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
                                                ? "font-semibold text-ink-900"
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

    // Sous-titre "a) ..." / "b) ..."
    if (SUBHEADING.test(lines[0])) {
        const [first, ...rest] = lines;
        return (
            <div className="my-4 rounded-xl border-l-4 border-accent-400 bg-accent-50 p-4">
                <h3 className="flex items-center gap-2 font-semibold text-ink-900 mb-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-400 text-ink-900">
                        <Send className="h-3.5 w-3.5" />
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

    // Encadré "Résumé de la sécurité :" ou "Exemple :"
    if (/^(résumé|exemple)\s*(de\s+la\s+sécurité)?\s*:/i.test(trimmed)) {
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
        .find((b) => b && !b.includes("\t") && !SUBHEADING.test(b));
    if (!block) return "";
    const text = block
        .split("\n")
        .map((l) => l.trim())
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
                    Lire la section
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
export default function GuideMessagerie() {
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
                            <Lock className="h-3.5 w-3.5" />
                            Messagerie chiffrée
                        </div>
                        <h1 className="section-title text-4xl md:text-5xl max-w-3xl">
                            {data?.title ??
                                (loading
                                    ? "Chargement…"
                                    : "La messagerie interne chiffrée de RH_manager")}
                        </h1>
                        {data?.description && (
                            <p className="text-ink-600 text-lg leading-relaxed max-w-3xl mt-4">
                                {data.description}
                            </p>
                        )}
                    </div>
                </section>

                <main className="max-w-7xl mx-auto px-6 py-12">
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
