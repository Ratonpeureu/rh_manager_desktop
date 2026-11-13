import React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import {
  CATEGORY_IA_OPTIONS,
  DECISION_OPTIONS,
  VERDICT_OPTIONS,
  type ConditionMode,
  type RegleForm } from
"./automationConfig";
import { tt } from '@/i18n/translate';

const MODES: Array<{value: Exclude<ConditionMode, "backend">;title: string;description: string;}> = [
{ value: "aucune", title: tt("Toujours"), description: tt("À chaque déclenchement.") },
{ value: "verdict", title: tt("Selon le score"), description: tt("Ex. profil faible ou inadéquat.") },
{ value: "decision_rh", title: tt("Selon la décision RH"), description: tt("Ex. recruter ou refuser.") },
{ value: "categorie_ia", title: tt("Selon le message candidat"), description: tt("Après classification d’un message.") }];


export function AutomationConditionPicker({
  form,
  onModeChange,
  onToggleValue,
  onDecisionChange





}: {form: RegleForm;onModeChange: (mode: ConditionMode) => void;onToggleValue: (value: string) => void;onDecisionChange: (value: string) => void;}) {
  if (form.conditionMode === "backend") {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
        <p className="text-sm font-semibold text-amber-900">{tt("Conditions déjà définies")}{" "}</p>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">{tt("Cette règle contient des conditions dont la structure n’est pas documentée par l’API. Elles sont conservées exactement telles quelles tant que vous n’en choisissez pas une autre.")}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => onModeChange("aucune")}>{tt("Retirer les conditions")}</Button>
      </div>);

  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={tt("Condition d’envoi")}>
        {MODES.map((mode) => {
          const active = form.conditionMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onModeChange(mode.value)}
              className={`flex items-start gap-3 rounded-md border p-3 text-start transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
              active ? "border-accent-500 bg-accent-50" : "border-ink-200 bg-white hover:bg-ink-50"}`
              }>
              
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                active ? "border-accent-600 bg-accent-400" : "border-ink-300 bg-white"}`
                }>
                
                {active && <span className="h-1.5 w-1.5 rounded-full bg-ink-900" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{mode.title}</span>
                <span className="block text-xs text-ink-500">{mode.description}</span>
              </span>
            </button>);

        })}
      </div>

      {form.conditionMode === "verdict" &&
      <ValueSelector
        title={tt("Profils concernés")}
        options={VERDICT_OPTIONS}
        values={form.conditionValues}
        onToggle={onToggleValue} />

      }

      {form.conditionMode === "decision_rh" &&
      <Field label={tt("Décision RH concernée")}>
          <Select value={form.conditionValues[0] ?? ""} onChange={(event) => onDecisionChange(event.target.value)}>
            <option value="">{tt("Sélectionner une décision")}</option>
            {DECISION_OPTIONS.map((option) =>
          <option key={option.value} value={option.value}>
                {option.label}
              </option>
          )}
          </Select>
        </Field>
      }

      {form.conditionMode === "categorie_ia" &&
      <ValueSelector
        title={tt("Types de messages concernés")}
        options={CATEGORY_IA_OPTIONS}
        values={form.conditionValues}
        onToggle={onToggleValue} />

      }
    </div>);

}

function ValueSelector({
  title,
  options,
  values,
  onToggle





}: {title: string;options: ReadonlyArray<{value: string;label: string;}>;values: string[];onToggle: (value: string) => void;}) {
  return (
    <div>
      <p className="label-base">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.value)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
              active ?
              "border-accent-500 bg-accent-50 text-ink-900" :
              "border-ink-200 bg-white text-ink-600 hover:border-ink-300"}`
              }>
              
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                active ? "border-accent-600 bg-accent-400 text-ink-900" : "border-ink-300 bg-white"}`
                }>
                
                {active && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              {option.label}
            </button>);

        })}
      </div>
    </div>);

}