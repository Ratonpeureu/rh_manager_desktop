import React, { useState } from "react";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  CircleX,
  FileText,
  Gauge,
  Globe,
  GraduationCap,
  Handshake,
  Lightbulb,
  ListChecks,
  Map,
  Settings2,
  Target,
} from "lucide-react";

import {
  type DimensionDetail,
  type PlanAction,
  type QuestionEntretien,
  type RisqueStruct,
  type ScoreData,
  type ScoreDataComplet,
  isRejet,
} from "@/lib/scoring_types";
import { Panel } from "@/components/ui/Panel";
import { tt } from '@/i18n/translate';

type Tone = {
  label: string;
  text: string;
  border: string;
  background: string;
  soft: string;
  bar: string;
};

const DIMENSION_META: Record<
  string,
  { label: string; Icon: typeof Settings2 }
> = {
  formation: { label: tt("Formation"), Icon: GraduationCap },
  experience: { label: tt("Expérience"), Icon: Briefcase },
  competences: { label: tt("Compétences"), Icon: Settings2 },
  soft_skills: { label: tt("Savoir-être"), Icon: Handshake },
  certifications: { label: tt("Certifications"), Icon: Award },
  specialisation: { label: tt("Spécialisation"), Icon: Target },
  langues: { label: tt("Langues"), Icon: Globe },
};

function toneForScore(score: number): Tone {
  if (score >= 78) {
    return {
      label: tt("Excellent"),
      text: "#065F46",
      border: "#86EFAC",
      background: "#F0FDF4",
      soft: "#DCFCE7",
      bar: "#15803D",
    };
  }

  if (score >= 62) {
    return {
      label: tt("Solide"),
      text: "#155E75",
      border: "#67E8F9",
      background: "#ECFEFF",
      soft: "#CFFAFE",
      bar: "#0891B2",
    };
  }

  if (score >= 45) {
    return {
      label: tt("À étudier"),
      text: "#92400E",
      border: "#FCD34D",
      background: "#FFFBEB",
      soft: "#FEF3C7",
      bar: "#D97706",
    };
  }

  if (score >= 28) {
    return {
      label: tt("Fragile"),
      text: "#9F1239",
      border: "#FDA4AF",
      background: "#FFF1F2",
      soft: "#FFE4E6",
      bar: "#E11D48",
    };
  }

  return {
    label: tt("Non retenu"),
    text: "#991B1B",
    border: "#FCA5A5",
    background: "#FEF2F2",
    soft: "#FEE2E2",
    bar: "#DC2626",
  };
}

function scoreClass(score: number): string {
  if (score >= 78) return "text-emerald-700";
  if (score >= 62) return "text-cyan-700";
  if (score >= 45) return "text-amber-800";
  return "text-rose-700";
}

function ScoreBar({ value, compact = false }: { value: number; compact?: boolean }) {
  const tone = toneForScore(value);
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div
      className={`overflow-hidden rounded-full bg-ink-100 ${
        compact ? "h-1.5" : "h-2.5"
      }`}
      aria-label={tt("Score de {{round}} sur 100", { round: Math.round(safeValue) })}
    >
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${safeValue}%`,
          backgroundColor: tone.bar,
        }}
      />
    </div>
  );
}

function Chip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "ok" | "warn" | "ko" | "accent";
}) {
  const styles = {
    neutral: "tag",
    ok: "tag-success",
    warn: "tag border-amber-200 bg-amber-50 text-amber-800",
    ko: "tag-danger",
    accent: "tag-accent",
  };

  return <span className={styles[tone]}>{children}</span>;
}

function Accordion({
  title,
  hint,
  Icon,
  summary,
  children,
  defaultOpen = false,
}: {
  title: string;
  hint?: string;
  Icon: typeof Gauge;
  summary?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `score-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <section className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-accent-50/60 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-accent-200 bg-accent-50 text-accent-700 shadow-flat">
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-ink-900">
            {title}
          </span>
          {hint && (
            <span className="mt-0.5 block truncate text-xs text-ink-500">
              {hint}
            </span>
          )}
        </span>

        {summary && (
          <span className="hidden max-w-[38%] truncate text-end text-xs font-semibold text-ink-600 sm:block">
            {summary}
          </span>
        )}

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div id={id} className="border-t border-ink-200 bg-ink-50/45 p-4">
          {children}
        </div>
      )}
    </section>
  );
}

