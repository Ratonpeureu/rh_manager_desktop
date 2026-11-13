import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  Check,
  Clock3,
  FileText,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  listCampagnes,
  type Campagne,
} from "@/lib/scoring_rank_api";
import {
  annulerAutomationLog,
  creerAutomationRegle,
  creerAutomationTemplate,
  editerAutomationRegle,
  editerAutomationTemplate,
  listerAutomationLogs,
  listerAutomationRegles,
  listerAutomationTemplates,
  supprimerAutomationRegle,
  supprimerAutomationTemplate,
  type AutomationLog,
  type AutomationRegle,
  type AutomationRegleBody,
  type AutomationTemplate,
  type AutomationTemplateBody,
} from "@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type AutomationTab = "templates" | "regles" | "journal";

type AutomationPanelProps = {
  campagneId: string;
};

type TemplateForm = {
  nom: string;
  trigger_type: string;
  sujet: string;
  corps_html: string;
  actif: boolean;
};

type ConditionMode =
  | "aucune"
  | "verdict"
  | "decision_rh"
  | "categorie_ia"
  | "backend";

type RegleForm = {
  campagne_id: string;
  trigger: string;
  template_id: string;
  delai_minutes: string;
  actif: boolean;
  conditionMode: ConditionMode;
  conditionValues: string[];
  backendConditions: Record<string, any>;
};

const TEMPLATE_TRIGGERS = [
  {
    value: "accuse_reception",
    label: tt("Accusé de réception"),
    description: tt("Après la réception d’une candidature."),
  },
  {
    value: "refus_auto",
    label: tt("Refus automatique"),
    description: tt("Quand une candidature ne poursuit pas le parcours."),
  },
  {
    value: "convocation_entretien",
    label: tt("Convocation à un entretien"),
    description: tt("Pour inviter un candidat à un créneau d’entretien."),
  },
  {
    value: "decision_positive",
    label: tt("Décision positive"),
    description: tt("Après une décision RH favorable."),
  },
  {
    value: "decision_negative",
    label: tt("Décision négative"),
    description: tt("Après une décision RH défavorable."),
  },
  {
    value: "relance_interne_stagnation",
    label: tt("Relance interne"),
    description: tt("Quand une session d’entretien reste en attente."),
  },
  {
    value: "message_suivi_ia",
    label: tt("Réponse à un message de suivi"),
    description: tt("Après la classification d’un message candidat."),
  },
  {
    value: "custom",
    label: tt("Autre automatisation"),
    description: tt("Pour un déclencheur spécifique géré ."),
  },
] as const;

const RULE_TRIGGERS = [
  {
    value: "accuse_reception",
    label: tt("Candidature reçue"),
  },
  {
    value: "refus_auto",
    label: tt("Refus automatique"),
  },
  {
    value: "convocation_entretien",
    label: tt("Convocation à un entretien"),
  },
  {
    value: "decision_positive",
    label: tt("Décision RH positive"),
  },
  {
    value: "decision_negative",
    label: tt("Décision RH négative"),
  },
  {
    value: "relance_interne_stagnation",
    label: tt("Relance interne pour entretien en attente"),
  },
  {
    value: "message_suivi_ia",
    label: tt("Réponse après message de suivi"),
  },
] as const;

const VERDICT_OPTIONS = [
  { value: "faible", label: tt("Faible") },
  { value: "inadequat", label: tt("Inadéquat") },
] as const;

const DECISION_OPTIONS = [
  { value: "recrute", label: tt("Recruter") },
  { value: "a_revoir", label: tt("À revoir") },
  { value: "en_attente", label: tt("En attente") },
  { value: "refuse", label: tt("Refuser") },
] as const;

const CATEGORY_IA_OPTIONS = [
  { value: "desistement", label: tt("Désistement") },
  { value: "question_delai", label: tt("Question sur les délais") },
  { value: "confirmation_creneau", label: tt("Confirmation de créneau") },
  { value: "demande_information", label: tt("Demande d’information") },
  { value: "reclamation", label: tt("Réclamation") },
  { value: "autre", label: tt("Autre message") },
] as const;

