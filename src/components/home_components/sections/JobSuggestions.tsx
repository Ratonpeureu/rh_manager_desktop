import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Briefcase } from "lucide-react";
import {
  getJobOfferSuggestions,
  type JobOfferListItem,
} from "@/lib/api";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(appLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function JobSuggestions({ slug }: { slug: string }) {
  const [offres, setOffres] = useState<JobOfferListItem[] | null>(null);
  const [echec, setEchec] = useState(false);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setOffres(null);
    setEchec(false);

    getJobOfferSuggestions(slug)
      .then((data) => {
        if (!cancelled) setOffres(data);
      })
      .catch(() => {
        if (!cancelled) setEchec(true);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Révélation à l'entrée dans le viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || visible) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [offres, visible]);

  // Erreur ou aucune suggestion : on n'affiche rien du tout
  if (echec || (offres && offres.length === 0)) return null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="suggestions-offres-titre"
      className="mt-20 pt-10 border-t border-ink-200"
    >
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <div className="label-micro">{tt("À découvrir ensuite")}</div>
          <h2
            id="suggestions-offres-titre"
            className="font-display text-2xl md:text-3xl text-ink-900 tracking-tight"
          >{tt("Offres similaires")}</h2>
        </div>
        <Link
          to="/emplois"
          className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-accent-600 transition-colors duration-150 shrink-0"
        >{tt("Toutes les offres")}<ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {!offres && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[16/10] w-full bg-ink-100 rounded-xl animate-pulse" />
              <div className="h-4 w-3/4 bg-ink-100 rounded animate-pulse" />
              <div className="h-3 w-full bg-ink-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {offres && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {offres.map((o, i) => (
            <li
              key={o.slug}
              style={{
                transitionDelay: visible ? `${Math.min(i, 5) * 60}ms` : "0ms",
              }}
              className={`transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                visible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-3"
              }`}
            >
              <Link
                to={`/emplois/${o.slug}`}
                className="group flex h-full flex-col rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
              >
                <div className="relative overflow-hidden rounded-xl bg-ink-100 aspect-[16/10]">
                  {o.image ? (
                    <img
                      src={o.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <Briefcase
                        className="h-7 w-7 text-ink-300"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                  {o.categorie_metier && (
                    <span className="absolute start-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-700">
                      {o.categorie_metier}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-lg leading-snug text-ink-900 transition-colors duration-150 group-hover:text-accent-600">
                  {o.poste}
                </h3>
                <p className="mt-1 text-xs font-semibold text-ink-700">
                  {o.entreprise}
                  {o.localisation_ville ? ` — ${o.localisation_ville}` : ""}
                </p>
                <p className="mt-2 text-sm text-ink-600 leading-relaxed line-clamp-2">
                  {o.resume_accrocheur}
                </p>

                <div className="mt-auto pt-4 flex items-center gap-1.5 text-xs text-ink-500">
                  {formatDate(o.date) && (
                    <>
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(o.date)}
                    </>
                  )}
                  <ArrowUpRight
                    className="ms-auto h-4 w-4 text-ink-400 transition-[transform,color] duration-150 group-hover:text-accent-600 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}