function RejetView({ data }: { data: Record<string, unknown> }) {
  const rapport = data.rapport_candidat as { message?: string } | undefined;
  const contexte = data.contexte_offre as
    | { titre_poste?: string; secteur?: string }
    | undefined;

  const raison = String(
    data.raison_rejet ?? rapport?.message ?? "Filtres durs non respectés",
  );

  return (
    <section className="panel overflow-hidden border-rose-200">
      <div className="border-b border-rose-200 bg-rose-50 px-5 py-5">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-700 shadow-flat">
            <CircleX className="h-6 w-6" />
          </span>

          <div className="min-w-0">
            <div className="label-micro text-rose-800">{tt("Rejet — filtres durs")}</div>
            <h2 className="mt-2 text-2xl">{tt("Candidat écarté")}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-700">
              {raison}
            </p>

            {(contexte?.titre_poste || contexte?.secteur) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {contexte.titre_poste && (
                  <Chip>{tt("Poste : {{titre_poste}}", { titre_poste: contexte.titre_poste })}</Chip>
                )}
                {contexte.secteur && (
                  <Chip>{tt("Secteur : {{secteur}}", { secteur: contexte.secteur })}</Chip>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ScoreCv({ data }: { data: ScoreData }) {
  if (!data) {
    return (
      <Panel>
        <p className="py-8 text-center text-sm text-ink-500">{tt("Aucune donnée de scoring disponible.")}</p>
      </Panel>
    );
  }

  if (isRejet(data)) {
    return <RejetView data={data as unknown as Record<string, unknown>} />;
  }

  const report = data as ScoreDataComplet;
  const score = report.score_global ?? report.score_detail?.globale ?? 0;
  const tone = toneForScore(score);
  const meta = report.meta;
  const detail =
    report.score_detail?.par_dimension || report.candidat?.detail || {};
  const dimensions = Object.entries(detail).sort(
    ([, first], [, second]) => (second?.score ?? 0) - (first?.score ?? 0),
  );

  const risques = Array.isArray(report.analyse_risques)
    ? report.analyse_risques
    : [];

  const plan = Array.isArray(report.plan_action)
    ? report.plan_action
    : report.candidat?.plan_amelioration || [];

  const questions = Array.isArray(report.entretien)
    ? report.entretien
    : report.employeur?.questions_entretien || [];

  const employeur = report.employeur;
  const benchmark = report.benchmark;

  const candidateName = report.candidat_name || meta?.candidat_fichier;
  const averageScore = dimensions.length
    ? Math.round(
        dimensions.reduce((total, [, item]) => total + (item?.score ?? 0), 0) /
          dimensions.length,
      )
    : 0;

  return (
    <div className="space-y-4">
      <section
        className="panel overflow-hidden"
        style={{ borderColor: tone.border }}
      >
        <div
          className="relative overflow-hidden px-5 py-5"
          style={{ backgroundColor: tone.background }}
        >
          <div
            className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full opacity-70"
            style={{
              background: `radial-gradient(circle, ${tone.soft} 0%, transparent 70%)`,
            }}
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <span
                className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-xl border bg-white font-mono text-3xl font-bold shadow-raise"
                style={{
                  borderColor: tone.border,
                  color: tone.text,
                }}
              >
                {Math.round(score)}
              </span>

              <div className="min-w-0">
                <div className="label-micro" style={{ color: tone.text }}>{tt("Évaluation du profil")}</div>
                <h2 className="mt-1 truncate text-3xl">
                  {meta?.verdict_label || tone.label}
                </h2>

                {candidateName && (
                  <p className="mt-1 truncate text-sm font-medium text-ink-600">
                    {candidateName}
                  </p>
                )}

                <div className="mt-3 max-w-md">
                  <ScoreBar value={score} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:max-w-[230px] sm:justify-end">
              <Chip tone={score >= 45 ? "accent" : "ko"}>
                {tone.label} · {Math.round(score)}/100
              </Chip>
              {employeur?.decision && (
                <Chip>{tt("Décision IA : {{decision}}", { decision: employeur.decision })}</Chip>
              )}
            </div>
          </div>

          {report.resume_score && (
            <p className="relative mt-5 max-w-3xl border-t border-ink-900/10 pt-4 text-sm leading-relaxed text-ink-700">
              {report.resume_score}
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <ScoreStat
          label={tt("Score global")}
          value={`${Math.round(score)}`}
          hint="/100"
          className={scoreClass(score)}
        />
        <ScoreStat
          label={tt("Critères évalués")}
          value={`${dimensions.length}`}
          hint="dimensions"
          className="text-ink-900"
        />
        <ScoreStat
          label={tt("Signaux à suivre")}
          value={`${risques.length}`}
          hint={tt("risques détectés")}
          className={risques.length ? "text-rose-700" : "text-emerald-700"}
        />
      </div>

      {dimensions.length > 0 && (
        <Accordion
          Icon={Gauge}
          title={tt("Adéquation au poste")}
          hint={tt("{{count}} critère(s) évalué(s)", { count: dimensions.length })}
          summary={tt("Moyenne {{averageScore}}/100", { averageScore })}
          defaultOpen
        >
          <div className="grid gap-3 lg:grid-cols-2">
            {dimensions.map(([dimension, item]) => (
              <DimensionRow
                key={dimension}
                dimension={dimension}
                item={item}
              />
            ))}
          </div>
        </Accordion>
      )}

      {employeur &&
        (employeur.synthese ||
          employeur.points_forts?.length ||
          employeur.risques?.length) && (
          <Accordion
            Icon={CheckCircle2}
            title={tt("Lecture RH du profil")}
            hint={employeur.decision || tt("Synthèse candidat")}
          >
            {employeur.synthese && (
              <p className="mb-5 text-sm leading-relaxed text-ink-700">
                {employeur.synthese}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <InsightList
                title={tt("Atouts à retenir")}
                values={employeur.points_forts ?? []}
                tone="ok"
              />
              <InsightList
                title={tt("Points de vigilance")}
                values={employeur.risques ?? []}
                tone="warn"
              />
            </div>
          </Accordion>
        )}

      {questions.length > 0 && (
        <Accordion
          Icon={ListChecks}
          title={tt("Préparer l’entretien")}
          hint={tt("Questions suggérées pour approfondir le dossier")}
          summary={tt("{{count}} question(s)", { count: questions.length })}
        >
          <div className="space-y-3">
            {questions.map((question, index) => (
              <QuestionRow key={index} question={question} index={index} />
            ))}
          </div>
        </Accordion>
      )}

      {risques.length > 0 && (
        <Accordion
          Icon={AlertTriangle}
          title={tt("Risques à examiner")}
          hint={tt("Probabilité et impact calculés par le moteur")}
          summary={`${risques.length} signal${
            risques.length > 1 ? "aux" : ""
          }`}
        >
          <div className="space-y-2">
            {risques.map((risk, index) => (
              <RiskRow key={`${risk.dimension}-${index}`} risk={risk} />
            ))}
          </div>
        </Accordion>
      )}

      {benchmark && (
        <Accordion
          Icon={BarChart3}
          title={tt("Positionnement sectoriel")}
          hint={tt("Niveau {{niveau}}", { niveau: benchmark.niveau })}
          summary={benchmark.position?.replaceAll("_", " ")}
        >
          <BenchmarkView benchmark={benchmark} score={score} />
        </Accordion>
      )}

      {plan.length > 0 && (
        <Accordion
          Icon={Map}
          title={tt("Plan d’amélioration")}
          hint={tt("Actions suggérées par ordre de priorité")}
          summary={tt("{{count}} action(s)", { count: plan.length })}
        >
          <div className="space-y-3">
            {plan.map((item, index) => (
              <PlanRow
                key={`${item.action}-${index}`}
                item={item}
                score={score}
              />
            ))}
          </div>
        </Accordion>
      )}

      {meta?.timestamp && (
        <p className="pt-1 text-center font-mono text-[10px] text-ink-400">{tt("Analyse générée le {{timestamp}} · {{version}}", { timestamp: meta.timestamp, version: meta.version })}</p>
      )}
    </div>
  );
}

function ScoreStat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  hint: string;
  className: string;
}) {
  return (
    <section className="panel px-4 py-4">
      <div className="label-micro">{label}</div>
      <div className="mt-2 flex items-end gap-2">
        <span className={`font-mono text-3xl font-bold ${className}`}>
          {value}
        </span>
        <span className="pb-1 text-xs text-ink-500">{hint}</span>
      </div>
    </section>
  );
}

function DimensionRow({
  dimension,
  item,
}: {
  dimension: string;
  item: DimensionDetail;
}) {
  const meta = DIMENSION_META[dimension] ?? {
    label: dimension.replaceAll("_", " "),
    Icon: Settings2,
  };

  const { Icon } = meta;
  const score = item?.score ?? 0;
  const tone = toneForScore(score);
  const missing = item.manquantes ?? [];
  const matched = item.couvertes ?? item.matched ?? [];

  return (
    <section className="rounded-md border border-ink-200 bg-white p-4 shadow-flat">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: tone.soft, color: tone.text }}
        >
          <Icon className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink-900">
            {meta.label}
          </p>
          {item.criticite && (
            <p className="mt-0.5 text-[11px] capitalize text-ink-500">{tt("Criticité : {{String}}", { String: String(item.criticite) })}</p>
          )}
        </div>

        <span className={`font-mono text-xl font-bold ${scoreClass(score)}`}>
          {Math.round(score)}
        </span>
      </div>

      <div className="mt-3">
        <ScoreBar value={score} compact />
      </div>

      {item.note && (
        <p className="mt-3 text-xs leading-relaxed text-ink-600">{item.note}</p>
      )}

      {(matched.length > 0 || missing.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {matched.slice(0, 6).map((value) => (
            <Chip key={value} tone="ok">
              {value}
            </Chip>
          ))}
          {missing.slice(0, 6).map((value) => (
            <Chip key={value} tone="ko">
              {value}
            </Chip>
          ))}
        </div>
      )}
    </section>
  );
}

function RiskRow({ risk }: { risk: RisqueStruct }) {
  const high = (risk.niveau ?? 0) >= 2;

  return (
    <article className="flex flex-wrap items-center gap-3 rounded-md border border-ink-200 bg-white px-4 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-rose-50 text-rose-700">
        <AlertTriangle className="h-4 w-4" />
      </span>

      <div className="min-w-[150px] flex-1">
        <p className="text-sm font-semibold capitalize text-ink-900">
          {risk.dimension?.replaceAll("_", " ")}
        </p>
        <p className="mt-0.5 text-xs text-ink-500">{tt("Probabilité")}{" "}{Math.round((risk.probabilite ?? 0) * 100)}{tt("% · Impact {{impact}}", { impact: risk.impact })}</p>
      </div>

      <span className="font-mono text-sm font-semibold text-ink-700">
        {risk.score}/100
      </span>

      <Chip tone={high ? "ko" : "warn"}>{tt("Niveau")}{" "}{Number(risk.niveau ?? 0).toFixed(2)}
      </Chip>
    </article>
  );
}

function PlanRow({ item, score }: { item: PlanAction; score: number }) {
  const priority = item.priorite || "faible";
  const priorityTone =
    priority === "haute" ? "ko" : priority === "moyenne" ? "warn" : "ok";

  return (
    <article className="rounded-md border border-ink-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-accent-200 bg-accent-50 text-accent-700">
          <Lightbulb className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-relaxed text-ink-900">
            {item.action}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip tone={priorityTone}>{tt("Priorité : {{priority}}", { priority })}</Chip>
            {item.effort != null && <Chip>{tt("Effort : {{effort}}", { effort: item.effort })}</Chip>}
            {item.gain_estime && <Chip tone="ok">{tt("Gain : {{gain_estime}}", { gain_estime: item.gain_estime })}</Chip>}
            {item.roi != null && <Chip>{tt("ROI : {{roi}}x", { roi: item.roi })}</Chip>}
            {item.score_futur_min != null &&
              item.score_futur_max != null && (
                <Chip>
                  {item.score_actuel ?? score} → {item.score_futur_min}–
                  {item.score_futur_max}
                </Chip>
              )}
          </div>
        </div>
      </div>
    </article>
  );
}

function InsightList({
  title,
  values,
  tone,
}: {
  title: string;
  values: string[];
  tone: "ok" | "warn";
}) {
  if (!values.length) return null;

  const Icon = tone === "ok" ? CheckCircle2 : AlertTriangle;

  return (
    <section
      className={`rounded-md border p-4 ${
        tone === "ok"
          ? "border-emerald-200 bg-emerald-50"
          : "border-amber-200 bg-amber-50"
      }`}
    >
      <p
        className={`text-sm font-semibold ${
          tone === "ok" ? "text-emerald-900" : "text-amber-900"
        }`}
      >
        {title}
      </p>

      <ul className="mt-3 space-y-2">
        {values.map((value, index) => (
          <li
            key={`${value}-${index}`}
            className="flex gap-2 text-xs leading-relaxed text-ink-700"
          >
            <Icon
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                tone === "ok" ? "text-emerald-700" : "text-amber-700"
              }`}
            />
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}

function QuestionRow({
  question,
  index,
}: {
  question: QuestionEntretien;
  index: number;
}) {
  return (
    <article className="rounded-md border border-ink-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-6 min-w-6 items-center justify-center rounded bg-ink-100 px-1 font-mono text-[10px] font-bold text-ink-700">{tt("Q{{v}}", { v: index + 1 })}</span>

        {question.gap && (
          <Chip tone={question.criticite === "critique" ? "ko" : "warn"}>
            {question.gap}
          </Chip>
        )}

        {question.poids_decision != null && (
          <span className="text-[11px] text-ink-500">{tt("Poids {{round}}%", { round: Math.round(question.poids_decision * 100) })}</span>
        )}
      </div>

      {question.question && (
        <p className="mt-3 text-sm font-semibold leading-relaxed text-ink-900">
          {question.question}
        </p>
      )}

      {question.conseil && (
        <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-600">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-700" />
          {question.conseil}
        </p>
      )}

      {question.criteres_evaluation && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {question.criteres_evaluation.map((criterion) => (
            <Chip key={criterion}>{criterion}</Chip>
          ))}
        </div>
      )}
    </article>
  );
}

function BenchmarkView({
  benchmark,
  score,
}: {
  benchmark: ScoreDataComplet["benchmark"];
  score: number;
}) {
  const distribution = benchmark.distribution;
  const values = [
    ["P25", distribution.p25],
    ["Médiane", distribution.median],
    ["P75", distribution.p75],
    ["Top 10%", distribution.top10],
  ] as const;

  const tone = toneForScore(score);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold capitalize text-ink-700">{tt("Position : {{replaceAll}}", { replaceAll: benchmark.position.replaceAll("_", " ") })}</p>
        <Chip tone="accent">{tt("Votre score : {{round}}", { round: Math.round(score) })}</Chip>
      </div>

      <div className="mt-6">
        <div className="relative h-3 rounded-full bg-ink-100">
          {values.map(([, value]) => (
            <span
              key={String(value)}
              className="absolute top-[-3px] h-5 border-s border-ink-300"
              style={{ left: `${Math.min(99, value)}%` }}
            />
          ))}

          <span
            className="absolute top-[-6px] h-8 w-1 rounded-full"
            style={{
              left: `${Math.min(99, score)}%`,
              backgroundColor: tone.bar,
            }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {values.map(([label, value]) => (
            <div
              key={label}
              className="rounded-md border border-ink-200 bg-white px-3 py-2 text-center"
            >
              <p className="text-[10px] uppercase tracking-wide text-ink-500">
                {label}
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-ink-900">
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ScoreCv;