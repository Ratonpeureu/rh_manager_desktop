import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Plus,
  Search,
  Trash2,
  Edit,
  Eye,
  X,
  Check,
  Loader2,
  Download,
  RefreshCw,
  Columns3,
  UserPlus,
  UserMinus,
  CheckCheck,
  ShieldCheck,
  ShieldX,
  ListChecks,
  Save,
  PackageOpen,
  CalendarDays,
  ChevronRight,
  Users,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { Panel, EmptyState } from '@/tools_rh/components/ui/panel'
import { Button } from '@/tools_rh/components/ui/custom-button'
import {
  Input,
  Select,
  Field,
  Textarea,
  Label,
} from '@/tools_rh/components/ui/form-elements'
import { cn } from '@/tools_rh/lib/utils'
import { getEmployes } from '@/lib/api_routes/emp_api'
import {
  distribCreerActivite,
  distribListerActivites,
  distribGetTableau,
  distribMettreAJourActivite,
  distribSupprimerActivite,
  distribAjouterColonne,
  distribSupprimerColonne,
  distribAjouterEmployes,
  distribRetirerEmploye,
  distribMettreAJourLigne,
  distribValiderLigne,
  distribValiderPlusieurs,
  distribTelechargerExcel,
  ActiviteDistribution,
  TableauDistribution,
  ColonneTableau,
  LigneTableau,
  ColonneConfigInput,
  TypeColonne,
  TypeActivite,
  StatutActivite,
  ChampAgentStandard,
} from '@/lib/api_distribution'
// ─────────────────────────────────────────────────────────────
//  Constantes & métadonnées d'affichage (alignées au backend)
// ─────────────────────────────────────────────────────────────
// STANDARD_FIELDS du backend (distribution_service.STANDARD_FIELDS)
const STANDARD_FIELDS: {
  code: ChampAgentStandard
  label: string
}[] = [
  {
    code: 'matricule',
    label: 'Matricule',
  },
  {
    code: 'nom',
    label: 'Nom',
  },
  {
    code: 'prenom',
    label: 'Prénom',
  },
  {
    code: 'poste',
    label: 'Poste',
  },
  {
    code: 'departement',
    label: 'Département',
  },
  {
    code: 'type_contrat',
    label: 'Type de contrat',
  },
  {
    code: 'telephone',
    label: 'Téléphone',
  },
  {
    code: 'email',
    label: 'Email',
  },
  {
    code: 'date_embauche',
    label: "Date d'embauche",
  },
  {
    code: 'date_naissance',
    label: 'Date de naissance',
  },
]
// TYPES_COLONNE_AUTORISES du backend
const TYPES_COLONNE: {
  value: TypeColonne
  label: string
}[] = [
  {
    value: 'text',
    label: 'Texte',
  },
  {
    value: 'number',
    label: 'Nombre',
  },
  {
    value: 'date',
    label: 'Date',
  },
  {
    value: 'boolean',
    label: 'Oui / Non',
  },
  {
    value: 'select',
    label: 'Liste déroulante',
  },
]
const TYPES_ACTIVITE: {
  value: TypeActivite
  label: string
}[] = [
  {
    value: 'prime',
    label: 'Prime',
  },
  {
    value: 'materiel',
    label: 'Matériel',
  },
  {
    value: 'avantage',
    label: 'Avantage',
  },
  {
    value: 'autre',
    label: 'Autre',
  },
]
// Statuts autorisés par mettre_a_jour_activite du backend
const STATUTS: {
  value: StatutActivite
  label: string
  class: string
}[] = [
  {
    value: 'brouillon',
    label: 'Brouillon',
    class: 'tag',
  },
  {
    value: 'en_cours',
    label: 'En cours',
    class: 'tag-accent',
  },
  {
    value: 'cloturee',
    label: 'Clôturée',
    class: 'tag-success',
  },
]
function statutMeta(statut: string) {
  return (
    STATUTS.find((s) => s.value === statut) || {
      value: statut,
      label: statut,
      class: 'tag',
    }
  )
}
function typeActiviteLabel(t: string) {
  return TYPES_ACTIVITE.find((x) => x.value === t)?.label || t
}
function formatDateStr(d?: string | null) {
  if (!d) return '—'
  const parsed = new Date(d)
  if (isNaN(parsed.getTime())) return d
  return parsed.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}
