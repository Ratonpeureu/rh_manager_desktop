import React, { useId } from "react";
import { AlertTriangle } from "lucide-react";
import type { ChampOption } from "@/lib/calculator_api";
import { tt } from '@/i18n/translate';

interface OptionSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ChampOption[];
  chargement?: boolean;
  erreur?: string | null;
  /** Option vide en tête de liste (champ facultatif ou cascade non résolue). */
  placeholder?: string;
  aide?: string;
  disabled?: boolean;
  required?: boolean;
}

export function OptionSelect({
  label,
  value,
  onChange,
  options,
  chargement = false,
  erreur = null,
  placeholder,
  aide,
  disabled = false,
  required = false
}: OptionSelectProps) {
  const id = useId();
  const inactif = disabled || chargement || !!erreur;

  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <label
        htmlFor={id}
        className="text-xs font-semibold uppercase tracking-wider text-ink-500">
        
        {label}
        {required && <span className="text-accent-600"> *</span>}
      </label>

      <select
        id={id}
        value={value}
        required={required}
        disabled={inactif}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:bg-ink-50">
        
        {(placeholder || !value) &&
        <option value="">
            {chargement ? tt("Chargement…") : placeholder || tt("Sélectionner")}
          </option>
        }
        {options.map((o) =>
        <option key={o.id} value={o.id}>
            {o.label}
          </option>
        )}
      </select>

      {erreur &&
      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-rose-600">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          {erreur}
        </p>
      }
      {aide && !erreur && <p className="mt-1 text-xs text-ink-500">{aide}</p>}
    </div>);

}