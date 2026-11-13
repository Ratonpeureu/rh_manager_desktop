import React from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookMarkedIcon,
  CalendarIcon,
  CalendarPlusIcon,
  ChevronRightIcon,
  ListChecksIcon,
  NetworkIcon,
  PlusIcon,
  RulerIcon,
  SettingsIcon,
  SparklesIcon,
  Trash2Icon } from
"lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  creerAnnee,
  creerBareme,
  creerMatiere,
  creerTypeEvaluation,
  listerAnnees,
  listerBaremes,
  listerMatieres,
  listerTypesEvaluation,
  supprimerMatiere } from
"../lib/api_ecole";
import { useSchool } from "../contexts/SchoolContext";
import { ResourceView } from "../components/layout/ResourceView";
import { FormAction } from "../components/form/FormAction";
import { ConfirmAction } from "../components/form/ConfirmAction";
import { AnneeDetail } from "../components/parametres/AnneeDetail";
import { InitialisationPanel } from "../components/parametres/InitialisationPanel";
import { ReferentielPanel } from "../components/parametres/ReferentielPanel";
import { anneeFields, baremeFields, matiereFields, typeEvaluationFields } from "../data/fields/parametres";
import { str } from "../utils/format";
import { tt } from '@/i18n/translate';

interface TabDef {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

const TABS: TabDef[] = [
{ id: "annees", label: tt("Années scolaires"), icon: CalendarIcon, description: tt("Années, périodes et passage en classe supérieure") },
{ id: "matieres", label: tt("Matières"), icon: BookMarkedIcon, description: tt("Disciplines enseignées dans l'établissement") },
{ id: "baremes", label: tt("Barèmes"), icon: RulerIcon, description: tt("Règles de notation et seuils de réussite") },
{ id: "types", label: tt("Types d'évaluation"), icon: ListChecksIcon, description: tt("Devoirs, compositions et leur poids") },
{ id: "referentiel", label: tt("Référentiel"), icon: NetworkIcon, description: tt("Cycles, niveaux et séries") },
{ id: "initialisation", label: tt("Initialisation"), icon: SparklesIcon, description: tt("Mise en place et maintenance des données") }];

const EASE = [0.23, 1, 0.32, 1] as const;

export function Parametres() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "annees";
  const school = useSchool();
  const reduce = useReducedMotion();

  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const CurrentIcon = current.icon;

