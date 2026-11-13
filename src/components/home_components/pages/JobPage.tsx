import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Building2,
  MapPin,
  Briefcase,
  GraduationCap,
  Laptop,
  Wallet,
  AlertTriangle,
} from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import { getJobOffer, type JobOfferDetail } from "@/lib/api";
import { ShareBar } from "../sections/ShareBar";
import { JobSuggestions } from "../sections/JobSuggestions";
import { ViewMarcheJob } from "../sections/ViewMarcheJob";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(appLocale(), {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function JobPage() {
  const { slug } = useParams<{ slug: string }>();
  const [offre, setOffre] = useState<JobOfferDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setOffre(null);
    setError(null);

    getJobOffer(slug)
      .then((data) => {
        if (!cancelled) setOffre(data);
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || tt("Offre introuvable"));
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Titre / description mis à jour pour le partage & le prerender
  useEffect(() => {
    if (!offre) return;

    document.title = `${offre.poste} — ${offre.entreprise} — RH Manager`;

    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", offre.resume_accrocheur);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute(
      "href",
      `https://rhmanager.site/emplois/${offre.slug}`,
    );
  }, [offre]);

  // Données structurées JobPosting fournies par l'API
  useEffect(() => {
    if (!offre?.schema_jobposting) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.text = JSON.stringify(offre.schema_jobposting);
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, [offre]);

  const shareUrl = offre ? `https://rhmanager.site/emplois/${offre.slug}` : "";

  const lieu = offre
    ? [offre.localisation_quartier, offre.localisation_ville]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div
      {...(offre || error ? { "data-prerender-ready": "" } : {})}
      className="min-h-screen w-full bg-ink-50 text-ink-900"
    >
      <Header />

      <main className="max-w-3xl mx-auto px-6 py-20">
        <Link
          to="/emplois"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />{tt("Toutes les offres")}</Link>

        {error && (
          <div className="panel p-6 flex items-start gap-3 border-s-4 border-s-rose-500">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-ink-900">{tt("Offre indisponible")}</div>
              <p className="text-sm text-ink-600">{error}</p>
            </div>
          </div>
        )}

        {!offre && !error && (
          <div className="space-y-4">
            <div className="h-3 w-24 bg-ink-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-ink-100 rounded animate-pulse" />
            <div className="h-10 w-2/3 bg-ink-100 rounded animate-pulse" />
            <div className="h-64 w-full bg-ink-100 rounded animate-pulse mt-8" />
          </div>
        )}

        {offre && (
          <div className="relative">
            {/* Rail de partage collant — grands écrans uniquement */}
            <aside
              aria-label={tt("Partager cette offre")}
              className="hidden xl:block absolute top-0 -start-24 h-full"
            >
              <ShareBar variant="rail" url={shareUrl} titre={offre.poste} />
            </aside>

            <article>
              {offre.categorie_metier && (
                <div className="label-micro">{offre.categorie_metier}</div>
              )}

              <h1 className="font-display text-4xl md:text-5xl text-ink-900 tracking-tight leading-[1.1] mb-4">
                {offre.poste}
              </h1>

              <p className="text-lg text-ink-600 leading-relaxed mb-6">
                {offre.resume_accrocheur}
              </p>

              <div className="flex flex-wrap items-center gap-4 pb-8 mb-8 border-b border-ink-200 text-xs text-ink-500">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  {offre.entreprise}
                </span>
                {lieu && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {lieu}
                  </span>
                )}
                {offre.type_contrat && (
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" />
                    {offre.type_contrat}
                  </span>
                )}
                {formatDate(offre.date) && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(offre.date)}
                  </span>
                )}
              </div>

              {offre.image && (
                <div className="mb-8 overflow-hidden rounded-xl bg-ink-100 border border-ink-200">
                  <img
                    src={offre.image}
                    alt={offre.poste}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {offre.badges && offre.badges.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-8">
                  {offre.badges.map((b) => (
                    <span key={b} className="tag">
                      {b}
                    </span>
                  ))}
                </div>
              )}

              {/* Caractéristiques du poste */}
              <div className="panel p-6 mb-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {offre.secteur && (
                    <div>
                      <div className="label-micro">{tt("Secteur")}</div>
                      <p className="text-sm text-ink-700">{offre.secteur}</p>
                    </div>
                  )}
                  {offre.niveau_experience && (
                    <div>
                      <div className="label-micro">{tt("Expérience")}</div>
                      <p className="text-sm text-ink-700 inline-flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5 text-ink-400" />
                        {offre.niveau_experience}
                      </p>
                    </div>
                  )}
                  {offre.niveau_etudes && (
                    <div>
                      <div className="label-micro">{tt("Niveau d'études")}</div>
                      <p className="text-sm text-ink-700 inline-flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-ink-400" />
                        {offre.niveau_etudes}
                      </p>
                    </div>
                  )}
                  {offre.salaire_estime && (
                    <div>
                      <div className="label-micro">{tt("Salaire estimé")}</div>
                      <p className="text-sm text-ink-700 inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-ink-400" />
                        {offre.salaire_estime}
                      </p>
                    </div>
                  )}
                  {offre.teletravail_possible && (
                    <div>
                      <div className="label-micro">{tt("Télétravail")}</div>
                      <p className="text-sm text-ink-700 inline-flex items-center gap-1.5">
                        <Laptop className="h-3.5 w-3.5 text-ink-400" />{tt("Possible")}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Entreprise */}
              {(offre.entreprise_description ||
                offre.entreprise_logo_url ||
                offre.entreprise_lien_externe) && (
                <div className="panel p-6 mb-8">
                  <div className="flex items-start gap-4">
                    {offre.entreprise_logo_url && (
                      <img
                        src={offre.entreprise_logo_url}
                        alt={offre.entreprise}
                        loading="lazy"
                        className="h-12 w-12 rounded-xl object-contain bg-ink-100 border border-ink-200 shrink-0"
                      />
                    )}
                    <div>
                      <div className="label-micro">{tt("L'entreprise")}</div>
                      <h2 className="font-display text-xl text-ink-900 leading-tight mb-2">
                        {offre.entreprise}
                      </h2>
                      {offre.entreprise_description && (
                        <p className="text-sm text-ink-600 leading-relaxed">
                          {offre.entreprise_description}
                        </p>
                      )}
                      {offre.entreprise_lien_externe && (
                        <a
                          href={offre.entreprise_lien_externe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-accent-600 transition-colors duration-150"
                        >{tt("Site de l'entreprise")}<ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Source de l'offre */}
              <div className="panel p-6">
                <div className="label-micro">{tt("Postuler")}</div>
                <p className="text-sm text-ink-600 leading-relaxed mb-4">{tt("Offre publiée sur {{domaine_source}}", { domaine_source: offre.domaine_source })}{formatDate(offre.date_publication_source)
                    ? ` le ${formatDate(offre.date_publication_source)}`
                    : ""}
                  .
                </p>
                <a
                  href={offre.url_source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline inline-flex items-center justify-center"
                >{tt("Voir l'annonce d'origine")}<ArrowUpRight className="h-4 w-4 ms-2" aria-hidden="true" />
                </a>
              </div>

              {offre.mots_cles_seo && offre.mots_cles_seo.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-10 pt-8 border-t border-ink-200">
                  {offre.mots_cles_seo.map((m) => (
                    <span key={m} className="tag">
                      {m}
                    </span>
                  ))}
                </div>
              )}

              {/* Barre de partage en fin de page — écrans < xl */}
              <div className="xl:hidden">
                <ShareBar url={shareUrl} titre={offre.poste} />
              </div>
            </article>
            <ViewMarcheJob
              key={offre.slug}
              poste={offre.poste}
              ville={offre.localisation_ville}
            />

            {slug && <JobSuggestions key={slug} slug={slug} />}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default JobPage;