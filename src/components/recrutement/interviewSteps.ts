// Correspondance d'affichage entre le statut renvoyé 
// (SessionEntretien.statut) et l'étape visible dans l'interface.

export type InterviewStep = "convocation" | "evaluation" | "synthese" | "decision";

export const INTERVIEW_STEPS: Array<{
  value: InterviewStep;
  label: string;
  hint: string;
}> = [
{ value: "convocation", label: "Convoquer", hint: "Créneau et invitation" },
{ value: "evaluation", label: "Évaluer", hint: "Grille et notes" },
{ value: "synthese", label: "Synthèse IA", hint: "Aide à la décision" },
{ value: "decision", label: "Décider", hint: "Décision RH finale" }];


export type SessionStatusMeta = {
  label: string;
  className: string;
};

export function getSessionStatusMeta(statut: string): SessionStatusMeta {
  const statuses: Record<string, SessionStatusMeta> = {
    a_faire: { label: "À mener", className: "tag" },
    en_cours: {
      label: "En cours",
      className: "tag border-amber-200 bg-amber-50 text-amber-800"
    },
    termine: { label: "Synthèse en cours", className: "tag-accent" },
    analyse_en_cours: { label: "Analyse IA", className: "tag-accent" },
    analyse_prete: { label: "Synthèse prête", className: "tag-success" },
    clos: { label: "Décision enregistrée", className: "tag" }
  };
  return statuses[statut] ?? { label: statut || "Inconnu", className: "tag" };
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