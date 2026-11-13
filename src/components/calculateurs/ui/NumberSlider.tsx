import React, { useId } from "react";
import { formatNombre } from "../formatCalcul";
import { tt } from '@/i18n/translate';

interface NumberSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Unité affichée à droite de la valeur (ex. "FCFA", "%", "ans"). */
  unite?: string;
  aide?: string;
  disabled?: boolean;
  /** Autorise la saisie exacte à côté du curseur. */
  saisieExacte?: boolean;
}

export function NumberSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unite,
  aide,
  disabled = false,
  saisieExacte = true
}: NumberSliderProps) {
  const id = useId();
  const borne = (v: number) => Math.min(Math.max(v, min), max);
  const progression = max > min ? (value - min) / (max - min) * 100 : 0;

  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <div className="flex items-end justify-between gap-3">
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-wider text-ink-500">
          
          {label}
        </label>
        <div className="flex items-baseline gap-1.5 shrink-0">
          {saisieExacte ?
          <input
            type="number"
            inputMode="decimal"
            value={value}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label={tt("{{label}} — saisie exacte", { label })}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              onChange(Number.isNaN(v) ? min : borne(v));
            }}
            className="w-28 rounded-lg border border-ink-200 bg-white px-2 py-1 text-end text-sm font-bold tabular-nums text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500" /> :


          <span className="text-sm font-bold tabular-nums text-ink-900">
              {formatNombre(value)}
            </span>
          }
          {unite &&
          <span className="text-[11px] font-semibold text-ink-500">
              {unite}
            </span>
          }
        </div>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(borne(parseFloat(e.target.value)))}
        className="mt-2 h-1.5 w-full cursor-pointer rounded-full bg-ink-200 accent-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
        aria-valuetext={`${formatNombre(value)}${unite ? ` ${unite}` : ""}`} />
      

      <div
        aria-hidden="true"
        className="mt-1.5 h-0.5 w-full overflow-hidden rounded-full bg-ink-100">
        
        <div
          className="h-full bg-accent-500 transition-[width] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ width: `${progression}%` }} />
        
      </div>

      <div className="mt-1 flex items-center justify-between text-[10px] font-semibold tabular-nums text-ink-400">
        <span>{formatNombre(min)}</span>
        <span>{formatNombre(max)}</span>
      </div>

      {aide && <p className="mt-1 text-xs text-ink-500">{aide}</p>}
    </div>);

}