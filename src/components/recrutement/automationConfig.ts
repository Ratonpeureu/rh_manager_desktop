import type { Campagne } from "@/lib/scoring_rank_api";

export type AutomationTab = "templates" | "regles" | "journal";

export type TemplateForm = {
  nom: string;
  trigger_type: string;
  sujet: string;
  corps_html: string;
  actif: boolean;
};

export type ConditionMode = "aucune" | "verdict" | "decision_rh" | "categorie_ia" | "backend";

export type RegleForm = {
  campagne_id: string;
  trigger: string;
  template_id: string;
  delai_minutes: string;
  actif: boolean;
  conditionMode: ConditionMode;
  conditionValues: string[];
  backendConditions: Record<string, any>;
};

export const TEMPLATE_TRIGGERS = [
{ value: "accuse_reception", label: "Accusé de réception", description: "Après la réception d’une candidature." },
{ value: "refus_auto", label: "Refus automatique", description: "Quand une candidature ne poursuit pas le parcours." },
{ value: "convocation_entretien", label: "Convocation à un entretien", description: "Pour inviter un candidat à un créneau d’entretien." },
{ value: "decision_positive", label: "Décision positive", description: "Après une décision RH favorable." },
{ value: "decision_negative", label: "Décision négative", description: "Après une décision RH défavorable." },
{ value: "relance_interne_stagnation", label: "Relance interne", description: "Quand une session d’entretien reste en attente." },
{ value: "message_suivi_ia", label: "Réponse à un message de suivi", description: "Après la classification d’un message candidat." },
{ value: "custom", label: "Autre automatisation", description: "Pour un déclencheur spécifique géré ." }] as
const;

export const RULE_TRIGGERS = [
{ value: "accuse_reception", label: "Candidature reçue" },
{ value: "refus_auto", label: "Refus automatique" },
{ value: "convocation_entretien", label: "Convocation à un entretien" },
{ value: "decision_positive", label: "Décision RH positive" },
{ value: "decision_negative", label: "Décision RH négative" },
{ value: "relance_interne_stagnation", label: "Relance interne pour entretien en attente" },
{ value: "message_suivi_ia", label: "Réponse après message de suivi" }] as
const;

export const VERDICT_OPTIONS = [
{ value: "faible", label: "Faible" },
{ value: "inadequat", label: "Inadéquat" }] as
const;

export const DECISION_OPTIONS = [
{ value: "recrute", label: "Recruter" },
{ value: "a_revoir", label: "À revoir" },
{ value: "en_attente", label: "En attente" },
{ value: "refuse", label: "Refuser" }] as
const;

export const CATEGORY_IA_OPTIONS = [
{ value: "desistement", label: "Désistement" },
{ value: "question_delai", label: "Question sur les délais" },
{ value: "confirmation_creneau", label: "Confirmation de créneau" },
{ value: "demande_information", label: "Demande d’information" },
{ value: "reclamation", label: "Réclamation" },
{ value: "autre", label: "Autre message" }] as
const;

export const emptyTemplateForm: TemplateForm = {
  nom: "",
  trigger_type: "accuse_reception",
  sujet: "",
  corps_html: "",
  actif: true
};

export function createEmptyRegleForm(campagneId: string): RegleForm {
  return {
    campagne_id: campagneId,
    trigger: "accuse_reception",
    template_id: "",
    delai_minutes: "0",
    actif: true,
    conditionMode: "aucune",
    conditionValues: [],
    backendConditions: {}
  };
}

export function getTemplateTriggerLabel(trigger: string): string {
  return (
    TEMPLATE_TRIGGERS.find((item) => item.value === trigger)?.label ??
    trigger ??
    "Déclencheur non renseigné");

}

export function getRuleTriggerLabel(trigger: string): string {
  return (
    RULE_TRIGGERS.find((item) => item.value === trigger)?.label ??
    trigger ??
    "Déclencheur non renseigné");

}

export function getCampaignLabel(campagne: Campagne): string {
  return `${campagne.titre_poste} · ${campagne.id}`;
}

export function getCampaignName(campagneId: string | null | undefined, campagnes: Campagne[]): string {
  if (!campagneId) return "Règle globale de l’entreprise";
  const campagne = campagnes.find((item) => item.id === campagneId);
  return campagne ? campagne.titre_poste : `Campagne · ${campagneId}`;
}

export function getLogStatusMeta(statut: string): {label: string;className: string;} {
  const styles: Record<string, {label: string;className: string;}> = {
    programme: { label: "Programmé", className: "tag border-amber-200 bg-amber-50 text-amber-800" },
    envoye: { label: "Envoyé", className: "tag-success" },
    annule: { label: "Annulé", className: "tag" },
    echec: { label: "Échec", className: "tag-danger" }
  };
  return styles[statut] ?? { label: statut, className: "tag" };
}

export function getConditionForm(
conditions: Record<string, any> | null | undefined)
: Pick<RegleForm, "conditionMode" | "conditionValues" | "backendConditions"> {
  const source = conditions ?? {};
  const keys = Object.keys(source);

  if (!keys.length) {
    return { conditionMode: "aucune", conditionValues: [], backendConditions: {} };
  }

  if (
  keys.length === 1 &&
  Array.isArray(source.verdict_in) &&
  source.verdict_in.every((value: unknown) => typeof value === "string"))
  {
    return { conditionMode: "verdict", conditionValues: source.verdict_in, backendConditions: source };
  }

  if (keys.length === 1 && typeof source.decision_rh === "string") {
    return { conditionMode: "decision_rh", conditionValues: [source.decision_rh], backendConditions: source };
  }

  if (
  keys.length === 1 &&
  Array.isArray(source.categories_ia_in) &&
  source.categories_ia_in.every((value: unknown) => typeof value === "string"))
  {
    return { conditionMode: "categorie_ia", conditionValues: source.categories_ia_in, backendConditions: source };
  }

  return { conditionMode: "backend", conditionValues: [], backendConditions: source };
}

export function buildConditions(form: RegleForm): Record<string, any> {
  if (form.conditionMode === "backend") return form.backendConditions;
  if (form.conditionMode === "verdict") {
    return form.conditionValues.length ? { verdict_in: form.conditionValues } : {};
  }
  if (form.conditionMode === "decision_rh") {
    return form.conditionValues[0] ? { decision_rh: form.conditionValues[0] } : {};
  }
  if (form.conditionMode === "categorie_ia") {
    return form.conditionValues.length ? { categories_ia_in: form.conditionValues } : {};
  }
  return {};
}