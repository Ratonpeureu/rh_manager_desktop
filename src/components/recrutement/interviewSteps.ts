import { tt } from '@/i18n/translate';
// Correspondance d'affichage entre le statut renvoyé 
// (SessionEntretien.statut) et l'étape visible dans l'interface.

export type InterviewStep = "convocation" | "evaluation" | "synthese" | "decision";

export const INTERVIEW_STEPS: Array<{
  value: InterviewStep;
  label: string;
  hint: string;
}> = [
{ value: "convocation", label: tt("Convoquer"), hint: tt("Créneau et invitation") },
{ value: "evaluation", label: tt("Évaluer"), hint: tt("Grille et notes") },
{ value: "synthese", label: tt("Synthèse IA"), hint: tt("Aide à la décision") },
{ value: "decision", label: tt("Décider"), hint: tt("Décision RH finale") }];


export type SessionStatusMeta = {
  label: string;
  className: string;
};

export function getSessionStatusMeta(statut: string): SessionStatusMeta {
  const statuses: Record<string, SessionStatusMeta> = {
    a_faire: { label: tt("À mener"), className: "tag" },
    en_cours: {
      label: tt("En cours"),
      className: "tag border-amber-200 bg-amber-50 text-amber-800"
    },
    termine: { label: tt("Synthèse en cours"), className: "tag-accent" },
    analyse_en_cours: { label: tt("Analyse IA"), className: "tag-accent" },
    analyse_prete: { label: tt("Synthèse prête"), className: "tag-success" },
    clos: { label: tt("Décision enregistrée"), className: "tag" }
  };
  return statuses[statut] ?? { label: statut || tt("Inconnu"), className: "tag" };
}

export function getStepFromStatut(statut: string): InterviewStep {
  if (statut === "en_cours") return "evaluation";
  if (statut === "termine" || statut === "analyse_en_cours") return "synthese";
  if (statut === "analyse_prete" || statut === "clos") return "decision";
  return "convocation";
}

export function getStepIndex(step: InterviewStep): number {
  return INTERVIEW_STEPS.findIndex((item) => item.value === step);
}

export function isSynthesisPendingStatut(statut?: string | null): boolean {
  return statut === "termine" || statut === "analyse_en_cours";
}