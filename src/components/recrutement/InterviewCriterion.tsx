import React, { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import type {
  CritereEntretien,
  ReponseCritereEntretien } from
"@/lib/scoring_rank_api";
import { Input, Textarea } from "@/components/ui/Field";
import { tt } from '@/i18n/translate';

export function InterviewCriterion({
  critere,
  answer,
  saving,
  disabled,
  onChange






}: {critere: CritereEntretien;answer?: ReponseCritereEntretien;saving: boolean;disabled: boolean;onChange: (answer: ReponseCritereEntretien) => void;}) {
  const storedText = typeof answer?.valeur === "string" ? answer.valeur : "";
  const storedComment = answer?.commentaire ?? "";
  const [textDraft, setTextDraft] = useState(storedText);
  const [commentDraft, setCommentDraft] = useState(storedComment);

  useEffect(() => setTextDraft(storedText), [storedText]);
  useEffect(() => setCommentDraft(storedComment), [storedComment]);

  const answered =
  answer?.valeur !== undefined && answer?.valeur !== null && answer?.valeur !== "";

  return (
    <section className="border-b border-ink-150 py-5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            {critere.libelle}
            {answered &&
            <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} aria-label={tt("Répondu")} />
            }
          </p>
          {critere.description &&
          <p className="mt-1 text-xs leading-relaxed text-ink-500">{critere.description}</p>
          }
        </div>
        {saving && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-700" />}
      </div>

      {critere.type === "note_5" &&
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={critere.libelle}>
          {[1, 2, 3, 4, 5].map((score) => {
          const active = Number(answer?.valeur) === score;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange({ valeur: score })}
              className={`flex h-9 w-9 items-center justify-center rounded-md border font-mono text-sm font-semibold transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50 ${
              active ?
              "border-accent-600 bg-accent-400 text-ink-900" :
              "border-ink-300 bg-white text-ink-600 hover:border-accent-400 hover:bg-accent-50"}`
              }>
              
                {score}
              </button>);

        })}
        </div>
      }

      {critere.type === "oui_non" &&
      <div className="mt-3 flex gap-2" role="radiogroup" aria-label={critere.libelle}>
          {[
        { value: true, label: tt("Oui"), activeClass: "border-emerald-400 bg-emerald-50 text-emerald-800" },
        { value: false, label: tt("Non"), activeClass: "border-rose-400 bg-rose-50 text-rose-800" }].
        map((option) => {
          const active = answer?.valeur === option.value;
          return (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange({ valeur: option.value })}
              className={`h-9 rounded-md border px-5 text-sm font-semibold transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50 ${
              active ? option.activeClass : "border-ink-300 bg-white text-ink-600 hover:bg-ink-50"}`
              }>
              
                {option.label}
              </button>);

        })}
        </div>
      }

      {critere.type === "texte_libre" &&
      <Textarea
        value={textDraft}
        disabled={disabled}
        onChange={(event) => setTextDraft(event.target.value)}
        onBlur={() => {
          if (textDraft !== storedText) onChange({ valeur: textDraft });
        }}
        placeholder={tt("Réponse libre… (enregistrée en quittant le champ)")}
        className="mt-3 min-h-[90px]" />

      }

      <Input
        value={commentDraft}
        disabled={disabled}
        onChange={(event) => setCommentDraft(event.target.value)}
        onBlur={() => {
          if (commentDraft !== storedComment) {
            onChange({ ...answer, commentaire: commentDraft });
          }
        }}
        placeholder={tt("Commentaire facultatif…")}
        className="mt-3 bg-ink-50 text-xs" />
      
    </section>);

}