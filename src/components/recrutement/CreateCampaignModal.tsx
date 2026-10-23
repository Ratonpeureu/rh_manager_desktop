import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import {
  creerCampagne,
  type CreerCampagnePayload } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { errorMessage } from "./recrutementDisplay";

export function CreateCampaignModal({
  onClose,
  onCreated



}: {onClose: () => void;onCreated: () => void | Promise<void>;}) {
  const [form, setForm] = useState<CreerCampagnePayload>({
    titre_poste: ""
  });
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [formation, setFormation] = useState("");
  const [languages, setLanguages] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.titre_poste.trim()) return;

    const split = (value: string) =>
    value.
    split(",").
    map((item) => item.trim()).
    filter(Boolean);

    const criteres_analyse = {
      ...(split(skills).length ? { competences_requises: split(skills) } : {}),
      ...(experience ? { experience_min: Number(experience) } : {}),
      ...(formation.trim() ? { formation: formation.trim() } : {}),
      ...(split(languages).length ? { langues: split(languages) } : {})
    };

    setBusy(true);
    try {
      await creerCampagne({
        ...form,
        titre_poste: form.titre_poste.trim(),
        ...(Object.keys(criteres_analyse).length ? { criteres_analyse } : {})
      });
      toast.success("Campagne créée.");
      await onCreated();
    } catch (error) {
      toast.error(errorMessage(error, "Erreur de création."));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink-900/30 p-4 backdrop-blur-sm"
      onMouseDown={onClose}>
      
      <motion.form
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
        className="panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-campaign-title">
        
        <header className="flex items-start justify-between gap-4 border-b border-ink-200 px-6 py-5">
          <div>
            <p className="label-micro">Nouvelle campagne</p>
            <h2 id="create-campaign-title" className="mt-1 font-display text-2xl">
              Quel poste recrutez-vous ?
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              Une boîte mail dédiée est créée pour recevoir les candidatures.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            onClick={onClose}
            aria-label="Fermer">
            
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="space-y-8 overflow-y-auto px-6 py-6">
          <section className="space-y-4">
            <Field label="Titre du poste" required>
              <Input
                required
                autoFocus
                value={form.titre_poste}
                placeholder="Ex. Comptable confirmé"
                onChange={(event) =>
                setForm({ ...form, titre_poste: event.target.value })
                } />
              
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Département">
                <Input
                  value={form.departement ?? ""}
                  onChange={(event) =>
                  setForm({
                    ...form,
                    departement: event.target.value || undefined
                  })
                  } />
                
              </Field>
              <Field
                label="Date de clôture"
                hint="La campagne se clôture automatiquement à cette date.">
                
                <Input
                  type="date"
                  value={form.date_fin?.slice(0, 10) ?? ""}
                  onChange={(event) =>
                  setForm({
                    ...form,
                    date_fin: event.target.value ?
                    new Date(event.target.value).toISOString() :
                    undefined
                  })
                  } />
                
              </Field>
            </div>
            <Field label="Description du poste">
              <Textarea
                value={form.description ?? ""}
                onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value || undefined
                })
                }
                className="min-h-[120px]" />
              
            </Field>
          </section>

          <section className="space-y-4 border-t border-ink-200 pt-6">
            <div>
              <h3 className="text-base font-semibold text-ink-900">
                Critères d’analyse des CV
              </h3>
              <p className="mt-1 text-sm text-ink-600">
                Facultatif. Utilisés par le moteur de scoring pour évaluer
                chaque candidature.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Compétences requises"
                hint="Séparez chaque compétence par une virgule.">
                
                <Input
                  value={skills}
                  onChange={(event) => setSkills(event.target.value)} />
                
              </Field>
              <Field label="Expérience minimale (années)">
                <Input
                  type="number"
                  min="0"
                  value={experience}
                  onChange={(event) => setExperience(event.target.value)} />
                
              </Field>
              <Field label="Formation">
                <Input
                  value={formation}
                  onChange={(event) => setFormation(event.target.value)} />
                
              </Field>
              <Field
                label="Langues"
                hint="Séparez chaque langue par une virgule.">
                
                <Input
                  value={languages}
                  onChange={(event) => setLanguages(event.target.value)} />
                
              </Field>
            </div>
          </section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-ink-200 bg-ink-50/60 px-6 py-4">
          <Button variant="outline" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button
            variant="accent"
            type="submit"
            loading={busy}
            disabled={!form.titre_poste.trim()}>
            
            Créer la campagne
          </Button>
        </footer>
      </motion.form>
    </motion.div>,
    document.body
  );
}