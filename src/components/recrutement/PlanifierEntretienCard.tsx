import React, { useState } from "react";
import { ArrowRight, CalendarCheck2, CalendarPlus, Info } from "lucide-react";
import toast from "react-hot-toast";
import {
  planifierEntretien,
  type PlanifierEntretienResult } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { errorMessage, formatDateTime } from "./recrutementDisplay";

export function PlanifierEntretienCard({
  sessionId,
  disabled,
  result,
  onPlanned,
  onNext






}: {sessionId: string;disabled: boolean;result: PlanifierEntretienResult | null;onPlanned: (result: PlanifierEntretienResult) => void;onNext: () => void;}) {
  const [creneau, setCreneau] = useState("");
  const [dureeMinutes, setDureeMinutes] = useState("");
  const [lieuOuLien, setLieuOuLien] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const submit = async () => {
    if (!creneau) {
      toast.error("Renseignez un créneau.");
      return;
    }
    const parsedDate = new Date(creneau);
    if (Number.isNaN(parsedDate.getTime())) {
      toast.error("Le créneau est invalide.");
      return;
    }
    setSaving(true);
    try {
      const response = await planifierEntretien(sessionId, {
        creneau: parsedDate.toISOString(),
        ...(dureeMinutes ? { duree_minutes: Number(dureeMinutes) } : {}),
        ...(lieuOuLien ? { lieu_ou_lien: lieuOuLien } : {})
      });
      toast.success(response.message || "Convocation envoyée.");
      setEditing(false);
      onPlanned(response);
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de planifier l’entretien."));
    } finally {
      setSaving(false);
    }
  };

  if (result && !editing) {
    return (
      <div className="space-y-4">
        <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-flat">
              <CalendarCheck2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="text-lg font-semibold text-emerald-900">
                {result.message}
              </h4>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="label-micro !text-emerald-800">Créneau</dt>
                  <dd className="mt-1 font-semibold text-ink-900">
                    {formatDateTime(result.creneau)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="label-micro !text-emerald-800">Référence du message</dt>
                  <dd className="mt-1 truncate font-mono text-xs text-ink-700">
                    {result.message_id}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-lg border border-ink-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="label-micro">Prochaine étape</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-700">
              Menez l’entretien au créneau prévu, puis remplissez la grille
              d’évaluation et vos notes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              Replanifier
            </Button>
            <Button variant="accent" size="sm" onClick={onNext}>
              Passer à l’évaluation
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </section>
      </div>);

  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section>
        <h4 className="text-lg font-semibold text-ink-900">Convoquer le candidat</h4>
        <p className="mt-1 text-sm text-ink-600">
          Choisissez le créneau : le candidat reçoit sa convocation par email
          avec une invitation calendrier.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Créneau" required>
            <Input
              type="datetime-local"
              value={creneau}
              disabled={disabled}
              onChange={(event) => setCreneau(event.target.value)} />
            
          </Field>
          <Field label="Durée en minutes" hint="Valeur définie  si vide.">
            <Input
              type="number"
              min="1"
              value={dureeMinutes}
              disabled={disabled}
              onChange={(event) => setDureeMinutes(event.target.value)} />
            
          </Field>
          <Field label="Lieu ou lien de visioconférence" className="sm:col-span-2">
            <Input
              value={lieuOuLien}
              disabled={disabled}
              onChange={(event) => setLieuOuLien(event.target.value)} />
            
          </Field>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {result &&
          <Button variant="ghost" onClick={() => setEditing(false)}>
              Annuler
            </Button>
          }
          <Button
            variant="accent"
            loading={saving}
            disabled={disabled || !creneau}
            onClick={() => void submit()}>
            
            {!saving && <CalendarPlus className="h-4 w-4" />}
            Planifier et envoyer
          </Button>
        </div>
      </section>

      <aside className="h-fit rounded-lg border border-ink-200 bg-ink-50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Info className="h-4 w-4 text-accent-700" />
          Ce qui se passe ensuite
        </p>
        <ol className="mt-3 space-y-2 text-xs leading-relaxed text-ink-600">
          <li>1. Enregistrement du créneau.</li>
          <li>2. Generation de l’invitation ICS et envoie la convocation.</li>
          <li>3. La confirmation s’affiche ici.</li>
        </ol>
        <p className="mt-3 border-t border-ink-200 pt-3 text-xs leading-relaxed text-ink-500">
          Déjà convoqué autrement ? Passez directement à l’étape « Évaluer ».
        </p>
        <Button variant="link" size="sm" className="mt-1 px-0" onClick={onNext}>
          Aller à l’évaluation
        </Button>
      </aside>
    </div>);

}