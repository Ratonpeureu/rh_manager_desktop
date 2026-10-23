import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, AlertTriangle, ArrowRight } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import {
  CALCULATEURS,
  getCalculateur,
  getMascotte,
} from "@/components/calculateurs/registry";
import { MascotteMor } from "@/components/calculateurs/MascotteMor";
import { accentStyles } from "@/components/mascotte_rh/utils/motionPresets.ts";

const EASE = [0.23, 1, 0.32, 1] as const;

export function CalculateurPage() {
  const { slug } = useParams<{ slug: string }>();
  const calc = getCalculateur(slug);
  const mascotte = calc ? getMascotte(calc.slug) : null;
  const accent = mascotte ? accentStyles[mascotte.accent] : null;

  useEffect(() => {
    if (!calc) return;
    document.title = `${calc.titre} — Calculateurs — RH Manager`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", calc.chapo);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute(
      "href",
      `https://rhmanager.site/calculateurs/${calc.slug}`
    );
  }, [calc]);

  return (
    <div
      data-prerender-ready=""
      className="min-h-screen w-full bg-ink-50 text-ink-900"
    >
      <Header />

      <main className="mx-auto max-w-7xl px-6 py-20">
        <Link
          to="/calculateurs"
          className="group mb-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-600 transition-colors duration-150 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 ease-out group-hover:-translate-x-1" />
          Tous les calculateurs
        </Link>

        {!calc && (
          <div className="panel flex items-start gap-3 border-l-4 border-l-rose-500 p-6">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-bold text-ink-900">
                Calculateur introuvable
              </div>
              <p className="text-sm text-ink-600">
                Aucun calculateur ne correspond à cette adresse.
              </p>
            </div>
          </div>
        )}

        {calc && mascotte && accent && (
          <>
            {/* En-tête avec la mascotte attitrée */}
            <motion.header
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="panel mb-10 grid grid-cols-1 items-center gap-8 overflow-hidden p-0 md:grid-cols-[minmax(0,260px)_1fr]"
            >
              <div
                className={`flex items-center justify-center p-8 ${accent.stage}`}
              >
                <MascotteMor situation={mascotte} taille="md" mode="loop" />
              </div>
              <div className="p-8 md:py-10 md:pr-10">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${accent.chip}`}
                  >
                    {calc.famille}
                  </span>
                  <span className="text-xs font-medium text-ink-500">
                    {mascotte.name}
                  </span>
                </div>
                <h1 className="mb-3 mt-4 flex items-center gap-3 font-display text-4xl leading-[1.1] tracking-tight text-ink-900 md:text-5xl">
                  <calc.Icone
                    className={`h-8 w-8 shrink-0 ${accent.text}`}
                    aria-hidden={true}
                  />
                  {calc.titre}
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-ink-600">
                  {calc.chapo}
                </p>
              </div>
            </motion.header>

            <calc.Composant />

            {/* Autres calculateurs */}
            <nav
              aria-label="Autres calculateurs"
              className="mt-20 border-t border-ink-200 pt-8"
            >
              <div className="label-micro">Autres calculateurs</div>
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CALCULATEURS.filter((c) => c.slug !== calc.slug).map(
                  (c, i) => {
                    const m = getMascotte(c.slug);
                    const a = accentStyles[m.accent];
                    return (
                      <motion.li
                        key={c.slug}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                        transition={{
                          duration: 0.25,
                          delay: Math.min(i, 8) * 0.03,
                          ease: EASE,
                        }}
                      >
                        <motion.div initial="idle" whileHover="active">
                          <Link
                            to={`/calculateurs/${c.slug}`}
                            className="group panel panel-hover flex items-center gap-3 p-3 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-500"
                          >
                            <MascotteMor situation={m} taille="xs" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink-900">
                                {c.titre}
                              </span>
                              <span className={`block text-xs ${a.text}`}>
                                {c.famille}
                              </span>
                            </span>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-ink-400 transition-transform duration-200 ease-out group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>
                        </motion.div>
                      </motion.li>
                    );
                  }
                )}
              </ul>
            </nav>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default CalculateurPage;