import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, CalendarDaysIcon, CheckCircle2Icon, HomeIcon, LayoutGridIcon, SchoolIcon } from "lucide-react";
import { useSchool } from "../contexts/SchoolContext";
import { WithAnnee } from "../components/layout/WithAnnee";
import { DirectionOverview } from "../components/dashboard/DirectionOverview";
import { AttentionPanel } from "../components/dashboard/AttentionPanel";
import { RemplissageList } from "../components/dashboard/RemplissageList";
import { modules } from "../data/modules";
import { str } from "../utils/format";
import { SeedDemoButton } from "../components/dashboard/SeedDemoButton";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
const EASE = [0.23, 1, 0.32, 1] as const;

export function Dashboard() {
  const { annee, entreprise } = useSchool();
  const reduce = useReducedMotion();

  const aujourdhui = useMemo(
    () => new Date().toLocaleDateString(appLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    []
  );

  const raccourcis = modules.filter((m) => m.pinned && m.path !== "/app/ecole");

  const reveal = (i: number) =>
  reduce ?
  {} :
  {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.28, ease: EASE, delay: i * 0.06 }
  };

  return (
    <div className="space-y-6">
      {/* ── En-tête d'accueil ─────────────────────────────────────────── */}
      <motion.header {...reveal(0)} className="ecole_m-card overflow-hidden">
        <div
          className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-7"
          style={{ background: "color-mix(in srgb, var(--em-accent) 6%, transparent)" }}>
          <div className="flex min-w-0 items-center gap-4">
            <span className="ecole_m-tile h-14 w-14 shrink-0 rounded-xl shadow-sm" style={{ background: "var(--em-accent)" }}>
              <HomeIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="ecole_m-muted text-[13px] capitalize">{aujourdhui}</p>
              <h1 className="truncate text-[24px] font-semibold leading-tight tracking-tight md:text-[28px]">
                {entreprise?.nom ? tt("Bonjour, {{nom}}", { nom: entreprise.nom }) : tt("Bonjour")}
              </h1>
              <p className="ecole_m-muted mt-0.5 text-[14px]">
                {annee ? tt("Année scolaire {{str}}", { str: str(annee.libelle) }) : tt("Vue d'ensemble de l'établissement")}
              </p>
            </div>
          </div>

          {annee ?
          <div className="flex shrink-0 items-center gap-2 self-start rounded-full border border-[var(--em-border)] bg-[var(--em-surface,transparent)] px-3.5 py-1.5 md:self-auto">
              <CheckCircle2Icon className="h-4 w-4 text-[var(--em-accent)]" aria-hidden="true" />
              <span className="whitespace-nowrap text-[13px] font-medium">{tt("{{str}} en cours", { str: str(annee.libelle) })}</span>
            </div> :
          null}
        </div>
      </motion.header>
      {/* ── Bouton Seed (visible uniquement sur l'entreprise de démo) ── */}
      <motion.div {...reveal(1)}>
        <SeedDemoButton />
      </motion.div>

      <WithAnnee>
        {(anneeId) =>
        <div className="space-y-6">
            {/* ── Indicateurs clés ─────────────────────────────────────── */}
            <motion.div {...reveal(1)}>
              <DirectionOverview anneeId={anneeId} />
            </motion.div>

            {/* ── Absentéisme + points d'attention ─────────────────────── */}
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <motion.div {...reveal(3)} className="min-w-0">
                <AttentionPanel anneeId={anneeId} />
              </motion.div>
            </div>

            {/* ── Remplissage des classes ──────────────────────────────── */}
            <motion.section {...reveal(4)} className="ecole_m-card p-5 md:p-6" aria-labelledby="remplissage-title">
              <div className="mb-5 flex items-center gap-3">
                <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--em-accent)]"
                style={{ background: "color-mix(in srgb, var(--em-accent) 12%, transparent)" }}>
                  <SchoolIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="remplissage-title" className="text-[15px] font-semibold leading-tight">{tt("Remplissage des classes")}</h2>
                  <p className="ecole_m-muted text-[13px]">{tt("Effectifs inscrits par rapport à la capacité de chaque classe")}</p>
                </div>
              </div>
              <RemplissageList anneeId={anneeId} />
            </motion.section>
          </div>
        }
      </WithAnnee>


      <p className="ecole_m-muted flex items-center justify-center gap-1.5 pb-2 text-[12px]">
        <CalendarDaysIcon className="h-3.5 w-3.5" aria-hidden="true" />{tt("Données fournies en temps réel par l'établissement")}</p>
    </div>);
}