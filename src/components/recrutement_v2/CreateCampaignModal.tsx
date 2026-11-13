import React, { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import toast from "react-hot-toast";

import {
  creerCampagne,
  type CreerCampagnePayload,
} from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { tt } from '@/i18n/translate';

export function CreateCampaignModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}) {
  const [form, setForm] = useState<CreerCampagnePayload>({
    titre_poste: "",
  });
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [formation, setFormation] = useState("");
  const [languages, setLanguages] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.titre_poste.trim()) return;

    const split = (value: string) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

    const criteres_analyse = {
      ...(split(skills).length
        ? { competences_requises: split(skills) }
        : {}),
      ...(experience ? { experience_min: Number(experience) } : {}),
      ...(formation.trim() ? { formation: formation.trim() } : {}),
      ...(split(languages).length ? { langues: split(languages) } : {}),
    };

    setBusy(true);

    try {
      await creerCampagne({
        ...form,
        titre_poste: form.titre_poste.trim(),
        ...(Object.keys(criteres_analyse).length
          ? { criteres_analyse }
          : {}),
      });

      toast.success(tt("Campagne créée."));
      await onCreated();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur de création."),
      );
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink-900/30 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <form
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
        className="panel flex max-h-[88vh] w-full max-w-2xl flex-col animate-slide-up"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-campaign-title"
      >
        <header className="flex items-start justify-between border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent px-6 py-5">
          <div>
            <div className="label-micro">{tt("Recrutement")}</div>
            <h2 id="create-campaign-title" className="mt-1 text-2xl">{tt("Nouvelle campagne")}</h2>
            <p className="mt-1 text-sm text-ink-600">{tt("Définissez le poste et les critères .")}</p>
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            onClick={onClose}
            aria-label={tt("Fermer")}
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="space-y-5 overflow-y-auto px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tt("Titre du poste")} required className="sm:col-span-2">
              <Input
                required
                value={form.titre_poste}
                onChange={(event) =>
                  setForm({ ...form, titre_poste: event.target.value })
                }
              />
            </Field>

            <Field label={tt("Département")}>
              <Input
                value={form.departement ?? ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    departement: event.target.value || undefined,
                  })
                }
              />
            </Field>

            <Field label={tt("Date de clôture")}>
              <Input
                type="date"
                value={form.date_fin?.slice(0, 10) ?? ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    date_fin: event.target.value
                      ? new Date(event.target.value).toISOString()
                      : undefined,
                  })
                }
              />
            </Field>
          </div>

          <Field label={tt("Description")}>
            <Textarea
              value={form.description ?? ""}
              onChange={(event) =>
                setForm({
                  ...form,
                  description: event.target.value || undefined,
                })
              }
              className="min-h-[130px]"
            />
          </Field>

          <section className="border-t border-ink-200 pt-5">
            <div className="section-rule mb-5 pb-3">
              <h3 className="section-title text-2xl">{tt("Critères d’analyse")}</h3>
              <p className="mt-2 text-sm text-ink-600">{tt("Les valeurs saisies sont transmises au moment de la création.")}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={tt("Compétences requises")}
                hint={tt("Séparez chaque compétence par une virgule.")}
              >
                <Input value={skills} onChange={(event) => setSkills(event.target.value)} />
              </Field>

              <Field label={tt("Expérience minimale")}>
                <Input
                  type="number"
                  value={experience}
                  onChange={(event) => setExperience(event.target.value)}
                />
              </Field>

              <Field label={tt("Formation")}>
                <Input
                  value={formation}
                  onChange={(event) => setFormation(event.target.value)}
                />
              </Field>

              <Field
                label={tt("Langues")}
                hint={tt("Séparez chaque langue par une virgule.")}
              >
                <Input
                  value={languages}
                  onChange={(event) => setLanguages(event.target.value)}
                />
              </Field>
            </div>
          </section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-ink-200 bg-ink-50/60 px-6 py-4">
          <Button variant="outline" type="button" onClick={onClose}>{tt("Annuler")}</Button>
          <Button
            variant="accent"
            type="submit"
            loading={busy}
            disabled={!form.titre_poste.trim()}
          >{tt("Créer la campagne")}</Button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}