import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import {
  CALCULATEURS,
  FAMILLES,
  type CalculateurDef,
} from "@/components/calculateurs/registry";
import { MascotteMor } from "@/components/calculateurs/MascotteMor";
import { getMascotte } from "@/components/mascotte_rh/utils/getMascotte";

const EASE = [0.23, 1, 0.32, 1] as const;

function CarteCalculateur({
  calc,
  index,
  principal = false,
}: {
  calc: CalculateurDef;
  index: number;
  principal?: boolean;
}) {
  const { Icone } = calc;
  const mascotte = getMascotte(calc.slug);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{
        duration: 0.3,
        delay: Math.min(index, 8) * 0.04,
        ease: EASE,
      }}
      className={`panel panel-hover flex h-full flex-col p-0 ${
        principal ? "border-accent-500" : ""
      }`}
    >
      <Link
        to={`/calculateurs/${calc.slug}`}
        className="flex h-full flex-col focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-500"
      >
        {/* Ce conteneur pilote la variante "active" de la mascotte au survol. */}
        <motion.div
          initial="idle"
          animate="idle"
          whileHover="active"
          whileFocus="active"
          className={`flex h-full flex-col p-6 ${
            principal ? "md:flex-row md:items-start md:gap-8" : ""
          }`}
        >
          {principal && mascotte && (
            <MascotteMor
              situation={mascotte}
              taille="lg"
              mode="hover"
              className="mb-6 md:mb-0"
            />
          )}

          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-4">
              {principal || !mascotte ? (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-ink-50">
                  <Icone className="h-5 w-5 text-accent-600" aria-hidden={true} />
                </span>
              ) : (
                <MascotteMor situation={mascotte} taille="sm" mode="hover" />
              )}
              <span className="tag shrink-0">{calc.famille}</span>
            </div>

            <h3
              className={`mt-5 font-display leading-tight text-ink-900 ${
                principal ? "text-2xl md:text-3xl" : "text-xl"
              }`}
            >
              {calc.titre}
            </h3>

            <p
              className={`mt-2 leading-relaxed text-ink-600 ${
                principal ? "text-base" : "text-sm"
              }`}
            >
              {calc.chapo}
            </p>

            <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-semibold text-ink-800">
              Ouvrir le calculateur
              <ArrowRight
                className="h-3.5 w-3.5 text-accent-600"
                aria-hidden="true"
              />
            </span>
          </div>
        </motion.div>
      </Link>
    </motion.article>
  );
}

export function CalculateursPage() {
  useEffect(() => {
    document.title = "Calculateurs de paie — RH Manager";

    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute(
        "content",
        "Calculateurs de paie sénégalais : brut/net, IR/TRIMF, IPRES, CSS, congés et indemnités.",
      );
    }

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", "https://rhmanager.site/calculateurs");
  }, []);

  const principal = CALCULATEURS[0];
  const autres = CALCULATEURS.slice(1);

  return (
    <div
      data-prerender-ready=""
      className="min-h-screen w-full bg-ink-50 text-ink-900"
    >
      <Header />

      <main className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 max-w-3xl">
          <div className="label-micro">Outils RH</div>
          <h1 className="mb-4 font-display text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-6xl">
            Calculateurs de paie et d'indemnités
          </h1>
          <p className="text-base leading-relaxed text-ink-600 md:text-lg">
            Barèmes, plafonds et taux sont lus directement côté serveur : chaque
            résultat est accompagné du détail du calcul et de ses références.
          </p>
        </div>

        {principal && (
          <div className="mb-6">
            <CarteCalculateur calc={principal} index={0} principal />
          </div>
        )}

        {FAMILLES.map((famille) => {
          const liste = autres.filter((c) => c.famille === famille);
          if (liste.length === 0) return null;

          return (
            <section key={famille} className="mt-12">
              <h2 className="mb-5 font-display text-2xl text-ink-900">
                {famille}
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {liste.map((calc, i) => (
                  <CarteCalculateur key={calc.slug} calc={calc} index={i} />
                ))}
              </div>
            </section>
          );
        })}
      </main>

      <Footer />
    </div>
  );
}

export default CalculateursPage;