const emptyTemplateForm: TemplateForm = {
  nom: "",
  trigger_type: "accuse_reception",
  sujet: "",
  corps_html: "",
  actif: true,
};

function createEmptyRegleForm(campagneId: string): RegleForm {
  return {
    campagne_id: campagneId,
    trigger: "accuse_reception",
    template_id: "",
    delai_minutes: "0",
    actif: true,
    conditionMode: "aucune",
    conditionValues: [],
    backendConditions: {},
  };
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(appLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTemplateTriggerLabel(trigger: string): string {
  return (
    TEMPLATE_TRIGGERS.find((item) => item.value === trigger)?.label ??
    trigger ??
    "Déclencheur non renseigné"
  );
}

function getRuleTriggerLabel(trigger: string): string {
  return (
    RULE_TRIGGERS.find((item) => item.value === trigger)?.label ??
    trigger ??
    "Déclencheur non renseigné"
  );
}

function getCampaignLabel(campagne: Campagne): string {
  return `${campagne.titre_poste} · ${campagne.id}`;
}

function getCampaignName(
  campagneId: string | null | undefined,
  campagnes: Campagne[],
): string {
  if (!campagneId) return "Règle globale de l’entreprise";

  const campagne = campagnes.find((item) => item.id === campagneId);

  return campagne
    ? getCampaignLabel(campagne)
    : `Campagne · ${campagneId}`;
}

function getLogStatusClass(statut: string): string {
  const styles: Record<string, string> = {
    programme: "tag border-amber-200 bg-amber-50 text-amber-800",
    envoye: "tag-success",
    annule: "tag",
    echec: "tag-danger",
  };

  return styles[statut] ?? "tag";
}

function getConditionForm(
  conditions: Record<string, any> | null | undefined,
): Pick<RegleForm, "conditionMode" | "conditionValues" | "backendConditions"> {
  const source = conditions ?? {};
  const keys = Object.keys(source);

  if (!keys.length) {
    return {
      conditionMode: "aucune",
      conditionValues: [],
      backendConditions: {},
    };
  }

  if (
    keys.length === 1 &&
    Array.isArray(source.verdict_in) &&
    source.verdict_in.every((value: unknown) => typeof value === "string")
  ) {
    return {
      conditionMode: "verdict",
      conditionValues: source.verdict_in,
      backendConditions: source,
    };
  }

  if (
    keys.length === 1 &&
    typeof source.decision_rh === "string"
  ) {
    return {
      conditionMode: "decision_rh",
      conditionValues: [source.decision_rh],
      backendConditions: source,
    };
  }

  if (
    keys.length === 1 &&
    Array.isArray(source.categories_ia_in) &&
    source.categories_ia_in.every(
      (value: unknown) => typeof value === "string",
    )
  ) {
    return {
      conditionMode: "categorie_ia",
      conditionValues: source.categories_ia_in,
      backendConditions: source,
    };
  }

  return {
    conditionMode: "backend",
    conditionValues: [],
    backendConditions: source,
  };
}

function buildConditions(form: RegleForm): Record<string, any> {
  if (form.conditionMode === "backend") {
    return form.backendConditions;
  }

  if (form.conditionMode === "verdict") {
    return form.conditionValues.length
      ? { verdict_in: form.conditionValues }
      : {};
  }

  if (form.conditionMode === "decision_rh") {
    return form.conditionValues[0]
      ? { decision_rh: form.conditionValues[0] }
      : {};
  }

  if (form.conditionMode === "categorie_ia") {
    return form.conditionValues.length
      ? { categories_ia_in: form.conditionValues }
      : {};
  }

  return {};
}

export function AutomationPanel({ campagneId }: AutomationPanelProps) {
  const [tab, setTab] = useState<AutomationTab>("templates");
  const [templates, setTemplates] = useState<AutomationTemplate[]>([]);
  const [regles, setRegles] = useState<AutomationRegle[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [campagnes, setCampagnes] = useState<Campagne[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          loadedTemplates,
          loadedRegles,
          loadedLogs,
          loadedCampagnes,
        ] = await Promise.all([
          listerAutomationTemplates(),
          listerAutomationRegles(campagneId),
          listerAutomationLogs(campagneId),
          listCampagnes(),
        ]);

        setTemplates(loadedTemplates);
        setRegles(loadedRegles);
        setLogs(loadedLogs);
        setCampagnes(loadedCampagnes);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : tt("Impossible de charger les automatisations."),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campagneId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-5">
      <Panel
        title={
          <div>
            <div className="label-micro flex items-center gap-2">
              <BellRing className="h-3.5 w-3.5 text-accent-700" />{tt("Communication candidats")}</div>
            <h3 className="mt-2 font-display text-2xl text-ink-900">{tt("Automatisations de recrutement")}</h3>
          </div>
        }
        subtitle={tt("Les règles, délais et envois sont exécutés exclusivement .")}
        action={
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            disabled={loading}
            onClick={() => void load(true)}
          >
            {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>
        }
      >
        <div
          className="flex flex-wrap gap-1 rounded-md border border-ink-200 bg-ink-50 p-1"
          role="tablist"
          aria-label={tt("Automatisations recrutement")}
        >
          <AutomationTabButton
            active={tab === "templates"}
            icon={<FileText className="h-4 w-4" />}
            label={tt("Messages · {{length}}", { length: templates.length })}
            onClick={() => setTab("templates")}
          />
          <AutomationTabButton
            active={tab === "regles"}
            icon={<BellRing className="h-4 w-4" />}
            label={tt("Règles · {{length}}", { length: regles.length })}
            onClick={() => setTab("regles")}
          />
          <AutomationTabButton
            active={tab === "journal"}
            icon={<Clock3 className="h-4 w-4" />}
            label={tt("Journal · {{length}}", { length: logs.length })}
            onClick={() => setTab("journal")}
          />
        </div>
      </Panel>

      {loading ? (
        <Panel>
          <div className="flex items-center justify-center py-16 text-sm text-ink-500">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-700" />{tt("Chargement des automatisations…")}</div>
        </Panel>
      ) : tab === "templates" ? (
        <TemplatesWorkspace
          templates={templates}
          onChanged={() => load(true)}
        />
      ) : tab === "regles" ? (
        <ReglesWorkspace
          campagneId={campagneId}
          campagnes={campagnes}
          templates={templates}
          regles={regles}
          onChanged={() => load(true)}
        />
      ) : (
        <LogsWorkspace logs={logs} onChanged={() => load(true)} />
      )}
    </section>
  );
}

function AutomationTabButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:shadow-focus sm:flex-initial ${
        active
          ? "border border-accent-400 bg-accent-50 text-ink-900 shadow-flat"
          : "border border-transparent text-ink-600 hover:bg-white hover:text-ink-900"
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

function TemplatesWorkspace({
  templates,
  onChanged,
}: {
  templates: AutomationTemplate[];
  onChanged: () => void | Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    templates[0]?.id ?? null,
  );
  const [form, setForm] = useState<TemplateForm>(emptyTemplateForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === selectedId) ?? null,
    [selectedId, templates],
  );

  useEffect(() => {
    if (!selectedTemplate) {
      setForm(emptyTemplateForm);
      return;
    }

    setForm({
      nom: selectedTemplate.nom ?? "",
      trigger_type: selectedTemplate.trigger_type ?? "accuse_reception",
      sujet: selectedTemplate.sujet ?? "",
      corps_html: selectedTemplate.corps_html ?? "",
      actif: Boolean(selectedTemplate.actif),
    });
  }, [selectedTemplate]);

  useEffect(() => {
    if (selectedId && templates.some((template) => template.id === selectedId)) {
      return;
    }

    setSelectedId(templates[0]?.id ?? null);
  }, [selectedId, templates]);

  const newTemplate = () => {
    setSelectedId(null);
    setForm(emptyTemplateForm);
  };

  const save = async () => {
    const payload: AutomationTemplateBody = {
      nom: form.nom,
      trigger_type: form.trigger_type,
      sujet: form.sujet,
      corps_html: form.corps_html,
      actif: form.actif,
    };

    setSaving(true);

    try {
      const result = selectedTemplate
        ? await editerAutomationTemplate(selectedTemplate.id, payload)
        : await creerAutomationTemplate(payload);

      toast.success(
        selectedTemplate ? tt("Message mis à jour.") : tt("Message créé."),
      );

      setSelectedId(result.id);
      await onChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’enregistrer le message."),
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedTemplate) return;

    if (!window.confirm(tt("Supprimer ce message automatique ?"))) return;

    setDeleting(true);

    try {
      const result = await supprimerAutomationTemplate(selectedTemplate.id);
      toast.success(result.message || tt("Message supprimé."));
      setSelectedId(null);
      await onChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de supprimer le message."),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="panel overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink-200 bg-gradient-to-b from-ink-50 to-white px-4 py-4">
          <div>
            <div className="label-micro">{tt("Bibliothèque de messages")}</div>
            <p className="mt-1 text-xs text-ink-500">{tt("Les modèles ont ete transmis.")}</p>
          </div>

          <Button variant="accent" size="sm" onClick={newTemplate}>
            <Plus className="h-3.5 w-3.5" />{tt("Nouveau")}</Button>
        </header>

        <div className="max-h-[670px] overflow-y-auto p-2">
          {templates.length ? (
            templates.map((template) => {
              const active = template.id === selectedId;

              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setSelectedId(template.id)}
                  className={`mb-1 w-full rounded-md border p-3 text-start transition-all last:mb-0 focus-visible:outline-none focus-visible:shadow-focus ${
                    active
                      ? "border-accent-400 bg-accent-50 shadow-flat"
                      : "border-transparent hover:border-ink-200 hover:bg-ink-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">
                        {template.nom || tt("Message sans nom")}
                      </span>
                      <span className="mt-1 block truncate text-xs text-ink-500">
                        {getTemplateTriggerLabel(template.trigger_type)}
                      </span>
                    </span>

                    <span className={template.actif ? "tag-success" : "tag"}>
                      {template.actif ? tt("Actif") : tt("Inactif")}
                    </span>
                  </div>

                  {template.is_default && (
                    <span className="mt-3 inline-flex tag-accent">{tt("Message par défaut")}</span>
                  )}
                </button>
              );
            })
          ) : (
            <EmptyState
              icon={Mail}
              title={tt("Aucun message")}
              description={tt("Créez un message à utiliser dans vos automatisations.")}
              action={
                <Button variant="accent" size="sm" onClick={newTemplate}>
                  <Plus className="h-3.5 w-3.5" />{tt("Créer un message")}</Button>
              }
            />
          )}
        </div>
      </aside>

      <Panel
        title={
          <div>
            <div className="label-micro">
              {selectedTemplate ? tt("Modifier le message") : tt("Nouveau message")}
            </div>
            <h4 className="mt-2 text-2xl">
              {selectedTemplate?.nom || tt("Créer un message automatique")}
            </h4>
          </div>
        }
        subtitle={tt("Le contenu est rendu et envoyé  selon l’automatisation choisie.")}
        action={
          selectedTemplate ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={newTemplate}>
                <Plus className="h-3.5 w-3.5" />{tt("Nouveau")}</Button>
              <Button
                variant="danger"
                size="sm"
                loading={deleting}
                onClick={() => void remove()}
              >
                {!deleting && <Trash2 className="h-3.5 w-3.5" />}{tt("Supprimer")}</Button>
            </div>
          ) : undefined
        }
      >
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tt("Nom du message")}>
              <Input
                value={form.nom}
                placeholder={tt("Ex. Confirmation de réception")}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    nom: event.target.value,
                  }))
                }
              />
            </Field>

            <Field label={tt("Quand envoyer ce message")}>
              <Select
                value={form.trigger_type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    trigger_type: event.target.value,
                  }))
                }
              >
                {TEMPLATE_TRIGGERS.map((trigger) => (
                  <option key={trigger.value} value={trigger.value}>
                    {trigger.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="rounded-md border border-accent-200 bg-accent-50 px-4 py-3">
            <p className="text-sm font-semibold text-accent-800">
              {
                TEMPLATE_TRIGGERS.find(
                  (trigger) => trigger.value === form.trigger_type,
                )?.description
              }
            </p>
          </div>

          <Field label={tt("Objet de l’email")}>
            <Input
              value={form.sujet}
              placeholder={tt("Ex. Votre candidature au poste de {{poste}}")}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  sujet: event.target.value,
                }))
              }
            />
          </Field>

          <Field
            label={tt("Message envoyé au candidat")}
            hint={tt("Vous pouvez utiliser les variables fournies  : {{candidat_prenom}}, {{poste}}, {{entreprise_nom}}, {{date_entretien}}, {{heure_entretien}}, {{lieu_ou_lien}}.")}
          >
            <Textarea
              value={form.corps_html}
              placeholder={tt("Bonjour {{candidat_prenom}},")}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  corps_html: event.target.value,
                }))
              }
              className="min-h-[300px] bg-paper font-sans text-sm leading-relaxed"
            />
          </Field>

          <label className="flex w-fit cursor-pointer items-center gap-3 rounded-md border border-ink-200 bg-ink-50 px-3 py-2 text-sm font-semibold text-ink-700">
            <input
              type="checkbox"
              checked={form.actif}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  actif: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500"
            />{tt("Utiliser ce message dans les automatisations")}</label>

          <div className="flex justify-end border-t border-ink-200 pt-5">
            <Button
              variant="accent"
              loading={saving}
              onClick={() => void save()}
            >
              {!saving && <Save className="h-4 w-4" />}{tt("Enregistrer le message")}</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function ReglesWorkspace({
  campagneId,
  campagnes,
  templates,
  regles,
  onChanged,
}: {
  campagneId: string;
  campagnes: Campagne[];
  templates: AutomationTemplate[];
  regles: AutomationRegle[];
  onChanged: () => void | Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    regles[0]?.id ?? null,
  );
  const [form, setForm] = useState<RegleForm>(
    createEmptyRegleForm(campagneId),
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selectedRegle = useMemo(
    () => regles.find((regle) => regle.id === selectedId) ?? null,
    [regles, selectedId],
  );

  useEffect(() => {
    if (!selectedRegle) {
      setForm(createEmptyRegleForm(campagneId));
      return;
    }

    const conditionForm = getConditionForm(selectedRegle.conditions);

    setForm({
      campagne_id: selectedRegle.campagne_id ?? "",
      trigger: selectedRegle.trigger ?? "accuse_reception",
      template_id: selectedRegle.template_id ?? "",
      delai_minutes: String(selectedRegle.delai_minutes ?? 0),
      actif: Boolean(selectedRegle.actif),
      ...conditionForm,
    });
  }, [campagneId, selectedRegle]);

  useEffect(() => {
    if (selectedId && regles.some((regle) => regle.id === selectedId)) {
      return;
    }

    setSelectedId(regles[0]?.id ?? null);
  }, [regles, selectedId]);

  const newRegle = () => {
    setSelectedId(null);
    setForm(createEmptyRegleForm(campagneId));
  };

  const setConditionMode = (conditionMode: ConditionMode) => {
    setForm((current) => ({
      ...current,
      conditionMode,
      conditionValues: [],
    }));
  };

  const toggleConditionValue = (value: string) => {
    setForm((current) => ({
      ...current,
      conditionValues: current.conditionValues.includes(value)
        ? current.conditionValues.filter((item) => item !== value)
        : [...current.conditionValues, value],
    }));
  };

  const save = async () => {
    const payload: AutomationRegleBody = {
      campagne_id: form.campagne_id.trim() || null,
      trigger: form.trigger,
      conditions: buildConditions(form),
      template_id: form.template_id,
      delai_minutes: Number(form.delai_minutes),
      actif: form.actif,
    };

    setSaving(true);

    try {
      const result = selectedRegle
        ? await editerAutomationRegle(selectedRegle.id, payload)
        : await creerAutomationRegle(payload);

      toast.success(selectedRegle ? tt("Règle mise à jour.") : tt("Règle créée."));
      setSelectedId(result.id);
      await onChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’enregistrer la règle."),
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedRegle) return;

    if (!window.confirm(tt("Supprimer cette règle automatique ?"))) return;

    setDeleting(true);

    try {
      const result = await supprimerAutomationRegle(selectedRegle.id);
      toast.success(result.message || tt("Règle supprimée."));
      setSelectedId(null);
      await onChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de supprimer la règle."),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="panel overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink-200 bg-gradient-to-b from-ink-50 to-white px-4 py-4">
          <div>
            <div className="label-micro">{tt("Règles automatiques")}</div>
            <p className="mt-1 text-xs text-ink-500">{tt("Pour cette campagne et l’entreprise.")}</p>
          </div>

          <Button variant="accent" size="sm" onClick={newRegle}>
            <Plus className="h-3.5 w-3.5" />{tt("Nouvelle")}</Button>
        </header>

        <div className="max-h-[670px] overflow-y-auto p-2">
          {regles.length ? (
            regles.map((regle) => {
              const active = regle.id === selectedId;
              const template = templates.find(
                (item) => item.id === regle.template_id,
              );

              return (
                <button
                  key={regle.id}
                  type="button"
                  onClick={() => setSelectedId(regle.id)}
                  className={`mb-1 w-full rounded-md border p-3 text-start transition-all last:mb-0 focus-visible:outline-none focus-visible:shadow-focus ${
                    active
                      ? "border-accent-400 bg-accent-50 shadow-flat"
                      : "border-transparent hover:border-ink-200 hover:bg-ink-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">
                        {getRuleTriggerLabel(regle.trigger)}
                      </span>
                      <span className="mt-1 block truncate text-xs text-ink-500">
                        {template?.nom || tt("Message non disponible")}
                      </span>
                    </span>

                    <span className={regle.actif ? "tag-success" : "tag"}>
                      {regle.actif ? tt("Active") : tt("Inactive")}
                    </span>
                  </div>

                  <span className="mt-3 block truncate text-[11px] text-ink-500">
                    {getCampaignName(regle.campagne_id, campagnes)}
                  </span>

                  <span className="mt-1 block text-[11px] text-ink-500">{tt("Délai :")}{" "}{regle.delai_minutes ?? 0}{" "}{tt("minute(s)", { count: regle.delai_minutes ?? 0 })}</span>
                </button>
              );
            })
          ) : (
            <EmptyState
              icon={BellRing}
              title={tt("Aucune règle")}
              description={tt("Créez une règle pour automatiser vos communications.")}
              action={
                <Button variant="accent" size="sm" onClick={newRegle}>
                  <Plus className="h-3.5 w-3.5" />{tt("Créer une règle")}</Button>
              }
            />
          )}
        </div>
      </aside>

      <Panel
        title={
          <div>
            <div className="label-micro">
              {selectedRegle ? tt("Modifier la règle") : tt("Nouvelle règle")}
            </div>
            <h4 className="mt-2 text-2xl">
              {selectedRegle
                ? getRuleTriggerLabel(selectedRegle.trigger)
                : tt("Créer une automatisation")}
            </h4>
          </div>
        }
        subtitle={tt("Choisissez l’action RH, le message associé et le délai d’envoi.")}
        action={
          selectedRegle ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={newRegle}>
                <Plus className="h-3.5 w-3.5" />{tt("Nouvelle")}</Button>
              <Button
                variant="danger"
                size="sm"
                loading={deleting}
                onClick={() => void remove()}
              >
                {!deleting && <Trash2 className="h-3.5 w-3.5" />}{tt("Supprimer")}</Button>
            </div>
          ) : undefined
        }
      >
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label={tt("Action qui déclenche l’envoi")}>
              <Select
                value={form.trigger}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    trigger: event.target.value,
                  }))
                }
              >
                {RULE_TRIGGERS.map((trigger) => (
                  <option key={trigger.value} value={trigger.value}>
                    {trigger.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={tt("Délai avant envoi")}
              hint={tt("0 minute signifie un envoi immédiat .")}
            >
              <Input
                type="number"
                min="0"
                value={form.delai_minutes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    delai_minutes: event.target.value,
                  }))
                }
              />
            </Field>

            <Field
              label={tt("Campagne concernée")}
              hint={
                form.campagne_id
                  ? tt("La règle est spécifique à cette campagne.")
                  : tt("La règle est disponible pour l’ensemble de l’entreprise.")
              }
              className="sm:col-span-2"
            >
              <Select
                value={form.campagne_id}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    campagne_id: event.target.value,
                  }))
                }
              >
                <option value="">{tt("Toutes les campagnes · règle globale")}</option>
                {campagnes.map((campagne) => (
                  <option key={campagne.id} value={campagne.id}>
                    {getCampaignLabel(campagne)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={tt("Message envoyé")}
              hint={tt("Les messages disponibles sont gérés dans l’onglet « Messages ».")}
              className="sm:col-span-2"
            >
              <Select
                value={form.template_id}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    template_id: event.target.value,
                  }))
                }
              >
                <option value="">{tt("Sélectionner un message")}</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.nom} · {getTemplateTriggerLabel(template.trigger_type)}
                  </option>
                ))}
              </Select>
            </Field>
          </section>

          <section className="rounded-lg border border-ink-200 bg-ink-50/70 p-4">
            <div>
              <div className="label-micro">{tt("Conditions d’envoi")}</div>
              <h5 className="mt-2 text-lg font-semibold text-ink-900">{tt("Dans quel cas envoyer ce message ?")}</h5>
              <p className="mt-1 text-sm text-ink-600">{tt("Ces choix sont transmis avec la règle.")}</p>
            </div>

            {form.conditionMode === "backend" ? (
              <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="text-sm font-semibold text-amber-900">{tt("Conditions déjà définies")}</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">{tt("Cette règle contient des conditions dont la structure n’est pas documentée par l’API. Elles sont conservées exactement telles quelles tant que vous n’en choisissez pas une autre.")}</p>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setConditionMode("aucune")}
                >{tt("Retirer les conditions")}</Button>
              </div>
            ) : (
              <>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <ConditionChoice
                    active={form.conditionMode === "aucune"}
                    title={tt("Toujours")}
                    description={tt("Envoie du message à chaque déclenchement.")}
                    onClick={() => setConditionMode("aucune")}
                  />
                  <ConditionChoice
                    active={form.conditionMode === "verdict"}
                    title={tt("Selon le score du candidat")}
                    description={tt("Ex. profil faible ou inadéquat.")}
                    onClick={() => setConditionMode("verdict")}
                  />
                  <ConditionChoice
                    active={form.conditionMode === "decision_rh"}
                    title={tt("Selon la décision RH")}
                    description={tt("Ex. recruter ou refuser.")}
                    onClick={() => setConditionMode("decision_rh")}
                  />
                  <ConditionChoice
                    active={form.conditionMode === "categorie_ia"}
                    title={tt("Selon le message candidat")}
                    description={tt("Après la classification d’un message de suivi.")}
                    onClick={() => setConditionMode("categorie_ia")}
                  />
                </div>

                {form.conditionMode === "verdict" && (
                  <ConditionSelector
                    title={tt("Profils concernés")}
                    options={VERDICT_OPTIONS}
                    values={form.conditionValues}
                    onToggle={toggleConditionValue}
                  />
                )}

                {form.conditionMode === "decision_rh" && (
                  <div className="mt-4">
                    <Field label={tt("Décision RH concernée")}>
                      <Select
                        value={form.conditionValues[0] ?? ""}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            conditionValues: event.target.value
                              ? [event.target.value]
                              : [],
                          }))
                        }
                      >
                        <option value="">{tt("Sélectionner une décision")}</option>
                        {DECISION_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                )}

                {form.conditionMode === "categorie_ia" && (
                  <ConditionSelector
                    title={tt("Types de messages concernés")}
                    options={CATEGORY_IA_OPTIONS}
                    values={form.conditionValues}
                    onToggle={toggleConditionValue}
                  />
                )}
              </>
            )}
          </section>

          <label className="flex w-fit cursor-pointer items-center gap-3 rounded-md border border-ink-200 bg-ink-50 px-3 py-2 text-sm font-semibold text-ink-700">
            <input
              type="checkbox"
              checked={form.actif}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  actif: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500"
            />{tt("Activer cette règle")}</label>

          <div className="flex justify-end border-t border-ink-200 pt-5">
            <Button
              variant="accent"
              loading={saving}
              disabled={!form.template_id}
              onClick={() => void save()}
            >
              {!saving && <Save className="h-4 w-4" />}{tt("Enregistrer la règle")}</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function ConditionChoice({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border p-3 text-start transition-all focus-visible:outline-none focus-visible:shadow-focus ${
        active
          ? "border-accent-500 bg-accent-50 shadow-flat"
          : "border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50"
      }`}
    >
      <span className="block text-sm font-semibold text-ink-900">{title}</span>
      <span className="mt-1 block text-xs leading-relaxed text-ink-500">
        {description}
      </span>
    </button>
  );
}

function ConditionSelector({
  title,
  options,
  values,
  onToggle,
}: {
  title: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  values: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="mt-4">
      <p className="label-base">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option.value);

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onToggle(option.value)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:shadow-focus ${
                active
                  ? "border-accent-500 bg-accent-50 text-ink-900 shadow-flat"
                  : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                  active
                    ? "border-accent-600 bg-accent-400 text-ink-900"
                    : "border-ink-300 bg-white"
                }`}
              >
                {active && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LogsWorkspace({
  logs,
  onChanged,
}: {
  logs: AutomationLog[];
  onChanged: () => void | Promise<void>;
}) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const cancel = async (log: AutomationLog) => {
    setCancellingId(log.id);

    try {
      const result = await annulerAutomationLog(log.id);
      toast.success(result.message || tt("Automatisation annulée."));
      await onChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’annuler cette automatisation."),
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <Panel
      title={tt("Journal des envois")}
      subtitle={tt("Historique d’audit renvoyé  pour cette campagne.")}
    >
      {logs.length ? (
        <div className="overflow-hidden rounded-lg border border-ink-200">
          {logs.map((log) => (
            <article
              key={log.id}
              className="flex flex-col gap-4 border-b border-ink-150 bg-white px-4 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink-900">
                    {getRuleTriggerLabel(log.trigger)}
                  </p>
                  <span className={getLogStatusClass(log.statut)}>
                    {log.statut}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                  <span>{tt("Créé : {{formatDateTime}}", { formatDateTime: formatDateTime(log.created_at) })}</span>
                  <span>{tt("Programmé : {{formatDateTime}}", { formatDateTime: formatDateTime(log.scheduled_at) })}</span>
                  <span>{tt("Envoyé : {{formatDateTime}}", { formatDateTime: formatDateTime(log.sent_at) })}</span>
                </div>

                {log.erreur && (
                  <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">
                    {log.erreur}
                  </p>
                )}
              </div>

              <Button
                variant="danger"
                size="sm"
                loading={cancellingId === log.id}
                onClick={() => void cancel(log)}
              >
                {cancellingId !== log.id && <X className="h-3.5 w-3.5" />}{tt("Annuler")}</Button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Clock3}
          title={tt("Aucune automatisation")}
          description={tt("Aucun journal n’a été renvoyé  pour cette campagne.")}
        />
      )}
    </Panel>
  );
}