  return (
    <div className="space-y-6">
      {/* ── En-tête ──────────────────────────────────────────────────── */}
      <header className="flex items-center gap-4">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{ background: "color-mix(in srgb, #5A6472 14%, transparent)", color: "#5A6472" }}>
          <SettingsIcon className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-tight tracking-tight">{tt("Paramètres")}</h1>
          <p className="ecole_m-muted text-[14px]">{tt("Organisation de l'année, matières et règles de notation")}</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* ── Navigation latérale (Paramètres Windows 11) ─────────────── */}
        <nav aria-label={tt("Rubriques des paramètres")} className="lg:sticky lg:top-4 lg:self-start">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = t.id === current.id;
              return (
                <li key={t.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setParams({ tab: t.id })}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-start text-[14px] outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[var(--em-accent)] ${
                    active ?
                    "font-semibold" :
                    "ecole_m-muted hover:bg-[color-mix(in_srgb,var(--em-accent)_6%,transparent)]"}`
                    }>
                    {active &&
                    <motion.span
                      layoutId="parametres-nav-active"
                      className="absolute inset-0 rounded-lg"
                      style={{ background: "color-mix(in srgb, var(--em-accent) 10%, transparent)" }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }} />
                    }
                    {active &&
                    <motion.span
                      layoutId="parametres-nav-bar"
                      className="absolute start-0 top-1/2 hidden h-4 w-[3px] -translate-y-1/2 rounded-full lg:block"
                      style={{ background: "var(--em-accent)" }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }} />
                    }
                    <Icon
                      className={`relative h-[18px] w-[18px] shrink-0 ${active ? "text-[var(--em-accent)]" : ""}`}
                      aria-hidden="true" />
                    <span className="relative flex-1">{t.label}</span>
                    {active && <ChevronRightIcon className="relative hidden h-4 w-4 text-[var(--em-accent)] lg:block" aria-hidden="true" />}
                  </button>
                </li>);
            })}
          </ul>
        </nav>

        {/* ── Contenu de la rubrique ──────────────────────────────────── */}
        <main className="min-w-0 space-y-5">
          <div className="flex items-center gap-3 border-b border-[var(--em-border)] pb-4">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--em-accent)]"
              style={{ background: "color-mix(in srgb, var(--em-accent) 12%, transparent)" }}>
              <CurrentIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold leading-tight">{current.label}</h2>
              <p className="ecole_m-muted text-[13px]">{current.description}</p>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE }}>

              {tab === "annees" &&
              <ResourceView
                load={listerAnnees}
                deps={[]}
                columns={[{ key: "libelle" }, { key: "date_debut", label: tt("Rentrée") }, { key: "date_fin", label: tt("Fin") }, { key: "statut" }, { key: "est_active", label: tt("Active") }]}
                emptyTitle="Aucune année scolaire"
                emptyText={tt("Créez votre première année scolaire pour commencer.")}
                emptyIcon={CalendarPlusIcon}
                actions={(reload) =>
                <FormAction
                  label={tt("Nouvelle année")}
                  icon={PlusIcon}
                  variant="primary"
                  fields={anneeFields}
                  onSubmit={creerAnnee}
                  successMessage="Année créée"
                  onDone={() => {
                    reload();
                    school.reload();
                  }} />
                }
                detailTitle={(r) => str(r.libelle)}
                detailSubtitle={(r) => r.est_active ? "Année active" : "Année scolaire"}
                renderDetail={(r, ctx) => <AnneeDetail annee={r} reload={ctx.reload} />} />
              }

              {tab === "matieres" &&
              <ResourceView
                load={listerMatieres}
                deps={[]}
                columns={[
                {
                  key: "libelle",
                  render: (r) =>
                  <span className="flex items-center gap-2.5">
                        <span
                      className="h-3 w-3 shrink-0 rounded-full ring-2 ring-[var(--em-border)]"
                      style={{ background: str(r.couleur_affichage) || "#c5ccd6" }} />
                        <span className="font-medium">{str(r.libelle)}</span>
                      </span>
                },
                { key: "code" },
                { key: "categorie" }]
                }
                emptyTitle="Aucune matière"
                actions={(reload) =>
                <FormAction label={tt("Nouvelle matière")} icon={PlusIcon} variant="primary" fields={matiereFields} onSubmit={creerMatiere} successMessage="Matière créée" onDone={reload} />
                }
                detailTitle={(r) => str(r.libelle)}
                rowActions={(r, reload) =>
                <ConfirmAction
                  label={tt("Supprimer")}
                  icon={Trash2Icon}
                  iconOnly
                  size="sm"
                  variant="subtle"
                  danger
                  message={`Supprimer la matière ${str(r.libelle)} ?`}
                  confirmLabel="Supprimer"
                  run={() => supprimerMatiere(str(r.id))}
                  successMessage="Matière supprimée"
                  onDone={reload} />
                } />
              }

              {tab === "baremes" &&
              <ResourceView
                load={listerBaremes}
                deps={[]}
                columns={[{ key: "libelle" }, { key: "type_bareme", label: tt("Type") }, { key: "note_max" }, { key: "seuil_reussite" }]}
                emptyTitle="Aucun barème"
                actions={(reload) =>
                <FormAction label={tt("Nouveau barème")} icon={PlusIcon} variant="primary" fields={baremeFields} modalSize="lg" onSubmit={creerBareme} successMessage="Barème créé" onDone={reload} />
                }
                detailTitle={(r) => str(r.libelle)} />
              }

              {tab === "types" &&
              <ResourceView
                load={listerTypesEvaluation}
                deps={[]}
                columns={[{ key: "libelle" }, { key: "poids_dans_moyenne" }]}
                emptyTitle="Aucun type d'évaluation"
                actions={(reload) =>
                <FormAction
                  label={tt("Nouveau type")}
                  icon={PlusIcon}
                  variant="primary"
                  fields={typeEvaluationFields}
                  onSubmit={creerTypeEvaluation}
                  successMessage="Type créé"
                  onDone={reload} />
                }
                noDetail />
              }

              {tab === "referentiel" && <ReferentielPanel />}
              {tab === "initialisation" && <InitialisationPanel />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>);
}