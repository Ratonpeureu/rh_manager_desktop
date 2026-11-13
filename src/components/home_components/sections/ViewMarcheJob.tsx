import { useEffect, useState } from "react";
import {
  motion,
  AnimatePresence,
  animate,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  ChevronDown,
  Radar,
  Sparkles,
} from "lucide-react";
import { getRapportMarche, type RapportMarche } from "@/lib/api";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const EASE = [0.23, 1, 0.32, 1] as const;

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

/** Compteur animé — la valeur vient telle quelle du backend. */
function Compteur({ valeur }: { valeur: number }) {
  const [affiche, setAffiche] = useState(valeur);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) {
      setAffiche(valeur);
      return;
    }
    setAffiche(0);
    const controls = animate(0, valeur, {
      duration: 0.7,
      ease: EASE,
      onUpdate: (v) => setAffiche(Math.round(v)),
    });
    return () => controls.stop();
  }, [valeur, reduce]);

  return <>{affiche.toLocaleString(appLocale())}</>;
}

function PastilleNouvelles({ nombre }: { nombre: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent-600">
      <span className="relative flex h-1.5 w-1.5">
        <motion.span
          className="absolute inline-flex h-full w-full rounded-full bg-accent-500"
          animate={{ opacity: [0.6, 0, 0.6], scale: [1, 2.4, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent-500" />
      </span>
      {nombre} nouvelles
    </span>
  );
}

function LigneSite({
  site,
  rang,
  part,
  actif,
  onSurvol,
}: {
  site: RapportMarche["sites"][number];
  rang: number;
  part: number;
  actif: boolean;
  onSurvol: (v: boolean) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const aEchantillon = !!site.echantillon && site.echantillon.length > 0;

  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.3, ease: EASE, delay: Math.min(rang, 8) * 0.05 }}
      onMouseEnter={() => onSurvol(true)}
      onMouseLeave={() => onSurvol(false)}
      className="group relative border-b border-ink-200 last:border-b-0"
    >
      {/* Filet d'accent au survol */}
      <span
        aria-hidden="true"
        className={`absolute start-0 top-0 h-full w-px origin-top bg-accent-500 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          actif ? "scale-y-100" : "scale-y-0"
        }`}
      />

      <div className="flex items-center gap-4 py-5 ps-4 pe-1">
        <span className="w-6 shrink-0 font-display text-sm tabular-nums text-ink-300">
          {String(rang + 1).padStart(2, "0")}
        </span>

        {site.logo_url ? (
          <img
            src={site.logo_url}
            alt=""
            loading="lazy"
            className="h-10 w-10 shrink-0 rounded-xl border border-ink-200 bg-white object-contain p-1"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-ink-100">
            <Building2 className="h-4 w-4 text-ink-300" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="truncate font-display text-base text-ink-900">
              {site.nom}
            </span>
            {site.nouvelles_offres > 0 && (
              <PastilleNouvelles nombre={site.nouvelles_offres} />
            )}
          </div>
          <div className="truncate text-xs text-ink-500">{site.domaine}</div>
        </div>

        <div className="shrink-0 text-end">
          <div className="font-display text-2xl leading-none tabular-nums text-ink-900">
            {site.estimation_precise ? "" : "≈"}
            <Compteur valeur={site.nombre_offres_estime} />
          </div>
          <div className="mt-1 text-[10px] uppercase tracking-wider text-ink-500">{tt("{{round}}% du marché", { round: Math.round(part * 100) })}</div>
        </div>

        {aEchantillon ? (
          <button
            type="button"
            onClick={() => setOuvert((v) => !v)}
            aria-expanded={ouvert}
            className="ms-1 shrink-0 rounded-lg p-2 text-ink-400 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-500"
          >
            <span className="sr-only">
              {ouvert ? tt("Masquer les exemples") : tt("Voir des exemples d'offres")}
            </span>
            <motion.span
              animate={{ rotate: ouvert ? 180 : 0 }}
              transition={{ duration: 0.15, ease: EASE }}
              className="block"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </motion.span>
          </button>
        ) : (
          <span className="ms-1 h-8 w-8 shrink-0" aria-hidden="true" />
        )}
      </div>

      <AnimatePresence initial={false}>
        {ouvert && aEchantillon && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <ul className="mb-5 ms-[5rem] space-y-2 border-s border-ink-200 ps-4">
              {site.echantillon.map((e, i) => (
                <motion.li
                  key={e.url + i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, ease: EASE, delay: 0.04 + i * 0.04 }}
                >
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/lien inline-flex items-start gap-1.5 text-sm text-ink-600 transition-colors duration-150 hover:text-accent-600"
                  >
                    <span>{e.titre}</span>
                    <ArrowUpRight
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400 transition-[transform,color] duration-150 group-hover/lien:-translate-y-0.5 group-hover/lien:translate-x-0.5 group-hover/lien:text-accent-600"
                      aria-hidden="true"
                    />
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function ViewMarcheJob({
  poste,
  ville,
}: {
  poste: string;
  ville?: string | null;
}) {
  const [rapport, setRapport] = useState<RapportMarche | null>(null);
  const [echec, setEchec] = useState(false);
  const [survole, setSurvole] = useState<number | null>(null);

  const posteNettoye = poste?.trim() ?? "";
  const villeNettoyee = ville?.trim() || undefined;

  useEffect(() => {
    if (!posteNettoye) return;

    const controller = new AbortController();
    setRapport(null);
    setEchec(false);

    getRapportMarche(posteNettoye, villeNettoyee, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRapport(data);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        if (e instanceof DOMException && e.name === "AbortError") return;
        // Ne jamais avaler l'erreur en silence : c'est ce qui masquait la panne.
        console.warn("[ViewMarcheJob] rapport marché indisponible", e);
        setEchec(true);
      });

    return () => controller.abort();
  }, [posteNettoye, villeNettoyee]);

  // Pas de poste exploitable, échec réseau, ou marché vide : on n'affiche rien.
  if (!posteNettoye) return null;
  if (echec) return null;
  if (rapport && rapport.nb_sites_avec_offres === 0) return null;

  const total = rapport?.total_offres_estime ?? 0;
  const sommeSites =
    rapport?.sites.reduce((s, x) => s + x.nombre_offres_estime, 0) || 1;
  const lieu = rapport?.ville?.trim() || villeNettoyee || null;

  return (
    <section
      aria-labelledby="marche-emploi-titre"
      className="mt-20 border-t border-ink-200 pt-10"
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <div className="label-micro">{tt("Vue du marché")}</div>
          <h2
            id="marche-emploi-titre"
            className="font-display text-2xl tracking-tight text-ink-900 md:text-3xl"
          >{tt("Ce poste ailleurs")}{lieu ? tt("à {{lieu}}", { lieu }) : ""}
          </h2>
        </div>

        {rapport && formatDate(rapport.date_generation) && (
          <span className="hidden shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500 sm:inline-flex">
            {rapport.perime ? tt("Daté du") : tt("Actualisé le")}{" "}
            {formatDate(rapport.date_generation)}
          </span>
        )}
      </div>

      {/* Chargement */}
      {!rapport && (
        <div className="panel overflow-hidden p-0">
          <div className="h-40 w-full animate-pulse bg-ink-100" />
          <div className="space-y-5 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-ink-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-1/5 animate-pulse rounded bg-ink-100" />
                </div>
                <div className="h-6 w-12 animate-pulse rounded bg-ink-100" />
              </div>
            ))}
          </div>
        </div>
      )}

      {rapport && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="panel overflow-hidden p-0"
        >
          {/* Bandeau chiffre-clé */}
          <div className="relative bg-ink-900 px-6 py-8 text-white sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
                  <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                  {rapport.estimation_precise
                    ? tt("Offres en ligne")
                    : tt("Offres en ligne (estimation)")}
                </div>
                <div className="font-display text-6xl leading-none tracking-tight tabular-nums md:text-7xl">
                  {rapport.estimation_precise ? "" : "≈"}
                  <Compteur valeur={total} />
                </div>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.3, ease: EASE, delay: 0.1 }}
                  style={{ transformOrigin: "left" }}
                  className="mt-4 h-0.5 w-28 bg-accent-500"
                />
              </div>

              <div className="flex items-end gap-8">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">{tt("Sites")}</div>
                  <div className="mt-1 font-display text-3xl leading-none tabular-nums">
                    <Compteur valeur={rapport.nb_sites_avec_offres} />
                  </div>
                </div>

                {rapport.nouvelles_offres_total > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">{tt("Cette semaine")}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-display text-3xl leading-none tabular-nums text-accent-500">
                        +<Compteur valeur={rapport.nouvelles_offres_total} />
                      </span>
                      <Sparkles className="h-4 w-4 text-accent-500" aria-hidden="true" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Répartition en une seule barre segmentée */}
            <div className="mt-8">
              <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full">
                {rapport.sites.map((s, i) => (
                  <motion.span
                    key={s.site_id}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.3, ease: EASE, delay: 0.15 + i * 0.05 }}
                    onMouseEnter={() => setSurvole(i)}
                    onMouseLeave={() => setSurvole(null)}
                    style={{
                      flexGrow: s.nombre_offres_estime,
                      transformOrigin: "left",
                      opacity: survole === null || survole === i ? 1 : 0.35,
                    }}
                    className={`h-full rounded-full transition-opacity duration-150 ${
                      i === 0 ? "bg-accent-500" : "bg-white/35"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="mt-3 text-[11px] text-white/50">{tt("Répartition des offres par site")}</div>
            </div>
          </div>

          {/* Détail par site */}
          <ul className="px-2 sm:px-4">
            {rapport.sites.map((s, i) => (
              <LigneSite
                key={s.site_id}
                site={s}
                rang={i}
                part={s.nombre_offres_estime / sommeSites}
                actif={survole === i}
                onSurvol={(v) => setSurvole(v ? i : null)}
              />
            ))}
          </ul>
        </motion.div>
      )}
    </section>
  );
}

export default ViewMarcheJob;