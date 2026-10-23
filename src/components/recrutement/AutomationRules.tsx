import React, { useEffect, useMemo, useState } from "react";
import { BellRing, Plus, Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Campagne } from "@/lib/scoring_rank_api";
import {
  creerAutomationRegle,
  editerAutomationRegle,
  supprimerAutomationRegle,
  type AutomationRegle,
  type AutomationRegleBody,
  type AutomationTemplate } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/Panel";
import { AutomationConditionPicker } from "./AutomationConditionPicker";
import {
  RULE_TRIGGERS,
  buildConditions,
  createEmptyRegleForm,
  getCampaignLabel,
  getCampaignName,
  getConditionForm,
  getRuleTriggerLabel,
  getTemplateTriggerLabel,
  type ConditionMode,
  type RegleForm } from
"./automationConfig";
import { errorMessage } from "./recrutementDisplay";

export function AutomationRules({
  campagneId,
  campagnes,
  templates,
  regles,
  onChanged,
  onGoTemplates







}: {campagneId: string;campagnes: Campagne[];templates: AutomationTemplate[];regles: AutomationRegle[];onChanged: () => void | Promise<void>;onGoTemplates: () => void;}) {
  const [selectedId, setSelectedId] = useState<string | null>(regles[0]?.id ?? null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<RegleForm>(createEmptyRegleForm(campagneId));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selectedRegle = useMemo(
    () => creating ? null : regles.find((regle) => regle.id === selectedId) ?? null,
    [creating, regles, selectedId]
  );

  useEffect(() => {
    if (!selectedRegle) {
      setForm(createEmptyRegleForm(campagneId));
      return;
    }
    setForm({
      campagne_id: selectedRegle.campagne_id ?? "",
      trigger: selectedRegle.trigger ?? "accuse_reception",
      template_id: selectedRegle.template_id ?? "",
      delai_minutes: String(selectedRegle.delai_minutes ?? 0),
      actif: Boolean(selectedRegle.actif),
      ...getConditionForm(selectedRegle.conditions)
    });
  }, [campagneId, selectedRegle]);

  useEffect(() => {
    if (creating) return;
    if (selectedId && regles.some((regle) => regle.id === selectedId)) return;
    setSelectedId(regles[0]?.id ?? null);
  }, [creating, regles, selectedId]);

  const newRegle = () => {
    setCreating(true);
    setSelectedId(null);
    setForm(createEmptyRegleForm(campagneId));
  };

  const select = (id: string) => {
    setCreating(false);
    setSelectedId(id);
  };

  const setConditionMode = (conditionMode: ConditionMode) => {
    setForm((current) => ({ ...current, conditionMode, conditionValues: [] }));
  };

  const toggleConditionValue = (value: string) => {
    setForm((current) => ({
      ...current,
      conditionValues: current.conditionValues.includes(value) ?
      current.conditionValues.filter((item) => item !== value) :
      [...current.conditionValues, value]
    }));
  };

  const save = async () => {
    const payload: AutomationRegleBody = {
      campagne_id: form.campagne_id.trim() || null,
      trigger: form.trigger,
      conditions: buildConditions(form),
      template_id: form.template_id,
      delai_minutes: Number(form.delai_minutes),
      actif: form.actif
    };
    setSaving(true);
    try {
      const result = selectedRegle ?
      await editerAutomationRegle(selectedRegle.id, payload) :
      await creerAutomationRegle(payload);
      toast.success(selectedRegle ? "Règle mise à jour." : "Règle créée.");
      setCreating(false);
      setSelectedId(result.id);
      await onChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Impossible d’enregistrer la règle."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selectedRegle) return;
    if (!window.confirm("Supprimer cette règle automatique ?")) return;
    setDeleting(true);
    try {
      const result = await supprimerAutomationRegle(selectedRegle.id);
      toast.success(result.message || "Règle supprimée.");
      setSelectedId(null);
      await onChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de supprimer la règle."));
    } finally {
      setDeleting(false);
    }
  };

  const showEditor = creating || Boolean(selectedRegle);

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      <aside className="panel overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-3">
          <p className="label-micro">Règles</p>
          <Button variant="accent" size="sm" onClick={newRegle}>
            <Plus className="h-3.5 w-3.5" />
            Nouvelle
          </Button>
        </header>
        <div className="max-h-[640px] space-y-1 overflow-y-auto p-2">
          {regles.length ?
          regles.map((regle) => {
            const active = !creating && regle.id === selectedId;
            const template = templates.find((item) => item.id === regle.template_id);
            const delay = regle.delai_minutes ?? 0;
            return (
              <button
                key={regle.id}
                type="button"
                onClick={() => select(regle.id)}
                className={`w-full rounded-md border p-3 text-left transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
                active ? "border-accent-400 bg-accent-50" : "border-transparent hover:bg-ink-50"}`
                }>
                
                  <span className="flex items-start justify-between gap-2">
                    <span className="block min-w-0 truncate text-sm font-semibold text-ink-900">
                      {getRuleTriggerLabel(regle.trigger)}
                    </span>
                    <span className={regle.actif ? "tag-success" : "tag"}>
                      {regle.actif ? "Active" : "Inactive"}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-ink-600">
                    → {template?.nom || "Message non disponible"}
                  </span>
                  <span className="mt-1 block truncate text-[11px] text-ink-500">
                    {getCampaignName(regle.campagne_id, campagnes)} ·{" "}
                    {delay ? `après ${delay} min` : "immédiat"}
                  </span>
                </button>);

          }) :

          <EmptyState
            icon={BellRing}
            title="Aucune règle"
            description="Une règle relie un événement à un message." />

          }
        </div>
      </aside>

      {showEditor ?
      <section className="panel">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-200 px-5 py-4">
            <div className="min-w-0">
              <p className="label-micro">{selectedRegle ? "Modifier la règle" : "Nouvelle règle"}</p>
              <h4 className="mt-1 truncate text-xl font-semibold text-ink-900">
                {selectedRegle ? getRuleTriggerLabel(selectedRegle.trigger) : "Créer une automatisation"}
              </h4>
            </div>
            {selectedRegle &&
          <Button variant="danger" size="sm" loading={deleting} onClick={() => void remove()}>
                {!deleting && <Trash2 className="h-3.5 w-3.5" />}
                Supprimer
              </Button>
          }
          </header>

          <div className="divide-y divide-ink-200">
            <RuleSection number={1} title="Quand ?" description="L’événement qui déclenche l’envoi.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Événement">
                  <Select
                  value={form.trigger}
                  onChange={(event) => setForm((c) => ({ ...c, trigger: event.target.value }))}>
                  
                    {RULE_TRIGGERS.map((trigger) =>
                  <option key={trigger.value} value={trigger.value}>
                        {trigger.label}
                      </option>
                  )}
                  </Select>
                </Field>
                <Field label="Délai avant envoi (minutes)" hint="0 minute signifie un envoi immédiat .">
                  <Input
                  type="number"
                  min="0"
                  value={form.delai_minutes}
                  onChange={(event) => setForm((c) => ({ ...c, delai_minutes: event.target.value }))} />
                
                </Field>
              </div>
            </RuleSection>

            <RuleSection number={2} title="Quoi ?" description="Le message envoyé au candidat.">
              {templates.length ?
            <Field label="Message">
                  <Select
                value={form.template_id}
                onChange={(event) => setForm((c) => ({ ...c, template_id: event.target.value }))}>
                
                    <option value="">Sélectionner un message</option>
                    {templates.map((template) =>
                <option key={template.id} value={template.id}>
                        {template.nom} · {getTemplateTriggerLabel(template.trigger_type)}
                      </option>
                )}
                  </Select>
                </Field> :

            <div className="flex flex-col gap-3 rounded-md border border-dashed border-ink-300 px-4 py-3 sm:flex-row sm:items-center">
                  <p className="flex-1 text-sm text-ink-600">Aucun message disponible. Créez-en un d’abord.</p>
                  <Button variant="outline" size="sm" onClick={onGoTemplates}>
                    Aller aux messages
                  </Button>
                </div>
            }
            </RuleSection>

            <RuleSection number={3} title="Pour qui ?" description="La portée et les conditions de la règle.">
              <div className="space-y-5">
                <Field
                label="Campagne concernée"
                hint={
                form.campagne_id ?
                "La règle est spécifique à cette campagne." :
                "La règle est disponible pour l’ensemble de l’entreprise."
                }>
                
                  <Select
                  value={form.campagne_id}
                  onChange={(event) => setForm((c) => ({ ...c, campagne_id: event.target.value }))}>
                  
                    <option value="">Toutes les campagnes · règle globale</option>
                    {campagnes.map((campagne) =>
                  <option key={campagne.id} value={campagne.id}>
                        {getCampaignLabel(campagne)}
                      </option>
                  )}
                  </Select>
                </Field>
                <AutomationConditionPicker
                form={form}
                onModeChange={setConditionMode}
                onToggleValue={toggleConditionValue}
                onDecisionChange={(value) =>
                setForm((c) => ({ ...c, conditionValues: value ? [value] : [] }))
                } />
              
              </div>
            </RuleSection>

            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink-700">
                <input
                type="checkbox"
                checked={form.actif}
                onChange={(event) => setForm((c) => ({ ...c, actif: event.target.checked }))}
                className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500" />
              
                Activer cette règle
              </label>
              <Button
              variant="accent"
              loading={saving}
              disabled={!form.template_id}
              onClick={() => void save()}>
              
                {!saving && <Save className="h-4 w-4" />}
                Enregistrer la règle
              </Button>
            </div>
          </div>
        </section> :

      <section className="panel">
          <EmptyState
          icon={BellRing}
          title="Aucune règle sélectionnée"
          description="Une règle relie un événement (ex. candidature reçue) à un message, avec un délai éventuel."
          action={
          <Button variant="accent" size="sm" onClick={newRegle}>
                <Plus className="h-3.5 w-3.5" />
                Créer une règle
              </Button>
          } />
        
        </section>
      }
    </div>);

}

function RuleSection({
  number,
  title,
  description,
  children





}: {number: number;title: string;description: string;children: React.ReactNode;}) {
  return (
    <section className="grid gap-4 px-5 py-5 md:grid-cols-[180px_minmax(0,1fr)]">
      <div className="flex items-start gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 font-mono text-[11px] font-bold text-white">
          {number}
        </span>
        <div>
          <h5 className="text-sm font-semibold text-ink-900">{title}</h5>
          <p className="mt-0.5 text-xs text-ink-500">{description}</p>
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>);

}