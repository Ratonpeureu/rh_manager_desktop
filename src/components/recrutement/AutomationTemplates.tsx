import React, { useEffect, useMemo, useState } from "react";
import { Mail, Plus, Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  creerAutomationTemplate,
  editerAutomationTemplate,
  supprimerAutomationTemplate,
  type AutomationTemplate,
  type AutomationTemplateBody } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/Panel";
import {
  TEMPLATE_TRIGGERS,
  emptyTemplateForm,
  getTemplateTriggerLabel,
  type TemplateForm } from
"./automationConfig";
import { errorMessage } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

const VARIABLES = [
"{{candidat_prenom}}",
"{{poste}}",
"{{entreprise_nom}}",
"{{date_entretien}}",
"{{heure_entretien}}",
"{{lieu_ou_lien}}"];


export function AutomationTemplates({
  templates,
  onChanged



}: {templates: AutomationTemplate[];onChanged: () => void | Promise<void>;}) {
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<TemplateForm>(emptyTemplateForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const selectedTemplate = useMemo(
    () => creating ? null : templates.find((template) => template.id === selectedId) ?? null,
    [creating, selectedId, templates]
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
      actif: Boolean(selectedTemplate.actif)
    });
  }, [selectedTemplate]);

  useEffect(() => {
    if (creating) return;
    if (selectedId && templates.some((template) => template.id === selectedId)) return;
    setSelectedId(templates[0]?.id ?? null);
  }, [creating, selectedId, templates]);

  const newTemplate = () => {
    setCreating(true);
    setSelectedId(null);
    setForm(emptyTemplateForm);
  };

  const select = (id: string) => {
    setCreating(false);
    setSelectedId(id);
  };

  const save = async () => {
    const payload: AutomationTemplateBody = {
      nom: form.nom,
      trigger_type: form.trigger_type,
      sujet: form.sujet,
      corps_html: form.corps_html,
      actif: form.actif
    };
    setSaving(true);
    try {
      const result = selectedTemplate ?
      await editerAutomationTemplate(selectedTemplate.id, payload) :
      await creerAutomationTemplate(payload);
      toast.success(selectedTemplate ? tt("Message mis à jour.") : tt("Message créé."));
      setCreating(false);
      setSelectedId(result.id);
      await onChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Impossible d’enregistrer le message."));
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
      toast.error(errorMessage(error, "Impossible de supprimer le message."));
    } finally {
      setDeleting(false);
    }
  };

  const showEditor = creating || Boolean(selectedTemplate);
  const triggerDescription = TEMPLATE_TRIGGERS.find((t) => t.value === form.trigger_type)?.description;

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      <aside className="panel overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-3">
          <p className="label-micro">{tt("Bibliothèque")}</p>
          <Button variant="accent" size="sm" onClick={newTemplate}>
            <Plus className="h-3.5 w-3.5" />{tt("Nouveau")}</Button>
        </header>
        <div className="max-h-[640px] space-y-1 overflow-y-auto p-2">
          {templates.length ?
          templates.map((template) => {
            const active = !creating && template.id === selectedId;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => select(template.id)}
                className={`w-full rounded-md border p-3 text-start transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
                active ? "border-accent-400 bg-accent-50" : "border-transparent hover:bg-ink-50"}`
                }>
                
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">
                        {template.nom || tt("Message sans nom")}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-500">
                        {getTemplateTriggerLabel(template.trigger_type)}
                      </span>
                    </span>
                    <span className={template.actif ? "tag-success" : "tag"}>
                      {template.actif ? tt("Actif") : tt("Inactif")}
                    </span>
                  </span>
                  {template.is_default && <span className="mt-2 inline-flex tag-accent">{tt("Par défaut")}</span>}
                </button>);

          }) :

          <EmptyState
            icon={Mail}
            title={tt("Aucun message")}
            description={tt("Créez un message à utiliser dans vos automatisations.")} />

          }
        </div>
      </aside>

      {showEditor ?
      <section className="panel">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-200 px-5 py-4">
            <div className="min-w-0">
              <p className="label-micro">{selectedTemplate ? tt("Modifier le message") : tt("Nouveau message")}</p>
              <h4 className="mt-1 truncate text-xl font-semibold text-ink-900">
                {selectedTemplate?.nom || tt("Créer un message automatique")}
              </h4>
            </div>
            {selectedTemplate &&
          <Button variant="danger" size="sm" loading={deleting} onClick={() => void remove()}>
                {!deleting && <Trash2 className="h-3.5 w-3.5" />}{tt("Supprimer")}</Button>
          }
          </header>

          <div className="grid gap-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tt("Nom du message")}>
                <Input
                value={form.nom}
                placeholder={tt("Ex. Confirmation de réception")}
                onChange={(event) => setForm((c) => ({ ...c, nom: event.target.value }))} />
              
              </Field>
              <Field label={tt("Quand envoyer ce message")} hint={triggerDescription}>
                <Select
                value={form.trigger_type}
                onChange={(event) => setForm((c) => ({ ...c, trigger_type: event.target.value }))}>
                
                  {TEMPLATE_TRIGGERS.map((trigger) =>
                <option key={trigger.value} value={trigger.value}>
                      {trigger.label}
                    </option>
                )}
                </Select>
              </Field>
            </div>

            <Field label={tt("Objet de l’email")}>
              <Input
              value={form.sujet}
              placeholder={tt("Ex. Votre candidature au poste de {{poste}}")}
              onChange={(event) => setForm((c) => ({ ...c, sujet: event.target.value }))} />
            
            </Field>

            <Field label={tt("Message envoyé au candidat")}>
              <Textarea
              value={form.corps_html}
              placeholder={tt("Bonjour {{candidat_prenom}},")}
              onChange={(event) => setForm((c) => ({ ...c, corps_html: event.target.value }))}
              className="min-h-[260px] bg-paper font-sans text-sm leading-relaxed" />
            
            </Field>

            <div>
              <p className="text-xs font-semibold text-ink-600">{tt("Variables fournies  · cliquez pour insérer")}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {VARIABLES.map((variable) =>
              <button
                key={variable}
                type="button"
                onClick={() => setForm((c) => ({ ...c, corps_html: `${c.corps_html}${variable}` }))}
                className="rounded border border-ink-200 bg-white px-2 py-1 font-mono text-[11px] text-ink-700 transition-colors duration-150 hover:border-accent-400 hover:bg-accent-50 focus-visible:outline-none focus-visible:shadow-focus">
                
                    {variable}
                  </button>
              )}
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-ink-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink-700">
                <input
                type="checkbox"
                checked={form.actif}
                onChange={(event) => setForm((c) => ({ ...c, actif: event.target.checked }))}
                className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500" />{tt("Utiliser ce message dans les automatisations")}</label>
              <Button variant="accent" loading={saving} onClick={() => void save()}>
                {!saving && <Save className="h-4 w-4" />}{tt("Enregistrer le message")}</Button>
            </div>
          </div>
        </section> :

      <section className="panel">
          <EmptyState
          icon={Mail}
          title={tt("Aucun message sélectionné")}
          description={tt("Créez votre premier modèle d’email. Il pourra ensuite être utilisé dans une règle.")}
          action={
          <Button variant="accent" size="sm" onClick={newTemplate}>
                <Plus className="h-3.5 w-3.5" />{tt("Créer un message")}</Button>
          } />
        
        </section>
      }
    </div>);

}