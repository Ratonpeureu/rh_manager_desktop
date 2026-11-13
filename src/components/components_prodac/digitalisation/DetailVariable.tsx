import React, { useEffect, useState } from 'react'
import { X, Save, Tag, Hash } from 'lucide-react'
import { Button } from '../ui/Button'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { TemplateVariable } from '@/lib/api/templating_contrat_api'
import { Employe } from '@/lib/type'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

const GROUPES = [
  'employeur',
  'employe',
  'contrat',
  'remuneration',
  'periode_essai',
  'signature',
  'autre',
]
const TYPES = ['text', 'number', 'date', 'select']
/* ── Champs de formulaire partagés (édition d'une variable) ── */
export function VariableFormFields({
  variable,
  onChange,
}: {
  variable: TemplateVariable
  onChange: (next: TemplateVariable) => void
}) {
  const set = (patch: Partial<TemplateVariable>) =>
    onChange({
      ...variable,
      ...patch,
    })
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={tt("Libellé")}>
          <Input
            value={variable.label ?? ''}
            onChange={(e) =>
              set({
                label: e.target.value,
              })
            }
          />
        </Field>
        <Field label={tt("Groupe")}>
          <Select
            value={variable.groupe ?? ''}
            onChange={(e) =>
              set({
                groupe: e.target.value,
              })
            }
          >
            <option value="">{tt("— aucun —")}</option>
            {GROUPES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label={tt("Description (front)")}>
        <Textarea
          rows={2}
          value={variable.description_front ?? ''}
          onChange={(e) =>
            set({
              description_front: e.target.value,
            })
          }
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={tt("Type")}>
          <Select
            value={variable.type ?? 'text'}
            onChange={(e) =>
              set({
                type: e.target.value,
              })
            }
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={tt("Mapping des Données")} hint={tt("Lecture seule côté RH")}>
          <Input
            value={variable.source_mapping ?? ''}
            onChange={(e) =>
              set({
                source_mapping: e.target.value,
              })
            }
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={tt("Valeur par défaut")}>
          <Input
            value={variable.valeur_defaut ?? ''}
            onChange={(e) =>
              set({
                valeur_defaut: e.target.value,
              })
            }
          />
        </Field>
        <Field label={tt("Format date")} hint={tt("ex : %d/%m/%Y")}>
          <Input
            value={variable.format_date ?? ''}
            onChange={(e) =>
              set({
                format_date: e.target.value || null,
              })
            }
          />
        </Field>
      </div>

      <Field
        label={tt("Options (séparées par des virgules)")}
        hint={tt("Pour les variables de type select")}
      >
        <Input
          value={(variable.options ?? []).join(', ')}
          onChange={(e) =>
            set({
              options: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={tt("Astuce RH")}>
          <Input
            value={variable.hint_rh ?? ''}
            onChange={(e) =>
              set({
                hint_rh: e.target.value,
              })
            }
          />
        </Field>
        <Field label={tt("Ordre d'affichage")}>
          <Input
            type="number"
            value={variable.ordre_affichage ?? ''}
            onChange={(e) =>
              set({
                ordre_affichage:
                  e.target.value === '' ? undefined : Number(e.target.value),
              })
            }
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-4 pt-1">
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input
            type="checkbox"
            className="accent-accent-500"
            checked={!!variable.obligatoire}
            onChange={(e) =>
              set({
                obligatoire: e.target.checked,
              })
            }
          />{tt("Obligatoire")}</label>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input
            type="checkbox"
            className="accent-accent-500"
            checked={!!variable.sensible}
            onChange={(e) =>
              set({
                sensible: e.target.checked,
              })
            }
          />{tt("Sensible")}</label>
      </div>
    </div>
  )
}
/* ── Modal complet d'édition d'une variable ── */
export function VariableEditor({
  variable,
  busy,
  onClose,
  onSave,
}: {
  variable: TemplateVariable
  busy: boolean
  onClose: () => void
  onSave: (v: TemplateVariable) => void
}) {
  const [draft, setDraft] = useState<TemplateVariable>(variable)
  useEffect(() => setDraft(variable), [variable])
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink-900/30"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className="panel relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-paper shadow-raise-lg"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-ink-200 bg-paper/95 backdrop-blur px-5 py-4">
          <div className="min-w-0">
            <div className="label-micro">{tt("Éditer la variable")}</div>
            <div className="font-mono text-sm text-ink-700 truncate">
              {variable.placeholder}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={tt("Fermer")}
          >
            <X size={16} />
          </Button>
        </div>

        <div className="px-5 py-4">
          <VariableFormFields variable={draft} onChange={setDraft} />
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-ink-200 bg-paper/95 backdrop-blur px-5 py-3">
          <Button variant="ghost" size="md" onClick={onClose}>{tt("Annuler")}</Button>
          <Button
            variant="accent"
            size="md"
            loading={busy}
            onClick={() => onSave(draft)}
          >
            <Save size={14} />{" "}{tt("Enregistrer")}</Button>
        </div>
      </div>
    </div>
  )
}
/* ── Popover / carte de détail d'une variable (clic sur un jeton) ── */
export function DetailVariable({
  templateId,
  variable,
  employes,
  agentId,
  onAgentChange,
  override,
  onOverrideChange,
  busy,
  onClose,
  onSave,
}: {
  templateId: string
  variable: TemplateVariable
  employes: Employe[]
  agentId: string
  onAgentChange: (id: string) => void
  override: string
  onOverrideChange: (val: string) => void
  busy: boolean
  onClose: () => void
  onSave: (v: TemplateVariable) => void
}) {
  const [draft, setDraft] = useState<TemplateVariable>(variable)
  useEffect(() => setDraft(variable), [variable])
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-end p-4 sm:p-6">
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="false"
        className="panel relative z-10 mt-16 w-full max-w-md max-h-[80vh] overflow-y-auto bg-paper shadow-raise-lg"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[11px] bg-ink-100 border border-ink-200 rounded px-1.5 py-0.5 text-ink-700">
                {variable.placeholder}
              </span>
              {variable.type && <span className="tag">{variable.type}</span>}
              {variable.obligatoire && (
                <span className="tag !text-accent-700 !border-accent-300 !bg-accent-50">
                  obligatoire
                </span>
              )}
            </div>
            <div className="mt-1.5 font-medium text-ink-900">
              {variable.label || '—'}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={tt("Fermer")}
          >
            <X size={16} />
          </Button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {variable.description_front && (
            <p className="text-sm text-ink-600">{variable.description_front}</p>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-500">
            {variable.groupe && (
              <span className="inline-flex items-center gap-1">
                <Tag size={11} /> {variable.groupe}
              </span>
            )}
            {variable.source_mapping && (
              <span className="inline-flex items-center gap-1">
                <Hash size={11} /> {variable.source_mapping}
              </span>
            )}
          </div>

          {/* Aperçu / override pour un employé donné */}
          <div className="border-t border-ink-200 pt-4 space-y-3">
            <Field label={tt("Employé")} hint={tt("Pour tester la valeur résolue")}>
              <Select
                value={agentId}
                onChange={(e) => onAgentChange(e.target.value)}
              >
                <option value="">{tt("— Sans employé —")}</option>
                {employes.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {e.prenom} {e.nom} · {e.id}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={tt("Valeur forcée (override)")} hint={variable.placeholder}>
              {variable.options?.length ? (
                <Select
                  value={override}
                  onChange={(e) => onOverrideChange(e.target.value)}
                >
                  <option value="">{tt("— défaut —")}</option>
                  {variable.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  value={override}
                  placeholder={variable.valeur_defaut ?? ''}
                  onChange={(e) => onOverrideChange(e.target.value)}
                />
              )}
            </Field>
          </div>

          {/* Édition rapide de la variable */}
          <details className="border-t border-ink-200 pt-4">
            <summary className="cursor-pointer text-sm font-medium text-ink-700">{tt("Modifier la variable")}</summary>
            <div className="mt-3">
              <VariableFormFields variable={draft} onChange={setDraft} />
            </div>
          </details>
        </div>

        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-ink-200 bg-paper/95 backdrop-blur px-5 py-3">
          <Button variant="ghost" size="md" onClick={onClose}>{tt("Fermer")}</Button>
          <Button
            variant="accent"
            size="md"
            loading={busy}
            onClick={() => onSave(draft)}
          >
            <Save size={14} />{" "}{tt("Enregistrer")}</Button>
        </div>
      </div>
    </div>
  )
}
