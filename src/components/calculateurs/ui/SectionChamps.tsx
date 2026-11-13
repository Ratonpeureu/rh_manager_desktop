import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface SectionChampsProps {
  titre: string;
  children: React.ReactNode;
  /** Section repliable pour les champs secondaires. */
  repliable?: boolean;
  ouvertParDefaut?: boolean;
}

export function SectionChamps({
  titre,
  children,
  repliable = false,
  ouvertParDefaut = true
}: SectionChampsProps) {
  const [ouvert, setOuvert] = useState(repliable ? ouvertParDefaut : true);

  if (!repliable) {
    return (
      <fieldset className="border-t border-ink-200 pt-5">
        <legend className="label-micro">{titre}</legend>
        <div className="mt-3 space-y-5">{children}</div>
      </fieldset>);

  }

  return (
    <fieldset className="border-t border-ink-200 pt-5">
      <button
        type="button"
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        className="flex w-full items-center justify-between gap-3 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2">
        
        <span className="label-micro">{titre}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-ink-400 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          ouvert ? "rotate-180" : "rotate-0"}`
          } />
        
      </button>
      {ouvert && <div className="mt-4 space-y-5">{children}</div>}
    </fieldset>);

}