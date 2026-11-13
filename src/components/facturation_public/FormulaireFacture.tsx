import React, { useState } from "react";
import { ArrowLeftIcon, FileDownIcon, Loader2Icon } from "lucide-react";
import { TableauLignes } from "./TableauLignes";
import { DEVISES_COURANTES } from "./utils";
import type { FormulaireFacturePublique } from "./utils";
import { tt } from '@/i18n/translate';

interface FormulaireFactureProps {
  valeurs: FormulaireFacturePublique;
  onChange: (valeurs: FormulaireFacturePublique) => void;
  onSoumettre: () => void;
  onRetour: () => void;
  enCours: boolean;
  erreur: string | null;
}

const CHAMP =
  "w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500";

function Champ({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs font-medium text-ink-600">
        {label}
      </label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function FormulaireFacture({
  valeurs,
  onChange,
  onSoumettre,
  onRetour,
  enCours,
  erreur,
}: FormulaireFactureProps) {
  const [erreurLocale, setErreurLocale] = useState<string | null>(null);

  const set = <K extends keyof FormulaireFacturePublique>(
    cle: K,
    valeur: FormulaireFacturePublique[K],
  ) => onChange({ ...valeurs, [cle]: valeur });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        // Sans noValidate, un champ requis vide annule le submit en silence
        // sur Safari iOS / Chrome iOS (aucune bulle n'y est affichée).
        if (!form.checkValidity()) {
          const premier = form.querySelector<HTMLElement>(":invalid");
          premier?.scrollIntoView({ behavior: "smooth", block: "center" });
          premier?.focus({ preventScroll: true });
          setErreurLocale(
            "Complétez les champs obligatoires : nom de l'entreprise, nom du client et date d'émission.",
          );
          return;
        }
        setErreurLocale(null);
        onSoumettre();
      }}
      className="space-y-6"
    >
      <fieldset className="rounded-2xl border border-ink-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-ink-900">{tt("Votre entreprise")}</legend>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Champ id="entreprise_nom" label={tt("Nom de l'entreprise *")}>
            <input
              id="entreprise_nom"
              required
              className={CHAMP}
              value={valeurs.entreprise_nom}
              onChange={(e) => set("entreprise_nom", e.target.value)}
            />
          </Champ>
          <Champ id="entreprise_telephone" label={tt("Téléphone")}>
            <input
              id="entreprise_telephone"
              className={CHAMP}
              value={valeurs.entreprise_telephone}
              onChange={(e) => set("entreprise_telephone", e.target.value)}
            />
          </Champ>
          <Champ id="entreprise_adresse" label={tt("Adresse")}>
            <input
              id="entreprise_adresse"
              className={CHAMP}
              value={valeurs.entreprise_adresse}
              onChange={(e) => set("entreprise_adresse", e.target.value)}
            />
          </Champ>
          <Champ id="entreprise_email" label={tt("Email de contact")}>
            <input
              id="entreprise_email"
              type="email"
              className={CHAMP}
              value={valeurs.entreprise_email}
              onChange={(e) => set("entreprise_email", e.target.value)}
            />
          </Champ>
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-ink-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-ink-900">{tt("Client facturé")}</legend>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Champ id="client_nom" label={tt("Nom du client *")}>
            <input
              id="client_nom"
              required
              className={CHAMP}
              value={valeurs.client_nom}
              onChange={(e) => set("client_nom", e.target.value)}
            />
          </Champ>
          <Champ id="client_raison_sociale" label={tt("Raison sociale")}>
            <input
              id="client_raison_sociale"
              className={CHAMP}
              value={valeurs.client_raison_sociale}
              onChange={(e) => set("client_raison_sociale", e.target.value)}
            />
          </Champ>
          <Champ id="client_adresse" label={tt("Adresse")}>
            <input
              id="client_adresse"
              className={CHAMP}
              value={valeurs.client_adresse}
              onChange={(e) => set("client_adresse", e.target.value)}
            />
          </Champ>
          <Champ id="client_ninea" label={tt("NINEA")}>
            <input
              id="client_ninea"
              className={CHAMP}
              value={valeurs.client_ninea}
              onChange={(e) => set("client_ninea", e.target.value)}
            />
          </Champ>
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-ink-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-ink-900">{tt("Document")}</legend>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Champ id="numero" label={tt("Numéro de facture")}>
            <input
              id="numero"
              className={CHAMP}
              placeholder={tt("Laissé vide : le PDF portera la mention BROUILLON")}
              value={valeurs.numero}
              onChange={(e) => set("numero", e.target.value)}
            />
          </Champ>

          <Champ id="date_emission" label={tt("Date d'émission *")}>
            <input
              id="date_emission"
              type="date"
              required
              className={CHAMP}
              value={valeurs.date_emission}
              onChange={(e) => set("date_emission", e.target.value)}
            />
          </Champ>

          <Champ id="date_echeance" label={tt("Date d'échéance")}>
            <input
              id="date_echeance"
              type="date"
              className={CHAMP}
              value={valeurs.date_echeance}
              onChange={(e) => set("date_echeance", e.target.value)}
            />
          </Champ>

          <Champ id="conditions_paiement" label={tt("Conditions de paiement")}>
            <input
              id="conditions_paiement"
              className={CHAMP}
              value={valeurs.conditions_paiement}
              onChange={(e) => set("conditions_paiement", e.target.value)}
            />
          </Champ>

          <Champ id="devise" label={tt("Devise")}>
            <input
              id="devise"
              list="devises-courantes"
              className={CHAMP}
              placeholder={tt("Non détectée — saisissez un code (XOF, EUR, USD…)")}
              autoComplete="off"
              spellCheck={false}
              value={valeurs.devise}
              onChange={(e) => set("devise", e.target.value.toUpperCase())}
              aria-describedby="devise-aide"
            />
            <datalist id="devises-courantes">
              {DEVISES_COURANTES.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.libelle}
                </option>
              ))}
            </datalist>
            <p id="devise-aide" className="mt-1 text-xs text-ink-500">
              {valeurs.devise
                ? tt("Détectée sur le document ou saisie — corrigez si nécessaire.")
                : tt("Aucune devise détectée : saisissez-la, sinon le PDF n'en affichera aucune.")}
            </p>
          </Champ>

          <div className="sm:col-span-2">
            <Champ id="notes" label={tt("Notes")}>
              <textarea
                id="notes"
                rows={3}
                className={CHAMP}
                value={valeurs.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </Champ>
          </div>
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-ink-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-ink-900">{tt("Lignes de facturation")}</legend>
        <div className="mt-3">
          <TableauLignes
            lignes={valeurs.lignes}
            onChange={(lignes) => set("lignes", lignes)}
          />
        </div>
      </fieldset>

      {(erreur ?? erreurLocale) && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {erreur ?? erreurLocale}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
        >
          {enCours ? (
            <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDownIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {enCours ? tt("Génération du PDF…") : tt("Générer la facture PDF")}
        </button>
        <button
          type="button"
          onClick={onRetour}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />{tt("Reprendre une autre photo")}</button>
      </div>
    </form>
  );
}