import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Newspaper } from "lucide-react";

import { Link } from "react-router-dom";
import {
  listBlogArticles,
  type BlogArticleListItem,
} from "@/lib/api";
const MAX_ARTICLES = 4; // 3 à 5

function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function HomeBlogPreview() {
  const [articles, setArticles] = useState<BlogArticleListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listBlogArticles({ page: 1 })
      .then((data) => {
        if (!cancelled) setArticles(data.slice(0, MAX_ARTICLES));
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || "Chargement impossible");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Rien à afficher : on ne casse pas la page d'accueil
  if (error || (articles && articles.length === 0)) return null;

  return (
    <section
      id="actualites"
      aria-labelledby="actualites-title"
      className="py-24 bg-white border-y border-ink-200"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="label-micro">Actualités</div>
            <h2
              id="actualites-title"
              className="font-display text-4xl md:text-5xl text-ink-900 tracking-tight leading-[1.1] mb-4"
            >
              Guides, nouveautés et actualités RH
            </h2>
            <p className="text-base md:text-lg text-ink-600 leading-relaxed">
              Nos derniers articles sur la paie, la conformité et la gestion des
              équipes en Afrique francophone.
            </p>
          </div>

          <Link
            to="/actualites"
            className="btn-outline inline-flex items-center justify-center shrink-0 whitespace-nowrap"
          >
            Voir le blog
            <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </div>

        {/* Chargement */}
        {!articles && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: MAX_ARTICLES }).map((_, i) => (
              <div key={i} className="panel p-0 overflow-hidden">
                <div className="h-40 w-full bg-ink-100 animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-ink-100 rounded animate-pulse" />
                  <div className="h-4 w-full bg-ink-100 rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-ink-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Articles */}
        {articles && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {articles.map((a, idx) => (
              <motion.article
                key={a.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                className="panel panel-hover p-0 overflow-hidden flex flex-col h-full"
              >
                <Link
                  to={`/actualites/${a.slug}`}
                  className="flex flex-col h-full focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-500"
                >
                  <div className="h-40 w-full bg-ink-100 border-b border-ink-200 overflow-hidden">
                    {a.image ? (
                      <img
                        src={a.image}
                        alt={a.titre}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Newspaper className="h-7 w-7 text-ink-300" />
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {a.categorie && <span className="tag">{a.categorie}</span>}
                      {formatDate(a.date) && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDate(a.date)}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl text-ink-900 leading-tight mb-2">
                      {a.titre}
                    </h3>
                    <p className="text-sm text-ink-600 leading-relaxed line-clamp-3">
                      {a.chapo}
                    </p>

                    <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-800">
                      Lire l'article
                      <ArrowRight className="h-3.5 w-3.5 text-accent-600" />
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default HomeBlogPreview;