// ─────────────────────────────────────────────────────────────
//  Modal : Créer une activité (nom, description, type, date,
//  colonnes agent affichées, colonnes personnalisées initiales)
// ─────────────────────────────────────────────────────────────
interface CreateActiviteModalProps {
  onClose: () => void
  onCreated: (a: ActiviteDistribution) => void
}
function CreateActiviteModal({ onClose, onCreated }: CreateActiviteModalProps) {
  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')
  const [typeActivite, setTypeActivite] = useState<TypeActivite>('autre')
  const [dateActivite, setDateActivite] = useState('')
  const [colonnesAgent, setColonnesAgent] = useState<ChampAgentStandard[]>([
    'matricule',
    'nom',
    'prenom',
    'poste',
    'departement',
  ])
  const [colonnes, setColonnes] = useState<ColonneConfigInput[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toggleAgent = (code: ChampAgentStandard) => {
    setColonnesAgent((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    )
  }
  const addColonne = () => {
    setColonnes((prev) => [
      ...prev,
      {
        code: '',
        label: '',
        type: 'text',
        options: null,
        valeur_defaut: '',
        obligatoire: false,
        ordre: (prev.length + 1) * 10,
      },
    ])
  }
  const updateColonne = (idx: number, patch: Partial<ColonneConfigInput>) => {
    setColonnes((prev) =>
      prev.map((c, i) =>
        i === idx
          ? {
              ...c,
              ...patch,
            }
          : c,
      ),
    )
  }
  const removeColonne = (idx: number) => {
    setColonnes((prev) => prev.filter((_, i) => i !== idx))
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nom.trim()) return
    setSaving(true)
    setError(null)
    try {
      const colonnesConfig: ColonneConfigInput[] = colonnes
        .filter((c) => c.code.trim())
        .map((c) => ({
          code: c.code.trim(),
          label: c.label?.trim() || c.code.trim(),
          type: c.type || 'text',
          options:
            c.type === 'select'
              ? String((c as any).options || '')
                  .split(',')
                  .map((o: string) => o.trim())
                  .filter(Boolean)
              : null,
          valeur_defaut: c.valeur_defaut === '' ? null : c.valeur_defaut,
          obligatoire: !!c.obligatoire,
          ordre: c.ordre ?? 100,
        }))
      const created = await distribCreerActivite({
        nom: nom.trim(),
        description: description.trim(),
        type_activite: typeActivite,
        date_activite: dateActivite || null,
        colonnes_agent_affichees: colonnesAgent,
        colonnes_config: colonnesConfig,
      })
      onCreated(created)
      onClose()
    } catch (err: any) {
      setError(err?.message || "Erreur lors de la création de l'activité.")
    } finally {
      setSaving(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 z-10 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackageOpen className="h-5 w-5 text-accent-600" />
            <h2 className="font-serif text-xl text-ink-900">
              Nouvelle activité de distribution
            </h2>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <Field label="Nom de l'activité" required>
            <Input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="ex: Distribution primes de fin d'année"
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Type d'activité" required>
              <Select
                value={typeActivite}
                onChange={(e) =>
                  setTypeActivite(e.target.value as TypeActivite)
                }
              >
                {TYPES_ACTIVITE.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Date de l'activité">
              <Input
                type="date"
                value={dateActivite}
                onChange={(e) => setDateActivite(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Description">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description de l'activité…"
              className="min-h-[80px]"
            />
          </Field>

          {/* Colonnes agent affichées */}
          <div className="space-y-2">
            <Label>Colonnes agent affichées</Label>
            <div className="flex flex-wrap gap-2">
              {STANDARD_FIELDS.map((f) => {
                const active = colonnesAgent.includes(f.code)
                return (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => toggleAgent(f.code)}
                    className={cn(
                      'px-3 h-8 rounded-md text-sm font-medium border transition-colors inline-flex items-center gap-1.5',
                      active
                        ? 'bg-ink-900 text-white border-ink-900'
                        : 'bg-white text-ink-700 border-ink-200 hover:bg-ink-50',
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {f.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Colonnes personnalisées */}
          <div className="space-y-3 pt-2 border-t border-ink-100">
            <div className="flex items-center justify-between">
              <Label>Colonnes personnalisées</Label>
              <Button type="button" variant="outline" onClick={addColonne}>
                <Plus className="h-4 w-4" /> Ajouter une colonne
              </Button>
            </div>

            {colonnes.length === 0 ? (
              <p className="text-xs text-ink-500">
                Aucune colonne personnalisée. Vous pourrez aussi en ajouter plus
                tard.
              </p>
            ) : (
              <div className="space-y-3">
                {colonnes.map((c, idx) => (
                  <div
                    key={idx}
                    className="border border-ink-200 rounded-lg p-3 space-y-3 bg-ink-50/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink-500">
                        Colonne #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeColonne(idx)}
                        className="text-ink-400 hover:text-danger"
                        aria-label="Retirer la colonne"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Code" required>
                        <Input
                          value={c.code}
                          onChange={(e) =>
                            updateColonne(idx, {
                              code: e.target.value,
                            })
                          }
                          placeholder="ex: nbr_enfants"
                        />
                      </Field>
                      <Field label="Libellé">
                        <Input
                          value={c.label || ''}
                          onChange={(e) =>
                            updateColonne(idx, {
                              label: e.target.value,
                            })
                          }
                          placeholder="ex: Nombre d'enfants"
                        />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Type">
                        <Select
                          value={c.type}
                          onChange={(e) =>
                            updateColonne(idx, {
                              type: e.target.value as TypeColonne,
                            })
                          }
                        >
                          {TYPES_COLONNE.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Valeur par défaut">
                        <Input
                          value={(c.valeur_defaut as string) ?? ''}
                          onChange={(e) =>
                            updateColonne(idx, {
                              valeur_defaut: e.target.value,
                            })
                          }
                        />
                      </Field>
                    </div>
                    {c.type === 'select' && (
                      <Field label="Options" hint="Séparées par des virgules">
                        <Input
                          value={(c as any).options || ''}
                          onChange={(e) =>
                            updateColonne(idx, {
                              options: e.target.value as any,
                            })
                          }
                          placeholder="ex: Petit, Moyen, Grand"
                        />
                      </Field>
                    )}
                    <label className="flex items-center gap-2 text-sm text-ink-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.obligatoire}
                        onChange={(e) =>
                          updateColonne(idx, {
                            obligatoire: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
                      />
                      Obligatoire
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={saving || !nom.trim()}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Créer l'activité
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
// ─────────────────────────────────────────────────────────────
//  Modal : Éditer les métadonnées d'activité
//  (nom, description, type, date, statut, colonnes agent affichées)
// ─────────────────────────────────────────────────────────────
interface EditActiviteModalProps {
  activite: ActiviteDistribution
  onClose: () => void
  onSaved: (a: ActiviteDistribution) => void
}
function EditActiviteModal({
  activite,
  onClose,
  onSaved,
}: EditActiviteModalProps) {
  const [nom, setNom] = useState(activite.nom || '')
  const [description, setDescription] = useState(activite.description || '')
  const [typeActivite, setTypeActivite] = useState<TypeActivite>(
    activite.type_activite || 'autre',
  )
  const [dateActivite, setDateActivite] = useState(activite.date_activite || '')
  const [statut, setStatut] = useState<StatutActivite>(
    activite.statut || 'brouillon',
  )
  const [colonnesAgent, setColonnesAgent] = useState<ChampAgentStandard[]>(
    activite.colonnes_agent_affichees || [],
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toggleAgent = (code: ChampAgentStandard) => {
    setColonnesAgent((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    )
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const updated = await distribMettreAJourActivite(activite.id, {
        nom: nom.trim(),
        description: description.trim(),
        type_activite: typeActivite,
        date_activite: dateActivite || null,
        statut,
        colonnes_agent_affichees: colonnesAgent,
      })
      onSaved(updated)
      onClose()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la mise à jour.')
    } finally {
      setSaving(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 z-10 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <h2 className="font-serif text-xl text-ink-900">
            Modifier l'activité
          </h2>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <Field label="Nom de l'activité" required>
            <Input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
            />
          </Field>

          <div className="grid grid-cols-3 gap-4">
            <Field label="Type">
              <Select
                value={typeActivite}
                onChange={(e) =>
                  setTypeActivite(e.target.value as TypeActivite)
                }
              >
                {TYPES_ACTIVITE.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Date">
              <Input
                type="date"
                value={dateActivite}
                onChange={(e) => setDateActivite(e.target.value)}
              />
            </Field>
            <Field label="Statut">
              <Select
                value={statut}
                onChange={(e) => setStatut(e.target.value as StatutActivite)}
              >
                {STATUTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Description">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[80px]"
            />
          </Field>

          <div className="space-y-2">
            <Label>Colonnes agent affichées</Label>
            <div className="flex flex-wrap gap-2">
              {STANDARD_FIELDS.map((f) => {
                const active = colonnesAgent.includes(f.code)
                return (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => toggleAgent(f.code)}
                    className={cn(
                      'px-3 h-8 rounded-md text-sm font-medium border transition-colors inline-flex items-center gap-1.5',
                      active
                        ? 'bg-ink-900 text-white border-ink-900'
                        : 'bg-white text-ink-700 border-ink-200 hover:bg-ink-50',
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {f.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Enregistrer
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
// ─────────────────────────────────────────────────────────────
//  Modal : Gérer les colonnes personnalisées (ajout / suppression)
// ─────────────────────────────────────────────────────────────
interface ColonnesModalProps {
  activiteId: string
  tableau: TableauDistribution
  onClose: () => void
  onChanged: () => void
}
function ColonnesModal({
  activiteId,
  tableau,
  onClose,
  onChanged,
}: ColonnesModalProps) {
  const customCols = useMemo(
    () => tableau.colonnes.filter((c) => c.source === 'custom'),
    [tableau.colonnes],
  )
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  const [type, setType] = useState<TypeColonne>('text')
  const [options, setOptions] = useState('')
  const [valeurDefaut, setValeurDefaut] = useState('')
  const [obligatoire, setObligatoire] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removingCode, setRemovingCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return
    setAdding(true)
    setError(null)
    try {
      await distribAjouterColonne(activiteId, {
        code: code.trim(),
        label: label.trim() || code.trim(),
        type,
        options:
          type === 'select'
            ? options
                .split(',')
                .map((o) => o.trim())
                .filter(Boolean)
            : null,
        valeur_defaut: valeurDefaut === '' ? null : valeurDefaut,
        obligatoire,
      })
      setCode('')
      setLabel('')
      setType('text')
      setOptions('')
      setValeurDefaut('')
      setObligatoire(false)
      onChanged()
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'ajout de la colonne.")
    } finally {
      setAdding(false)
    }
  }
  const handleRemove = async (codeColonne: string) => {
    if (
      !confirm(
        `Supprimer la colonne « ${codeColonne} » ? Les valeurs saisies seront effacées.`,
      )
    )
      return
    setRemovingCode(codeColonne)
    setError(null)
    try {
      await distribSupprimerColonne(activiteId, codeColonne)
      onChanged()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la suppression de la colonne.')
    } finally {
      setRemovingCode(null)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 z-10 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Columns3 className="h-5 w-5 text-accent-600" />
            <h2 className="font-serif text-xl text-ink-900">
              Colonnes personnalisées
            </h2>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Colonnes existantes */}
          <div className="space-y-2">
            <Label>Colonnes existantes</Label>
            {customCols.length === 0 ? (
              <p className="text-xs text-ink-500">
                Aucune colonne personnalisée pour l'instant.
              </p>
            ) : (
              <div className="border border-ink-200 rounded-lg divide-y divide-ink-100">
                {customCols.map((c) => (
                  <div
                    key={c.code}
                    className="px-3 py-2.5 flex items-center gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink-900 truncate">
                        {c.label}
                      </p>
                      <p className="text-[11px] text-ink-500 font-mono">
                        {c.code} ·{' '}
                        {TYPES_COLONNE.find((t) => t.value === c.type)?.label ||
                          c.type}
                        {c.obligatoire ? ' · obligatoire' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(c.code)}
                      disabled={removingCode === c.code}
                      className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50"
                      title="Supprimer la colonne"
                    >
                      {removingCode === c.code ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ajout d'une colonne */}
          <form
            onSubmit={handleAdd}
            className="space-y-4 pt-2 border-t border-ink-100"
          >
            <Label>Ajouter une colonne</Label>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Code" required>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ex: nbr_enfants"
                />
              </Field>
              <Field label="Libellé">
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="ex: Nombre d'enfants"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Type">
                <Select
                  value={type}
                  onChange={(e) => setType(e.target.value as TypeColonne)}
                >
                  {TYPES_COLONNE.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Valeur par défaut">
                <Input
                  value={valeurDefaut}
                  onChange={(e) => setValeurDefaut(e.target.value)}
                />
              </Field>
            </div>
            {type === 'select' && (
              <Field label="Options" hint="Séparées par des virgules">
                <Input
                  value={options}
                  onChange={(e) => setOptions(e.target.value)}
                  placeholder="ex: Petit, Moyen, Grand"
                />
              </Field>
            )}
            <label className="flex items-center gap-2 text-sm text-ink-700 cursor-pointer">
              <input
                type="checkbox"
                checked={obligatoire}
                onChange={(e) => setObligatoire(e.target.checked)}
                className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
              />
              Obligatoire
            </label>
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="accent"
                disabled={adding || !code.trim()}
              >
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Ajouter la colonne
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  )
}
// ─────────────────────────────────────────────────────────────
//  Modal : Ajouter des employés à l'activité (sélection multiple)
// ─────────────────────────────────────────────────────────────
interface AddEmployesModalProps {
  activiteId: string
  dejaPresents: Set<string>
  onClose: () => void
  onAdded: () => void
}
function AddEmployesModal({
  activiteId,
  dejaPresents,
  onClose,
  onAdded,
}: AddEmployesModalProps) {
  const [employes, setEmployes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let cancel = false
    setLoading(true)
    getEmployes(true)
      .then((list) => {
        if (!cancel) setEmployes(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (!cancel) setEmployes([])
      })
      .finally(() => {
        if (!cancel) setLoading(false)
      })
    return () => {
      cancel = true
    }
  }, [])
  const disponibles = useMemo(
    () => employes.filter((e) => !dejaPresents.has(e.id)),
    [employes, dejaPresents],
  )
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return disponibles
    return disponibles.filter((e) =>
      `${e.prenom || ''} ${e.nom || ''} ${e.poste || ''} ${e.departement || ''} ${e.email || ''}`
        .toLowerCase()
        .includes(q),
    )
  }, [disponibles, search])
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((e) => selected.has(e.id))
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleAllFiltered = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allFilteredSelected) filtered.forEach((e) => next.delete(e.id))
      else filtered.forEach((e) => next.add(e.id))
      return next
    })
  }
  const handleAdd = async () => {
    if (selected.size === 0) return
    setSaving(true)
    setError(null)
    try {
      await distribAjouterEmployes(activiteId, Array.from(selected))
      onAdded()
      onClose()
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'ajout des employés.")
    } finally {
      setSaving(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-accent-600" />
            <h2 className="font-serif text-xl text-ink-900">
              Ajouter des employés
            </h2>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un employé (nom, poste, département…)"
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={toggleAllFiltered}
              className="tag hover:bg-ink-50"
            >
              <CheckCheck className="h-3 w-3" />
              {allFilteredSelected
                ? 'Tout désélectionner'
                : 'Tout sélectionner'}
              {search && filtered.length !== disponibles.length && (
                <span className="text-ink-500 ml-1">({filtered.length})</span>
              )}
            </button>
            {selected.size > 0 && (
              <span className="tag-accent">
                {selected.size} sélectionné{selected.size > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="border border-ink-200 rounded-lg max-h-[320px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-ink-500">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Chargement des
                employés…
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-10 text-center text-sm text-ink-500">
                {disponibles.length === 0
                  ? 'Tous les employés sont déjà dans cette activité.'
                  : 'Aucun employé pour cette recherche.'}
              </div>
            ) : (
              <div className="divide-y divide-ink-100">
                {filtered.map((e) => {
                  const checked = selected.has(e.id)
                  return (
                    <label
                      key={e.id}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors',
                        checked ? 'bg-accent-50/60' : 'hover:bg-ink-50',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(e.id)}
                        className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
                      />
                      <div
                        className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                        style={{
                          background:
                            'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                        }}
                      >
                        {(e.prenom?.[0] || '') + (e.nom?.[0] || '')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-ink-900 truncate">
                          {e.prenom} {e.nom}
                        </div>
                        <div className="text-[11px] text-ink-500 truncate">
                          {e.poste || '—'}
                          {e.departement ? ` · ${e.departement}` : ''}
                        </div>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-ink-200 px-6 py-4 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            Annuler
          </Button>
          <Button
            type="button"
            variant="accent"
            onClick={handleAdd}
            disabled={saving || selected.size === 0}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Ajouter{selected.size > 0 ? ` (${selected.size})` : ''}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
// ─────────────────────────────────────────────────────────────
//  Modal : Éditer une ligne (valeurs des colonnes custom + note)
// ─────────────────────────────────────────────────────────────
interface EditLigneModalProps {
  activiteId: string
  ligne: LigneTableau
  colonnes: ColonneTableau[]
  onClose: () => void
  onSaved: () => void
}
function EditLigneModal({
  activiteId,
  ligne,
  colonnes,
  onClose,
  onSaved,
}: EditLigneModalProps) {
  const customCols = useMemo(
    () => colonnes.filter((c) => c.source === 'custom'),
    [colonnes],
  )
  const [valeurs, setValeurs] = useState<Record<string, any>>(() => {
    const init: Record<string, any> = {}
    for (const c of customCols) init[c.code] = ligne.champs?.[c.code] ?? ''
    return init
  })
  const [note, setNote] = useState(ligne.note || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nomEmploye = useMemo(() => {
    const p = ligne.champs?.prenom || ''
    const n = ligne.champs?.nom || ''
    const full = `${p} ${n}`.trim()
    return full || ligne.employe_id
  }, [ligne])
  const setVal = (code: string, v: any) =>
    setValeurs((prev) => ({
      ...prev,
      [code]: v,
    }))
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await distribMettreAJourLigne(activiteId, ligne.employe_id, {
        valeurs,
        note,
      })
      onSaved()
      onClose()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la mise à jour de la ligne.')
    } finally {
      setSaving(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 z-10 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-serif text-xl text-ink-900 leading-tight">
              Modifier la ligne
            </h2>
            <p className="text-xs text-ink-500 truncate">{nomEmploye}</p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {customCols.length === 0 ? (
            <p className="text-sm text-ink-500">
              Aucune colonne personnalisée à renseigner. Vous pouvez ajouter une
              note.
            </p>
          ) : (
            customCols.map((c) => (
              <Field key={c.code} label={c.label} required={c.obligatoire}>
                {c.type === 'boolean' ? (
                  <Select
                    value={String(valeurs[c.code] ?? '')}
                    onChange={(e) => setVal(c.code, e.target.value === 'true')}
                  >
                    <option value="">—</option>
                    <option value="true">Oui</option>
                    <option value="false">Non</option>
                  </Select>
                ) : c.type === 'select' ? (
                  <Select
                    value={valeurs[c.code] ?? ''}
                    onChange={(e) => setVal(c.code, e.target.value)}
                  >
                    <option value="">—</option>
                    {(c.options || []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
                ) : c.type === 'number' ? (
                  <Input
                    type="number"
                    value={valeurs[c.code] ?? ''}
                    onChange={(e) => setVal(c.code, e.target.value)}
                  />
                ) : c.type === 'date' ? (
                  <Input
                    type="date"
                    value={valeurs[c.code] ?? ''}
                    onChange={(e) => setVal(c.code, e.target.value)}
                  />
                ) : (
                  <Input
                    value={valeurs[c.code] ?? ''}
                    onChange={(e) => setVal(c.code, e.target.value)}
                  />
                )}
              </Field>
            ))
          )}

          <Field label="Note">
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[80px]"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Enregistrer
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
// ─────────────────────────────────────────────────────────────
//  Vue détail d'une activité : tableau complet + toutes actions
// ─────────────────────────────────────────────────────────────
interface ActiviteDetailProps {
  activiteId: string
  onBack: () => void
  onDeleted: () => void
}
function ActiviteDetail({
  activiteId,
  onBack,
  onDeleted,
}: ActiviteDetailProps) {
  const [tableau, setTableau] = useState<TableauDistribution | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null) // employe_id en cours d'action
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [editModal, setEditModal] = useState(false)
  const [colonnesModal, setColonnesModal] = useState(false)
  const [addEmployesModal, setAddEmployesModal] = useState(false)
  const [editLigne, setEditLigne] = useState<LigneTableau | null>(null)
  const [exporting, setExporting] = useState(false)
  const [validatingLot, setValidatingLot] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const t = await distribGetTableau(activiteId)
      setTableau(t)
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du chargement du tableau.')
    } finally {
      setLoading(false)
    }
  }, [activiteId])
  useEffect(() => {
    load()
  }, [load])
  const dejaPresents = useMemo(
    () => new Set((tableau?.lignes || []).map((l) => l.employe_id)),
    [tableau],
  )
  const toggleRow = (id: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleAllRows = () => {
    if (!tableau) return
    setSelectedRows((prev) => {
      if (prev.size === tableau.lignes.length) return new Set()
      return new Set(tableau.lignes.map((l) => l.employe_id))
    })
  }
  const handleValiderLigne = async (employeId: string, valide: boolean) => {
    setBusy(employeId)
    try {
      await distribValiderLigne(activiteId, employeId, valide)
      await load()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la validation.')
    } finally {
      setBusy(null)
    }
  }
  const handleRetirer = async (employeId: string) => {
    if (!confirm("Retirer cet employé de l'activité ?")) return
    setBusy(employeId)
    try {
      await distribRetirerEmploye(activiteId, employeId)
      setSelectedRows((prev) => {
        const n = new Set(prev)
        n.delete(employeId)
        return n
      })
      await load()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du retrait.')
    } finally {
      setBusy(null)
    }
  }
  const handleValiderLot = async () => {
    if (selectedRows.size === 0) return
    setValidatingLot(true)
    try {
      await distribValiderPlusieurs(activiteId, Array.from(selectedRows))
      setSelectedRows(new Set())
      await load()
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la validation en lot.')
    } finally {
      setValidatingLot(false)
    }
  }
  const handleExport = async () => {
    if (!tableau) return
    setExporting(true)
    try {
      await distribTelechargerExcel(
        activiteId,
        `${tableau.activite.nom || 'distribution'}.xlsx`,
      )
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'export Excel.")
    } finally {
      setExporting(false)
    }
  }
  const handleDeleteActivite = async () => {
    if (
      !confirm('Supprimer définitivement cette activité et toutes ses lignes ?')
    )
      return
    try {
      await distribSupprimerActivite(activiteId)
      onDeleted()
    } catch (err: any) {
      setError(err?.message || "Erreur lors de la suppression de l'activité.")
    }
  }
  const renderCellValue = (col: ColonneTableau, value: any) => {
    if (value === null || value === undefined || value === '') return '—'
    if (col.type === 'boolean')
      return value === true || value === 'true' ? 'Oui' : 'Non'
    if (col.type === 'date') return formatDateStr(String(value))
    return String(value)
  }
  if (loading) {
    return (
      <Panel>
        <div className="flex items-center justify-center py-16 text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Chargement du
          tableau…
        </div>
      </Panel>
    )
  }
  if (error && !tableau) {
    return (
      <Panel>
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" onClick={onBack}>
            Retour à la liste
          </Button>
        </div>
      </Panel>
    )
  }
  if (!tableau) return null
  const { activite, colonnes, lignes, nb_employes, nb_valides } = tableau
  const st = statutMeta(activite.statut)
  return (
    <div className="space-y-6">
      {error && (
        <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* En-tête activité */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button
            onClick={onBack}
            title="Retour à la liste"
            className="mt-1 h-10 w-10 rounded-lg flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 border border-ink-200 bg-white transition-colors"
          >
            <ChevronRight className="h-4 w-4 rotate-180" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-serif text-3xl text-ink-900">
                {activite.nom}
              </h1>
              <span className={st.class}>{st.label}</span>
            </div>
            <p className="mt-1 text-sm text-ink-500">
              {typeActiviteLabel(activite.type_activite)}
              {activite.date_activite
                ? ` · ${formatDateStr(activite.date_activite)}`
                : ''}
              {` · ${nb_valides}/${nb_employes} validé${nb_valides > 1 ? 's' : ''}`}
            </p>
            {activite.description && (
              <p className="mt-1 text-sm text-ink-600 max-w-2xl">
                {activite.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={load}>
            <RefreshCw className="h-4 w-4" /> Rafraîchir
          </Button>
          <Button variant="outline" onClick={() => setColonnesModal(true)}>
            <Columns3 className="h-4 w-4" /> Colonnes
          </Button>
          <Button variant="outline" onClick={() => setEditModal(true)}>
            <Edit className="h-4 w-4" /> Modifier
          </Button>
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}{' '}
            Export Excel
          </Button>
          <Button variant="outline" onClick={handleDeleteActivite}>
            <Trash2 className="h-4 w-4" /> Supprimer
          </Button>
          <Button variant="accent" onClick={() => setAddEmployesModal(true)}>
            <UserPlus className="h-4 w-4" /> Ajouter des employés
          </Button>
        </div>
      </div>

      {/* Barre d'action lot */}
      {selectedRows.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-accent-50 border border-accent-200">
          <span className="text-sm font-medium text-ink-800">
            {selectedRows.size} ligne{selectedRows.size > 1 ? 's' : ''}{' '}
            sélectionnée{selectedRows.size > 1 ? 's' : ''}
          </span>
          <Button
            variant="accent"
            onClick={handleValiderLot}
            disabled={validatingLot}
          >
            {validatingLot ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCheck className="h-4 w-4" />
            )}
            Valider la sélection
          </Button>
          <button
            onClick={() => setSelectedRows(new Set())}
            className="text-xs text-ink-500 hover:text-ink-900 underline"
          >
            Effacer
          </button>
        </div>
      )}

      {/* Tableau */}
      {lignes.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Users}
            title="Aucun employé"
            description="Ajoutez des employés à cette activité pour commencer le suivi."
            action={
              <Button
                variant="accent"
                onClick={() => setAddEmployesModal(true)}
              >
                <UserPlus className="h-4 w-4" /> Ajouter des employés
              </Button>
            }
          />
        </Panel>
      ) : (
        <Panel className="overflow-x-auto p-0">
          <table className="table-base min-w-full">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={
                      selectedRows.size === lignes.length && lignes.length > 0
                    }
                    onChange={toggleAllRows}
                    className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
                  />
                </th>
                {colonnes.map((c) => (
                  <th key={`${c.source}-${c.code}`}>{c.label}</th>
                ))}
                <th>Statut</th>
                <th>Validé par</th>
                <th>Date validation</th>
                <th className="w-40"></th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => {
                const checked = selectedRows.has(l.employe_id)
                const isBusy = busy === l.employe_id
                return (
                  <tr
                    key={l.employe_id}
                    className={cn('group', checked && 'bg-accent-50/50')}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRow(l.employe_id)}
                        className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
                      />
                    </td>
                    {colonnes.map((c) => (
                      <td
                        key={`${l.employe_id}-${c.source}-${c.code}`}
                        className="text-ink-700"
                      >
                        {renderCellValue(c, l.champs?.[c.code])}
                      </td>
                    ))}
                    <td>
                      {l.valide ? (
                        <span className="tag-success">
                          <Check className="h-3 w-3 inline" /> Validé
                        </span>
                      ) : (
                        <span className="tag">Non validé</span>
                      )}
                    </td>
                    <td className="text-ink-600">{l.valide_par || '—'}</td>
                    <td className="text-ink-600 tabular-nums">
                      {l.date_validation
                        ? formatDateStr(l.date_validation)
                        : '—'}
                    </td>
                    <td>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {l.valide ? (
                          <button
                            onClick={() =>
                              handleValiderLigne(l.employe_id, false)
                            }
                            disabled={isBusy}
                            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-amber-700 hover:bg-amber-50"
                            title="Dévalider"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ShieldX className="h-4 w-4" />
                            )}
                          </button>
                        ) : (
                          <button
                            onClick={() =>
                              handleValiderLigne(l.employe_id, true)
                            }
                            disabled={isBusy}
                            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-emerald-700 hover:bg-emerald-50"
                            title="Valider"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setEditLigne(l)}
                          className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
                          title="Modifier la ligne"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleRetirer(l.employe_id)}
                          disabled={isBusy}
                          className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50"
                          title="Retirer de l'activité"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserMinus className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Panel>
      )}

      {/* Modales */}
      {editModal && (
        <EditActiviteModal
          activite={activite}
          onClose={() => setEditModal(false)}
          onSaved={() => {
            load()
          }}
        />
      )}
      {colonnesModal && (
        <ColonnesModal
          activiteId={activiteId}
          tableau={tableau}
          onClose={() => setColonnesModal(false)}
          onChanged={() => {
            load()
          }}
        />
      )}
      {addEmployesModal && (
        <AddEmployesModal
          activiteId={activiteId}
          dejaPresents={dejaPresents}
          onClose={() => setAddEmployesModal(false)}
          onAdded={() => {
            load()
          }}
        />
      )}
      {editLigne && (
        <EditLigneModal
          activiteId={activiteId}
          ligne={editLigne}
          colonnes={colonnes}
          onClose={() => setEditLigne(null)}
          onSaved={() => {
            load()
          }}
        />
      )}
    </div>
  )
}
// ─────────────────────────────────────────────────────────────
//  Page principale : liste des activités + navigation vers le détail
// ─────────────────────────────────────────────────────────────
interface SuiviDistributionProps {
  title?: string
  subtitle?: string
}
export default function SuiviDistribution({
  title,
  subtitle,
}: SuiviDistributionProps) {
  const [searchParams] = useSearchParams()
  const [activites, setActivites] = useState<ActiviteDistribution[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [createModal, setCreateModal] = useState(
    searchParams.get('new') === 'true',
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await distribListerActivites()
      setActivites(Array.isArray(list) ? list : [])
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du chargement des activités.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])
  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await load()
    } finally {
      setRefreshing(false)
    }
  }, [load])
  const filtered = useMemo(() => {
    let list = [...activites]
    if (statusFilter !== 'all')
      list = list.filter((a) => a.statut === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (a) =>
          (a.nom || '').toLowerCase().includes(q) ||
          (a.description || '').toLowerCase().includes(q) ||
          typeActiviteLabel(a.type_activite).toLowerCase().includes(q),
      )
    }
    return list
  }, [activites, statusFilter, search])
  // Vue détail
  if (selectedId) {
    return (
      <div className="tools-rh-scope">
        <div className="space-y-6 pb-12">
          <ActiviteDetail
            activiteId={selectedId}
            onBack={() => {
              setSelectedId(null)
              load()
            }}
            onDeleted={() => {
              setSelectedId(null)
              load()
            }}
          />
        </div>
      </div>
    )
  }
  const pageTitle = title || 'Suivi des distributions'
  const pageSubtitle =
    subtitle || `${filtered.length} activité${filtered.length > 1 ? 's' : ''}`
  return (
    <div className="tools-rh-scope">
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <Link
              to="/app/outils"
              relative="path"
              title="Retour au tableau de bord"
              className="mt-1 h-10 w-10 rounded-lg flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 border border-ink-200 bg-white transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-ink-900">{pageTitle}</h1>
              <p className="mt-1 text-sm text-ink-500">
                {loading ? 'Chargement…' : pageSubtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw
                className={cn('h-4 w-4', refreshing && 'animate-spin')}
              />{' '}
              Rafraîchir
            </Button>
            <Button variant="accent" onClick={() => setCreateModal(true)}>
              <Plus className="h-4 w-4" /> Nouvelle activité
            </Button>
          </div>
        </div>

        {error && (
          <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une activité…"
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">Tous les statuts</option>
            {STATUTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        {/* Liste */}
        {loading ? (
          <Panel>
            <div className="flex items-center justify-center py-16 text-ink-500">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Chargement des
              activités…
            </div>
          </Panel>
        ) : filtered.length === 0 ? (
          <Panel>
            <EmptyState
              icon={PackageOpen}
              title="Aucune activité de distribution"
              description="Créez votre première activité pour suivre une distribution (primes, matériel, avantages…)."
              action={
                <Button variant="accent" onClick={() => setCreateModal(true)}>
                  <Plus className="h-4 w-4" /> Nouvelle activité
                </Button>
              }
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((a) => {
              const st = statutMeta(a.statut)
              const nb = a.nb_employes ?? 0
              const nbV = a.nb_valides ?? 0
              const pct = nb > 0 ? Math.round((nbV / nb) * 100) : 0
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className="panel panel-hover p-5 text-left group flex flex-col"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center text-white shadow-flat"
                      style={{
                        background:
                          'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                      }}
                    >
                      <ListChecks className="w-5 h-5" />
                    </div>
                    <span className={st.class}>{st.label}</span>
                  </div>
                  <h3 className="font-semibold text-ink-900 truncate mb-1">
                    {a.nom}
                  </h3>
                  <p className="text-xs text-ink-500 mb-3 flex items-center gap-1.5">
                    {typeActiviteLabel(a.type_activite)}
                    {a.date_activite && (
                      <>
                        <span>·</span>
                        <CalendarDays className="h-3 w-3" />
                        {formatDateStr(a.date_activite)}
                      </>
                    )}
                  </p>
                  {a.description && (
                    <p className="text-xs text-ink-500 line-clamp-2 mb-3">
                      {a.description}
                    </p>
                  )}
                  <div className="mt-auto pt-3 border-t border-ink-100 space-y-2">
                    <div className="flex items-center justify-between text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> {nb} employé
                        {nb > 1 ? 's' : ''}
                      </span>
                      <span className="tabular-nums">
                        {nbV}/{nb} validé{nbV > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-ink-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-500 transition-all"
                        style={{
                          width: `${pct}%`,
                        }}
                      />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {createModal && (
          <CreateActiviteModal
            onClose={() => setCreateModal(false)}
            onCreated={(a) => {
              load()
              setSelectedId(a.id)
            }}
          />
        )}
      </div>
    </div>
  )
}
