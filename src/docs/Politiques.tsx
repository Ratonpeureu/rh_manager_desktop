// pages/PolitiqueConfidentialite.tsx
import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
    useCallback,
} from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
    ShieldCheck,
    ShieldAlert,
    RefreshCw,
    Loader2,
    FileText,
    CalendarClock,
    ArrowLeft,
    List,
} from "lucide-react";
import { Footer } from '../components/home_components/sections/footer';
import { Header } from "@/components/home_components/sections/Header";
const ENDPOINT = "https://rhmanager.site/api/legal/politique-confidentialite";

type Section = { id: string; title: string; content: string };
type Politique = {
    title: string;
    lastUpdate: string;
    sections: Section[];
};

/* ──────────────────────────────────────────────
   Helpers de rendu du contenu (aucune donnée inventée)
   ────────────────────────────────────────────── */

const SUBHEADING = /^\d+(\.\d+)+\s/; // "4.1 ", "10.3 ", "6.2 "
const linkify = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\S+@\S+\.\w+|www\.[^\s)]+)/g);
    return parts.map((p, i) => {
        if (/^\S+@\S+\.\w+$/.test(p)) {
            return (
                <a
                    key={i}
                    href={`mailto:${p}`}
                    className="text-accent-700 font-semibold hover:underline"
                >
                    {p}
                </a>
            );
        }
        if (/^www\./.test(p)) {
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
        }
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

    // Bloc JSON / code
    const trimmed = block.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        return (
            <pre className="panel !bg-ink-900 !border-ink-800 text-ink-100 font-mono text-xs leading-relaxed p-4 overflow-x-auto my-2">
                {block}
            </pre>
        );
    }

    // Tableau à tabulations (≥ 2 lignes contenant \t)
    const tabLines = lines.filter((l) => l.includes("\t"));
    if (tabLines.length >= 2) {
        const [head, ...body] = tabLines;
        const headers = head.split("\t");
        return (
            <div className="panel overflow-x-auto my-2">
                <table className="table-base">
                    <thead>
                        <tr>
                            {headers.map((h, i) => (
                                <th key={i}>{h.trim()}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {body.map((row, ri) => {
                            const cells = row.split("\t");
                            return (
                                <tr key={ri}>
                                    {cells.map((c, ci) => (
                                        <td key={ci}>{c.trim()}</td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    }

    // Sous-titre numéroté (ex : "4.1 Accéder aux règles")
    if (SUBHEADING.test(lines[0])) {
        const [first, ...rest] = lines;
        return (
            <div className="my-3">
                <h3 className="flex items-center font-semibold text-ink-900 mb-1.5">
                    <span className="marker-dot" />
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

    // Paragraphe standard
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

/* ──────────────────────────────────────────────
   Page
   ────────────────────────────────────────────── */

export default function PolitiqueConfidentialite() {
    const [data, setData] = useState<Politique | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [activeId, setActiveId] = useState<string>("");
    const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetch(ENDPOINT);
            if (!res.ok) throw new Error(String(res.status));
            const json = (await res.json()) as Politique;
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

    // Sommaire actif au scroll
    useEffect(() => {
        if (!data) return;
        const obs = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (e.isIntersecting)
                        setActiveId(
                            (e.target as HTMLElement).dataset.sid || "",
                        );
                });
            },
            { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
        );
        Object.values(sectionRefs.current).forEach(
            (el) => el && obs.observe(el),
        );
        return () => obs.disconnect();
    }, [data]);

    const scrollTo = (id: string) => {
        sectionRefs.current[id]?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    const sections = useMemo(() => data?.sections ?? [], [data]);

    return (
        <div className="w-full bg-ink-50 text-ink-900 min-h-screen">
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
                        <FileText className="h-3.5 w-3.5" />
                        Confidentialité
                    </div>
                    <h1 className="section-title text-4xl md:text-5xl max-w-3xl">
                        {data?.title ??
                            (loading
                                ? "Chargement…"
                                : "Politique de confidentialité")}
                    </h1>
                    {data?.lastUpdate && (
                        <span className="tag-accent mt-4 inline-flex items-center gap-1.5">
                            <CalendarClock className="h-3.5 w-3.5" />
                            Dernière mise à jour : {data.lastUpdate}
                        </span>
                    )}
                </div>
            </section>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Loading */}
                {loading && (
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        <div className="hidden lg:block">
                            <div className="panel p-4 space-y-3">
                                {Array.from({ length: 8 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className="h-4 rounded bg-ink-150 animate-pulse"
                                        style={{
                                            width: `${60 + (i % 4) * 10}%`,
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                        <div className="lg:col-span-3 space-y-6">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="panel p-6 space-y-3">
                                    <div className="h-6 w-1/2 rounded bg-ink-150 animate-pulse" />
                                    <div className="h-4 w-full rounded bg-ink-150 animate-pulse" />
                                    <div className="h-4 w-5/6 rounded bg-ink-150 animate-pulse" />
                                    <div className="h-4 w-2/3 rounded bg-ink-150 animate-pulse" />
                                </div>
                            ))}
                        </div>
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
                                Impossible de charger la politique de
                                confidentialité
                            </h2>
                            <p className="text-sm text-ink-600 mb-6">
                                Une erreur est survenue lors de la récupération
                                du document. Vérifiez votre connexion et
                                réessayez.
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

                {/* Content */}
                {!loading && !error && sections.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        {/* Sommaire */}
                        <nav aria-label="Sommaire" className="lg:col-span-1">
                            <div className="lg:sticky lg:top-24 panel p-4">
                                <div className="label-micro mb-3 flex items-center gap-2">
                                    <List className="h-3.5 w-3.5" />
                                    Sommaire
                                </div>
                                <ul className="space-y-1">
                                    {sections.map((s) => {
                                        const active = activeId === s.id;
                                        return (
                                            <li key={s.id}>
                                                <button
                                                    onClick={() =>
                                                        scrollTo(s.id)
                                                    }
                                                    className={`relative w-full text-left px-3 py-2 rounded-md text-sm transition-colors focus:outline-none focus-visible:shadow-focus ${
                                                        active
                                                            ? "nav-link-active"
                                                            : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                                                    }`}
                                                >
                                                    <span className="font-mono text-xs text-accent-600 mr-1.5">
                                                        {s.id}.
                                                    </span>
                                                    {s.title}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </nav>

                        {/* Sections */}
                        <div className="lg:col-span-3 space-y-6">
                            {sections.map((s, idx) => (
                                <motion.article
                                    key={s.id}
                                    data-sid={s.id}
                                    ref={(el) => {
                                        sectionRefs.current[s.id] = el;
                                    }}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: "-80px" }}
                                    transition={{
                                        duration: 0.4,
                                        delay: Math.min(idx * 0.03, 0.2),
                                    }}
                                    className="panel p-6 scroll-mt-24"
                                >
                                    <div className="flex items-start gap-3 mb-4 section-rule">
                                        <span className="font-mono text-sm font-bold text-accent-600 bg-accent-50 border border-accent-300 rounded h-7 min-w-7 px-1.5 flex items-center justify-center shrink-0 shadow-flat">
                                            {s.id}
                                        </span>
                                        <h2 className="font-display text-2xl text-ink-900 leading-tight">
                                            {s.title}
                                        </h2>
                                    </div>
                                    <SectionContent content={s.content} />
                                </motion.article>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            {/* Footer */}
            <Footer />
        </div>
    );
}
