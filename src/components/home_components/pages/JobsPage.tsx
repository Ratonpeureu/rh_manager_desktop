import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  Briefcase,
  MapPin,
  AlertTriangle,
} from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import { listJobOffers, type JobOfferListItem } from "@/lib/api";

// Taille de page côté API. Si tu exposes une constante depuis `@/lib/api`
// (comme BLOG_PAGE_SIZE), remplace cette ligne par l'import correspondant.
const JOB_PAGE_SIZE = 20;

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

export function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const categorie_metier = searchParams.get("categorie_metier") || undefined;
  const secteur = searchParams.get("secteur") || undefined;
  const ville = searchParams.get("ville") || undefined;
  const type_contrat = searchParams.get("type_contrat") || undefined;
  const page = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);

  const [offres, setOffres] = useState<JobOfferListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setOffres(null);
    setError(null);

    listJobOffers({ categorie_metier, secteur, ville, type_contrat, page })
      .then((data) => {
        if (!cancelled) setOffres(data);
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || "Chargement impossible");
      });

    return () => {
      cancelled = true;
    };
  }, [categorie_metier, secteur, ville, type_contrat, page]);

  const goTo = (next: { categorie_metier?: string; page?: number }) => {
    const params = new URLSearchParams(searchParams);

    if ("categorie_metier" in next) {
      if (next.categorie_metier)
        params.set("categorie_metier", next.categorie_metier);
      else params.delete("categorie_metier");
    }

    const p = next.page ?? 1;
    if (p > 1) params.set("page", String(p));
    else params.delete("page");

    setSearchParams(params);
    window.scrollTo({ top: 0 });
  };

  const hasNext = !!offres && offres.length === JOB_PAGE_SIZE;

  const categories = Array.from(
    new Set((offres || []).map((o) => o.categorie_metier).filter(Boolean)),
  ) as string[];

  return (
    <div
      data-prerender-ready=""
      className="min-h-screen w-full bg-ink-50 text-ink-900"
    >
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-3xl mb-12">
          <div className="label-micro">Emploi</div>
          <h1 className="font-display text-4xl md:text-6xl text-ink-900 tracking-tight leading-[1.05] mb-4">
            Offres d'emploi
          </h1>
          <p className="text-base md:text-lg text-ink-600 leading-relaxed">
            Postes ouverts par métier, secteur, ville et type de contrat.
          </p>
        </div>

        {/* Filtres catégorie métier */}
        {(categorie_metier || categories.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 mb-10">
            <button
              type="button"
              onClick={() => goTo({ categorie_metier: undefined, page: 1 })}
              className={`tag ${!categorie_metier ? "border-accent-500 text-ink-900" : ""}`}
            >
              Tous
            </button>

            {categorie_metier && !categories.includes(categorie_metier) && (
              <button type="button" className="tag border-accent-500 text-ink-900">
                {categorie_metier}
              </button>
            )}

            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => goTo({ categorie_metier: c, page: 1 })}
                className={`tag ${categorie_metier === c ? "border-accent-500 text-ink-900" : ""}`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* Erreur */}
        {error && (
          <div className="panel p-6 flex items-start gap-3 border-l-4 border-l-rose-500">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-ink-900">
                Offres indisponibles
              </div>
              <p className="text-sm text-ink-600">{error}</p>
            </div>
          </div>
        )}

        {/* Chargement */}
        {!offres && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="panel p-0 overflow-hidden">
                <div className="h-44 w-full bg-ink-100 animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-ink-100 rounded animate-pulse" />
                  <div className="h-4 w-full bg-ink-100 rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-ink-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Vide */}
        {offres && offres.length === 0 && (
          <div className="panel p-10 text-center">
            <Briefcase className="h-7 w-7 text-ink-300 mx-auto mb-3" />
            <p className="text-sm text-ink-600">
              Aucune offre publiée pour le moment.
            </p>
          </div>
        )}

        {/* Grille */}
        {offres && offres.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {offres.map((o, idx) => (
              <motion.article
                key={o.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: Math.min(idx, 8) * 0.04 }}
                className="panel panel-hover p-0 overflow-hidden flex flex-col h-full"
              >
                <Link
                  to={`/emplois/${o.slug}`}
                  className="flex flex-col h-full focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-500"
                >
                  <div className="h-44 w-full bg-ink-100 border-b border-ink-200 overflow-hidden">
                    {o.image ? (
                      <img
                        src={o.image}
                        alt={o.poste}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Briefcase className="h-7 w-7 text-ink-300" />
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {o.categorie_metier && (
                        <span className="tag">{o.categorie_metier}</span>
                      )}
                      {o.type_contrat && (
                        <span className="tag">{o.type_contrat}</span>
                      )}
                      {formatDate(o.date) && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDate(o.date)}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-xl text-ink-900 leading-tight mb-1">
                      {o.poste}
                    </h2>

                    <div className="flex flex-wrap items-center gap-3 mb-2 text-xs text-ink-500">
                      <span className="font-semibold text-ink-700">
                        {o.entreprise}
                      </span>
                      {o.localisation_ville && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {o.localisation_ville}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-ink-600 leading-relaxed">
                      {o.resume_accrocheur}
                    </p>

                    {o.badges && o.badges.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {o.badges.map((b) => (
                          <span key={b} className="tag">
                            {b}
                          </span>
                        ))}
                      </div>
                    )}

                    <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-800">
                      Voir l'offre
                      <ArrowRight className="h-3.5 w-3.5 text-accent-600" />
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {offres && (page > 1 || hasNext) && (
          <div className="mt-12 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => goTo({ page: page - 1 })}
              className="btn-outline inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Précédent
            </button>

            <span className="text-xs uppercase tracking-wider font-semibold text-ink-500">
              Page {page}
            </span>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => goTo({ page: page + 1 })}
              className="btn-outline inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Suivant
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default JobsPage;