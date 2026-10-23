import React, { useId } from "react";

interface ToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  aide?: string;
  disabled?: boolean;
}

export function ToggleField({
  label,
  checked,
  onChange,
  aide,
  disabled = false
}: ToggleFieldProps) {
  const id = useId();

  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <div className="flex items-start justify-between gap-4">
        <label htmlFor={id} className="text-sm font-semibold text-ink-800">
          {label}
        </label>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
          checked ? "bg-accent-600" : "bg-ink-200"}`
          }>
          
          <span
            aria-hidden="true"
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"}`
            } />
          
        </button>
      </div>
      {aide && <p className="mt-1 max-w-prose text-xs text-ink-500">{aide}</p>}
    </div>);

}