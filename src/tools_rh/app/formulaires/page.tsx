import { useState, useCallback, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Edit, Trash2, Eye, X, Check,
  ClipboardList, Users, Calendar, ChevronDown, ChevronUp, Send,
  Mail, Link2, Loader2, Copy, BarChart3, Sparkles, Smile, Gauge,
  TrendingUp, TrendingDown, Minus, Search, UserCheck, LayoutDashboard,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import { useStore, CustomForm, FormField } from '@/tools_rh/lib/store'
import { FormTemplate, FormTemplateKey, FormReport, FormFieldReport } from '@/lib/api'
import { rhEmailsContacts, RhContact } from '@/lib/api_routes/email_api'
import { Panel, EmptyState } from '@/tools_rh/components/ui/panel'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { Input, Select, Field, Textarea, Label } from '@/tools_rh/components/ui/form-elements'
import { cn } from '@/tools_rh/lib/utils'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const FIELD_TYPES = [
  { value: 'text',     label: tt("Texte court") },
  { value: 'textarea', label: tt("Texte long") },
  { value: 'number',   label: tt("Nombre") },
  { value: 'date',     label: tt("Date") },
  { value: 'email',    label: tt("Email") },
  { value: 'phone',    label: tt("Téléphone") },
  { value: 'select',   label: tt("Liste déroulante") },
  { value: 'checkbox', label: tt("Case à cocher") },
  { value: 'mood',     label: tt("Humeur (😀 → 😞)") },
  { value: 'scale',    label: tt("Échelle numérique (1–5)") },
]

const MOOD_OPTIONS = ['Très bien', 'Bien', 'Moyen', 'Mal', 'Très mal']
const MOOD_EMOJI: Record<string, string> = {
  'Très bien': '😀', 'Bien': '🙂', 'Moyen': '😐', 'Mal': '🙁', 'Très mal': '😞',
}
const MOOD_COLOR: Record<string, string> = {
  'Très bien': '#22c55e', 'Bien': '#86efac', 'Moyen': '#facc15',
  'Mal': '#f97316', 'Très mal': '#ef4444',
}

const TEMPLATE_META: Record<FormTemplateKey, { icon: any; gradient: string }> = {
  mood:    { icon: Smile,         gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)' },
  scale:   { icon: Gauge,         gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)' },
  nps:     { icon: BarChart3,     gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)' },
  classic: { icon: ClipboardList, gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' },
}

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString(appLocale(), { day: '2-digit', month: 'short', year: 'numeric' })
}

// ─────────────────────────────────────────────────────────────
//  Template Picker
// ─────────────────────────────────────────────────────────────
interface TemplatePickerProps {
  templates: FormTemplate[]
  loading: boolean
  onClose: () => void
  onPick: (key: FormTemplateKey) => Promise<void>
  onBlank: () => void
}
function TemplatePicker({ templates, loading, onClose, onPick, onBlank }: TemplatePickerProps) {
  const [creating, setCreating] = useState<FormTemplateKey | null>(null)
  const handlePick = async (key: FormTemplateKey) => {
    setCreating(key)
    try { await onPick(key) } finally { setCreating(null) }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="font-serif text-xl text-ink-900">{tt("Nouveau formulaire")}</h2>
            <p className="text-sm text-ink-500 mt-1">{tt("Choisissez un modèle ou partez d'une page blanche")}</p>
          </div>
          <button onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-ink-500">
              <Loader2 className="h-5 w-5 animate-spin me-2" />{tt("Chargement des modèles…")}</div>
          ) : (
            <>
              {templates.map((tpl) => {
                const meta = TEMPLATE_META[tpl.key as FormTemplateKey] || TEMPLATE_META.classic
                const Icon = meta.icon
                const isCreating = creating === tpl.key
                return (
                  <button key={tpl.key} type="button" disabled={!!creating}
                    onClick={() => tpl.key === 'classic' ? onBlank() : handlePick(tpl.key as FormTemplateKey)}
                    className="w-full text-start border border-ink-200 rounded-lg p-4 bg-white hover:border-ink-300 hover:shadow-flat transition-all disabled:opacity-50 group">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ background: meta.gradient }}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-ink-900">{tpl.name}</h3>
                          {tpl.is_anonymous && <span className="tag-accent text-[10px]">{tt("Anonyme")}</span>}
                          <span className="tag text-[10px]">{tpl.fields_count} champs</span>
                        </div>
                        <p className="text-sm text-ink-500">{tpl.description}</p>
                      </div>
                      <div className="text-ink-300 group-hover:text-accent-600 transition-colors">
                        {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : <ChevronDown className="h-5 w-5 -rotate-90" />}
                      </div>
                    </div>
                  </button>
                )
              })}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Form Builder (inchangé)
// ─────────────────────────────────────────────────────────────
interface FormBuilderProps {
  form?: CustomForm | null
  onClose: () => void
  onSave: (data: { name: string; description: string; fields: FormField[] }) => Promise<void> | void
}
function FormBuilder({ form, onClose, onSave }: FormBuilderProps) {
  const [name, setName] = useState(form?.name || '')
  const [description, setDescription] = useState(form?.description || '')
  const [fields, setFields] = useState<FormField[]>(form?.fields || [])
  const [saving, setSaving] = useState(false)

  const addField = () => {
    setFields([...fields, { id: `field-${Date.now()}`, type: 'text', label: '', required: false, placeholder: '' }])
  }
  const updateField = (id: string, updates: Partial<FormField>) => {
    setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f))
  }
  const removeField = (id: string) => setFields(fields.filter(f => f.id !== id))
  const moveField = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === fields.length - 1)) return
    const newFields = [...fields]
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    ;[newFields[index], newFields[targetIndex]] = [newFields[targetIndex], newFields[index]]
    setFields(newFields)
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || fields.length === 0) return
    setSaving(true)
    try { await onSave({ name, description, fields }) } finally { setSaving(false) }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="font-serif text-xl text-ink-900">
            {form ? tt("Modifier le formulaire") : tt("Nouveau formulaire")}
          </h2>
          <button onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label={tt("Nom du formulaire")} required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={tt("ex: Demande de congés")} required />
            </Field>
            <Field label={tt("Description")}>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={tt("Description courte")} />
            </Field>
          </div>
          <div className="divider-y" />
          <div>
            <div className="flex items-center justify-between mb-4">
              <Label>{tt("Champs du formulaire")}</Label>
              <Button type="button" variant="outline" size="sm" onClick={addField}>
                <Plus className="h-3 w-3" />{" "}{tt("Ajouter un champ")}</Button>
            </div>
            {fields.length === 0 ? (
              <div className="border-2 border-dashed border-ink-200 rounded-lg p-8 text-center">
                <ClipboardList className="h-8 w-8 mx-auto mb-3 text-ink-400" />
                <p className="text-sm text-ink-500">{tt("Aucun champ. Cliquez sur \"Ajouter un champ\".")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="border border-ink-200 rounded-lg p-4 bg-white hover:border-ink-300 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col gap-1 pt-2">
                        <button type="button" onClick={() => moveField(index, 'up')} disabled={index === 0}
                          className="h-6 w-6 rounded flex items-center justify-center text-ink-400 hover:text-ink-700 hover:bg-ink-100 disabled:opacity-30">
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => moveField(index, 'down')} disabled={index === fields.length - 1}
                          className="h-6 w-6 rounded flex items-center justify-center text-ink-400 hover:text-ink-700 hover:bg-ink-100 disabled:opacity-30">
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Field label={tt("Libellé")}>
                          <Input value={field.label} onChange={(e) => updateField(field.id, { label: e.target.value })} placeholder={tt("Libellé du champ")} />
                        </Field>
                        <Field label={tt("Type")}>
                          <Select value={field.type} onChange={(e) => updateField(field.id, { type: e.target.value as FormField['type'] })}>
                            {FIELD_TYPES.map((t) => (<option key={t.value} value={t.value}>{t.label}</option>))}
                          </Select>
                        </Field>
                        <Field label={tt("Placeholder")}>
                          <Input value={field.placeholder || ''} onChange={(e) => updateField(field.id, { placeholder: e.target.value })} placeholder={tt("Texte d'aide")} />
                        </Field>

                        {field.type === 'select' && (
                          <div className="md:col-span-3">
                            <Field label={tt("Options (une par ligne)")}>
                              <Textarea 
                                /* On affiche les options telles quelles, ou une chaîne vide */
                                value={field.options?.join('\n') || ''}
                                onChange={(e) => {
                                  /* 1. On sépare par ligne SANS filtrer immédiatement */
                                  const lines = e.target.value.split('\n');
                                  
                                  /* 2. On met à jour l'état (les lignes vides restent temporairement) */
                                  updateField(field.id, { options: lines });
                                }}
                                placeholder={tt("Option 1\nOption 2\nOption 3")} 
                                className="min-h-[80px]" 
                              />
                            </Field>
                          </div>
                        )}

                        {field.type === 'scale' && (
                          <>
                            <Field label={tt("Min")}>
                              <Input type="number" value={field.min ?? 1} onChange={(e) => updateField(field.id, { min: Number(e.target.value) })} />
                            </Field>
                            <Field label={tt("Max")}>
                              <Input type="number" value={field.max ?? 5} onChange={(e) => updateField(field.id, { max: Number(e.target.value) })} />
                            </Field>
                          </>
                        )}
                        {field.type === 'mood' && (
                          <div className="md:col-span-3 p-3 bg-ink-50 border border-ink-200 rounded-md">
                            <p className="text-xs text-ink-600">{tt("Champ")}{" "}<strong>{tt("Humeur")}</strong>{" "}{tt("— les options sont fixes :")}<span className="inline-flex gap-1 ms-2">
                                {MOOD_OPTIONS.map(o => (<span key={o} title={o}>{MOOD_EMOJI[o]}</span>))}
                              </span>
                            </p>
                          </div>
                        )}
                        <div className="md:col-span-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={field.required}
                              onChange={(e) => updateField(field.id, { required: e.target.checked })}
                              className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400" />
                            <span className="text-sm text-ink-700">{tt("Champ obligatoire")}</span>
                          </label>
                        </div>
                      </div>
                      <button type="button" onClick={() => removeField(field.id)}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-400 hover:text-danger hover:bg-red-50 transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>{tt("Annuler")}</Button>
            <Button type="submit" variant="accent" disabled={!name.trim() || fields.length === 0 || saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {form ? tt("Enregistrer") : tt("Créer le formulaire")}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Form Preview (inchangé)
// ─────────────────────────────────────────────────────────────
interface FormPreviewProps {
  form: CustomForm
  onClose: () => void
  onSubmit: (data: Record<string, string>, submittedBy: string) => Promise<void> | void
}
function FormPreview({ form, onClose, onSubmit }: FormPreviewProps) {
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [submitterName, setSubmitterName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.isAnonymous && !submitterName.trim()) return
    setSubmitting(true)
    try { await onSubmit(formData, submitterName || 'Anonyme') } finally { setSubmitting(false) }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 z-10">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xl text-ink-900">{form.name}</h2>
                {form.isAnonymous && <span className="tag-accent text-[10px]">{tt("Anonyme")}</span>}
              </div>
              {form.description && <p className="text-sm text-ink-500 mt-1">{form.description}</p>}
            </div>
            <button onClick={onClose}
              className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!form.isAnonymous && (
            <Field label={tt("Votre nom")} required>
              <Input value={submitterName} onChange={(e) => setSubmitterName(e.target.value)} placeholder={tt("Entrez votre nom")} required />
            </Field>
          )}
          <div className="divider-y" />
          {form.fields.map((field) => (
            <Field key={field.id} label={field.label} required={field.required}>
              {field.type === 'mood' ? (
                <div className="flex items-center gap-2 flex-wrap">
                  {MOOD_OPTIONS.map(opt => {
                    const selected = formData[field.id] === opt
                    return (
                      <button key={opt} type="button"
                        onClick={() => setFormData({ ...formData, [field.id]: opt })}
                        className={cn(
                          'flex flex-col items-center gap-1 px-3 py-2 rounded-lg border-2 transition-all min-w-[64px]',
                          selected ? 'border-accent-500 bg-accent-50 scale-105 shadow-flat'
                                   : 'border-ink-200 bg-white hover:border-ink-300'
                        )}
                        style={selected ? { borderColor: MOOD_COLOR[opt] } : {}}>
                        <span className="text-2xl">{MOOD_EMOJI[opt]}</span>
                        <span className="text-[10px] text-ink-600">{opt}</span>
                      </button>
                    )
                  })}
                </div>
              ) : field.type === 'scale' ? (
                <ScaleInput min={field.min ?? 1} max={field.max ?? 5}
                  value={formData[field.id] || ''}
                  onChange={(v) => setFormData({ ...formData, [field.id]: v })}
                  required={field.required} />
              ) : field.type === 'textarea' ? (
                <Textarea value={formData[field.id] || ''}
                  onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                  placeholder={field.placeholder} required={field.required} />
              ) : field.type === 'select' ? (
                <Select value={formData[field.id] || ''}
                  onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                  required={field.required}>
                  <option value="">{tt("Sélectionnez...")}</option>
                  {field.options?.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                </Select>
              ) : field.type === 'checkbox' ? (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData[field.id] === 'true'}
                    onChange={(e) => setFormData({ ...formData, [field.id]: e.target.checked ? 'true' : 'false' })}
                    className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400" />
                  <span className="text-sm text-ink-700">{field.placeholder || tt("Oui")}</span>
                </label>
              ) : (
                <Input
                  type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                  value={formData[field.id] || ''}
                  onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                  placeholder={field.placeholder} required={field.required} />
              )}
            </Field>
          ))}
          <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>{tt("Annuler")}</Button>
            <Button type="submit" variant="accent" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{tt("Soumettre")}</Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

function ScaleInput({ min, max, value, onChange, required }: {
  min: number; max: number; value: string; onChange: (v: string) => void; required?: boolean
}) {
  const values: number[] = []
  for (let i = min; i <= max; i++) values.push(i)
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {values.map(v => {
        const selected = value === String(v)
        return (
          <button key={v} type="button" onClick={() => onChange(String(v))}
            className={cn(
              'h-10 w-10 rounded-md border-2 font-semibold text-sm transition-all',
              selected ? 'border-accent-500 bg-accent-500 text-white scale-110 shadow-flat'
                       : 'border-ink-200 bg-white text-ink-600 hover:border-ink-400'
            )}>
            {v}
          </button>
        )
      })}
      {required && !value && <input type="hidden" required value="" />}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  Send Form Modal — MULTI-EMPLOYÉS
//  • mode 'email' : envoi groupé par IDs (1 seul appel API)
//  • mode 'link'  : lien anonyme par email (boucle, route per-email)
// ─────────────────────────────────────────────────────────────
interface SendFormModalProps {
  form: CustomForm
  onClose: () => void
  onSendBulkEmails: (employeIds: string[]) => Promise<{
    message: string
    results: Array<{ status: 'success' | 'error'; [k: string]: any }>
  }>
  onGetAnonymousLink: (email: string) => Promise<{ message: string; lien: string }>
}

interface SendResultItem {
  email: string
  ok: boolean
  message?: string
  lien?: string
}

function SendFormModal({ form, onClose, onSendBulkEmails, onGetAnonymousLink }: SendFormModalProps) {
  const [mode, setMode] = useState<'email' | 'link'>('email')
  const [contacts, setContacts] = useState<RhContact[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [results, setResults] = useState<SendResultItem[] | null>(null)
  const [bulkSummary, setBulkSummary] = useState<string | null>(null)

  // Charger les contacts
  useEffect(() => {
    let cancel = false
    setLoading(true)
    rhEmailsContacts('')
      .then((list) => { if (!cancel) setContacts(Array.isArray(list) ? list : []) })
      .catch(() => { if (!cancel) setContacts([]) })
      .finally(() => { if (!cancel) setLoading(false) })
    return () => { cancel = true }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return contacts
    return contacts.filter((c) =>
      (c.prenom + ' ' + c.nom + ' ' + c.email_interne + ' ' + (c.poste || '') + ' ' + (c.departement || ''))
        .toLowerCase().includes(q)
    )
  }, [contacts, search])

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selectedIds.has(c.id))

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allFilteredSelected) {
        filtered.forEach((c) => next.delete(c.id))
      } else {
        filtered.forEach((c) => next.add(c.id))
      }
      return next
    })
  }

  const selectAllContacts = () => {
    setSelectedIds(new Set(contacts.map((c) => c.id)))
  }
  const clearSelection = () => setSelectedIds(new Set())

  const handleSend = async () => {
    if (selectedIds.size === 0) return
    setSending(true)
    setResults(null)
    setBulkSummary(null)

    const ids = Array.from(selectedIds)

    if (mode === 'email') {
      // ─── 1 seul appel bulk ─────────────────────────────
      setProgress({ done: 0, total: ids.length })
      try {
        const res = await onSendBulkEmails(ids)
        // Mapper les résultats backend vers l'affichage par email
        const out: SendResultItem[] = (res.results || []).map((r: any) => {
          const contact = contacts.find((c) => c.id === r.employe_id)
          const email = r.employe_email || contact?.email_interne || r.employe_id
          return {
            email,
            ok: r.status === 'success',
            message: r.status === 'success' ? (r.message || tt("Notification envoyée")) : (r.error || tt("Erreur")),
          }
        })
        setResults(out)
        setBulkSummary(res.message)
        setProgress({ done: ids.length, total: ids.length })
      } catch (err: any) {
        setResults(ids.map((id) => {
          const contact = contacts.find((c) => c.id === id)
          return {
            email: contact?.email_interne || id,
            ok: false,
            message: err?.message || tt("Erreur"),
          }
        }))
      }
    } else {
      // ─── Lien anonyme : boucle per-email ───────────────
      const emails = ids
        .map((id) => contacts.find((c) => c.id === id)?.email_interne)
        .filter(Boolean) as string[]
      setProgress({ done: 0, total: emails.length })
      const out: SendResultItem[] = []
      for (let i = 0; i < emails.length; i++) {
        const email = emails[i]
        try {
          const r = await onGetAnonymousLink(email)
          out.push({ email, ok: true, message: r.message, lien: r.lien })
        } catch (err: any) {
          out.push({ email, ok: false, message: err?.message || tt("Erreur") })
        }
        setProgress({ done: i + 1, total: emails.length })
      }
      setResults(out)
    }

    setSending(false)
  }

  const copyLink = (lien: string) => {
    navigator.clipboard.writeText(lien)
  }

  const okCount = results?.filter((r) => r.ok).length ?? 0
  const koCount = results?.filter((r) => !r.ok).length ?? 0

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-xl shadow-raise-lg animate-slide-up">
        {/* Header */}
        <div className="border-b border-ink-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl text-ink-900">{tt("Partager le formulaire")}</h2>
            <p className="text-sm text-ink-500 mt-1">{form.name}</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Mode */}
          <div className="flex gap-2 p-1 bg-ink-100 rounded-lg">
            <button type="button" onClick={() => { setMode('email'); setResults(null); setBulkSummary(null) }}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'email' ? 'bg-white text-ink-900 shadow-flat' : 'text-ink-500'}`}>
              <Mail className="h-4 w-4" />{" "}{tt("Email direct")}</button>
            <button type="button" onClick={() => { setMode('link'); setResults(null); setBulkSummary(null) }}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'link' ? 'bg-white text-ink-900 shadow-flat' : 'text-ink-500'}`}>
              <Link2 className="h-4 w-4" />{" "}{tt("Lien anonyme")}</button>
          </div>

          <p className="text-xs text-ink-500">
            {mode === 'email'
              ? tt("Les employés sélectionnés sont autorisés à répondre et reçoivent une notification par email avec le lien du formulaire.")
              : tt("Un lien anonyme est généré et envoyé individuellement à chaque employé sélectionné. Les réponses seront anonymes.")}
          </p>

          {/* Résultats */}
          {results ? (
            <div className="space-y-3">
              {bulkSummary && (
                <div className="p-3 rounded-md bg-accent-50 border border-accent-200 text-sm text-ink-700">
                  {bulkSummary}
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="tag-success">
                  <Check className="h-3 w-3 inline" />{" "}{tt("{{okCount}} envoyé(s)", { okCount })}</span>
                {koCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-medium bg-red-100 text-red-700 rounded">{tt("{{koCount}} échec(s)", { koCount })}</span>
                )}
              </div>
              <div className="border border-ink-200 rounded-lg divide-y divide-ink-100 max-h-[300px] overflow-y-auto">
                {results.map((r, i) => (
                  <div key={i} className="px-3 py-2 flex items-center gap-2 text-sm">
                    {r.ok
                      ? <Check className="h-4 w-4 text-success shrink-0" />
                      : <X className="h-4 w-4 text-danger shrink-0" />}
                    <span className="font-mono text-xs text-ink-700 truncate flex-1">{r.email}</span>
                    {r.ok && r.lien && (
                      <button type="button" onClick={() => copyLink(r.lien!)}
                        className="h-7 w-7 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
                        title={tt("Copier le lien")}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!r.ok && r.message && (
                      <span className="text-[11px] text-danger truncate max-w-[180px]">{r.message}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Recherche + actions de sélection */}
              <div className="space-y-2">
                <Label>{tt("Destinataires")}</Label>
                <div className="relative">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={tt("Rechercher un employé (nom, email, poste…)")}
                    className="ps-9"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button type="button" onClick={toggleAllFiltered}
                    className="tag hover:bg-ink-50">
                    <UserCheck className="h-3 w-3" />
                    {allFilteredSelected ? tt("Tout désélectionner") : tt("Tout sélectionner")}
                    {search && filtered.length !== contacts.length && (
                      <span className="text-ink-500 ms-1">({filtered.length})</span>
                    )}
                  </button>
                  {contacts.length > 0 && selectedIds.size < contacts.length && (
                    <button type="button" onClick={selectAllContacts}
                      className="tag hover:bg-ink-50">
                      <Users className="h-3 w-3" />{tt("Tous les employés ({{length}})", { length: contacts.length })}</button>
                  )}
                  {selectedIds.size > 0 && (
                    <>
                      <span className="tag-accent">{tt("{{count}} sélectionné(s)", { count: selectedIds.size })}</span>
                      <button type="button" onClick={clearSelection}
                        className="text-xs text-ink-500 hover:text-ink-900 underline">{tt("Effacer")}</button>
                    </>
                  )}
                </div>
              </div>

              {/* Liste employés */}
              <div className="border border-ink-200 rounded-lg max-h-[320px] overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-10 text-ink-500">
                    <Loader2 className="h-4 w-4 animate-spin me-2" />{tt("Chargement des employés…")}</div>
                ) : filtered.length === 0 ? (
                  <div className="py-10 text-center text-sm text-ink-500">{tt("Aucun employé")}{" "}{search ? tt("pour cette recherche") : 'disponible'}.
                  </div>
                ) : (
                  <div className="divide-y divide-ink-100">
                    {filtered.map((c) => {
                      const checked = selectedIds.has(c.id)
                      return (
                        <label key={c.id}
                          className={cn(
                            'flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors',
                            checked ? 'bg-accent-50/60' : 'hover:bg-ink-50'
                          )}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(c.id)}
                            className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400"
                          />
                          <div className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
                            {(c.prenom?.[0] || '') + (c.nom?.[0] || '')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-ink-900 truncate">
                              {c.prenom} {c.nom}
                            </div>
                            <div className="text-[11px] text-ink-500 truncate font-mono">
                              {c.email_interne}
                            </div>
                          </div>
                          {c.poste && (
                            <span className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold shrink-0">
                              {c.poste}
                            </span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Progression */}
              {sending && progress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-600">
                    <span>{mode === 'email' ? tt("Envoi groupé…") : tt("Envoi des liens…")}</span>
                    <span className="tabular-nums">{progress.done} / {progress.total}</span>
                  </div>
                  <div className="h-1.5 w-full bg-ink-100 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-500 transition-all"
                      style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-ink-200 px-6 py-4 flex justify-end gap-3">
          {results ? (
            <Button type="button" variant="accent" onClick={onClose}>
              <Check className="h-4 w-4" />{tt("Terminé")}</Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={onClose} disabled={sending}>{tt("Fermer")}</Button>
              <Button type="button" variant="accent" onClick={handleSend}
                disabled={sending || selectedIds.size === 0}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {mode === 'email'
                  ? `Envoyer${selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}`
                  : `Générer les liens${selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}`}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Responses Modal (inchangé)
// ─────────────────────────────────────────────────────────────
interface ResponsesModalProps {
  form: CustomForm
  onClose: () => void
  fetchResponses: (formId: string) => Promise<Array<Record<string, any>>>
}
function ResponsesModal({ form, onClose, fetchResponses }: ResponsesModalProps) {
  const [serverResponses, setServerResponses] = useState<Array<Record<string, any>> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchResponses(form.id)
      .then((res) => { if (!cancelled) setServerResponses(res) })
      .catch((e) => { console.error(e); if (!cancelled) setServerResponses([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [form.id, fetchResponses])

  const rows = serverResponses && serverResponses.length > 0
    ? serverResponses
    : form.responses.map(r => ({ ...r.data, __submittedBy: r.submittedBy, __submittedAt: r.submittedAt }))

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="font-serif text-xl text-ink-900">{tt("Réponses · {{name}}", { name: form.name })}</h2>
            <p className="text-sm text-ink-500 mt-1">
              {loading ? tt("Chargement…") : tt("{{length}} réponse(s)", { length: rows.length })}
            </p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-ink-500">
              <Loader2 className="h-5 w-5 animate-spin me-2" />{tt("Chargement des réponses…")}</div>
          ) : rows.length === 0 ? (
            <EmptyState icon={ClipboardList} title={tt("Aucune réponse")} description={tt("Ce formulaire n'a pas encore reçu de réponse.")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{tt("Soumis par")}</th>
                    <th>{tt("Date")}</th>
                    {form.fields.map((f) => (<th key={f.id}>{f.label}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((resp, idx) => {
                    const submittedBy = resp.__submittedBy || resp.submitted_by || resp.employee_name || '—'
                    const submittedAt = resp.__submittedAt || resp.submitted_at || null
                    return (
                      <tr key={idx}>
                        <td className="font-medium">{submittedBy}</td>
                        <td className="tabular-nums">{submittedAt ? formatDate(submittedAt) : '—'}</td>
                        {form.fields.map((f) => (<td key={f.id}>{resp[f.id] ?? resp[f.label] ?? '—'}</td>))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Report Modal (inchangé)
// ─────────────────────────────────────────────────────────────
interface ReportModalProps {
  form: CustomForm
  onClose: () => void
  fetchReport: (formId: string) => Promise<FormReport>
}
function ReportModal({ form, onClose, fetchReport }: ReportModalProps) {
  const [report, setReport] = useState<FormReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(null)
    fetchReport(form.id)
      .then((r) => { if (!cancelled) setReport(r) })
      .catch((e) => { console.error(e); if (!cancelled) setError(e?.message || tt("Erreur lors du chargement")) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [form.id, fetchReport])

  const TendanceBadge = ({ tendance }: { tendance?: string }) => {
    if (!tendance || tendance === 'neutre') return <span className="tag"><Minus className="h-3 w-3 inline" />{" "}{tt("Neutre")}</span>
    if (tendance === 'positive') return <span className="tag-success"><TrendingUp className="h-3 w-3 inline" />{" "}{tt("Positive")}</span>
    return <span className="px-2 py-0.5 text-[10px] font-medium bg-red-100 text-red-700 rounded"><TrendingDown className="h-3 w-3 inline" />{" "}{tt("Négative")}</span>
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="font-serif text-xl text-ink-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent-600" />{tt("Rapport · {{name}}", { name: form.name })}</h2>
            <p className="text-sm text-ink-500 mt-1">
              {loading ? tt("Génération du rapport…") : report ? tt("{{total_responses}} réponse(s) analysée(s)", { total_responses: report.total_responses }) : ''}
            </p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-ink-500">
              <Loader2 className="h-5 w-5 animate-spin me-2" />{tt("Génération du rapport…")}</div>
          ) : error ? (
            <EmptyState icon={BarChart3} title={tt("Impossible de générer le rapport")} description={error} />
          ) : !report ? null : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-ink-900">{report.total_responses}</div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Réponses")}</div>
                </div>
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-accent-600">
                    {report.global_score !== null ? `${report.global_score}` : '—'}
                  </div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Score global / 100")}</div>
                </div>
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-ink-900">{report.fields.length}</div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Questions")}</div>
                </div>
                <div className="panel p-4 text-center flex flex-col items-center justify-center">
                  <TendanceBadge tendance={report.global_tendance} />
                  <div className="text-xs text-ink-500 mt-2">{tt("Tendance générale")}</div>
                </div>
              </div>

              {report.fields.map((fr) => (<FieldReportCard key={fr.field_id} fr={fr} />))}

              <Panel title={tt("Synthèse par question")} className="overflow-hidden p-0">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>{tt("Question")}</th><th>{tt("Type")}</th><th>{tt("Réponses")}</th>
                      <th>{tt("Score")}</th><th>{tt("Satisfaction")}</th><th>{tt("Tendance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.summary_table.map((row, i) => (
                      <tr key={i}>
                        <td className="font-medium">{row.question}</td>
                        <td><span className="tag">{row.type}</span></td>
                        <td className="tabular-nums">{row.reponses}</td>
                        <td className="tabular-nums">{row.score ?? '—'}</td>
                        <td className="tabular-nums">{row.satisfaction != null ? `${row.satisfaction}%` : '—'}</td>
                        <td><TendanceBadge tendance={row.tendance} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

function FieldReportCard({ fr }: { fr: FormFieldReport }) {
  const isMood = fr.field_type === 'mood'
  const isScale = fr.field_type === 'scale'
  const isChoice = ['choice', 'radio', 'checkbox', 'select'].includes(fr.field_type)
  const isText = fr.field_type === 'text'

  return createPortal(
    <Panel className="overflow-hidden">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold text-ink-900">{fr.label}</h3>
          <p className="text-xs text-ink-500 mt-1">{tt("{{total_answers}} réponse(s)", { total_answers: fr.total_answers })}{fr.satisfaction_rate != null && tt("· {{satisfaction_rate}}% satisfaits", { satisfaction_rate: fr.satisfaction_rate })}
          </p>
        </div>
        {fr.score_moyen != null && (
          <div className="text-end">
            <div className="text-2xl font-bold text-ink-900 tabular-nums">{fr.score_moyen}<span className="text-sm text-ink-400">/5</span></div>
            <div className="text-[10px] text-ink-500 uppercase">{tt("Score moyen")}</div>
          </div>
        )}
        {fr.moyenne != null && fr.score_moyen == null && (
          <div className="text-end">
            <div className="text-2xl font-bold text-ink-900 tabular-nums">
              {fr.moyenne}
              {fr.min != null && fr.max != null && <span className="text-sm text-ink-400">/{fr.max}</span>}
            </div>
            <div className="text-[10px] text-ink-500 uppercase">{tt("Moyenne")}</div>
          </div>
        )}
      </div>

      {(isMood || isChoice || isScale) && fr.distribution && fr.distribution.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fr.distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6A6657' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6A6657' }} allowDecimals={false} />
                <RTooltip contentStyle={{ background: 'white', border: '1px solid #D9D6C6', borderRadius: 8 }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {fr.distribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color || (isMood ? MOOD_COLOR[entry.label] : '#3B82F6')} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={fr.distribution.filter(d => d.value > 0)}
                  dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={80}
                  label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {fr.distribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color || (isMood ? MOOD_COLOR[entry.label] : '#3B82F6')} />
                  ))}
                </Pie>
                <RTooltip contentStyle={{ background: 'white', border: '1px solid #D9D6C6', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {isText && fr.sample && fr.sample.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-ink-500">{tt("Taux de remplissage :")}{" "}<strong>{fr.filled_rate}%</strong>{" "}{tt("· Longueur moyenne :")}{" "}<strong>{tt("{{avg_length}} caractères", { avg_length: fr.avg_length })}</strong>
          </p>
          <div className="space-y-1.5">
            {fr.sample.map((s, i) => (
              <div key={i} className="text-sm text-ink-700 bg-ink-50 border border-ink-200 rounded-md px-3 py-2">
                « {s} »
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Page Formulaires
// ─────────────────────────────────────────────────────────────
export default function FormulairesPage() {
  const {
    forms, loading,
    addForm, updateForm, deleteForm, addFormResponse,
    sendFormToEmployeesAction, sendAnonymousFormLinkAction, getFormResponsesAction,
    listFormTemplatesAction, createFormFromTemplateAction, getFormReportAction,
  } = useStore()

  const [modal, setModal] = useState<
    | { type: 'picker' }
    | { type: 'builder'; form?: CustomForm }
    | { type: 'preview'; form: CustomForm }
    | { type: 'responses'; form: CustomForm }
    | { type: 'send'; form: CustomForm }
    | { type: 'report'; form: CustomForm }
    | null
  >(null)

  const [templates, setTemplates] = useState<FormTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)

  const openPicker = useCallback(async () => {
    setModal({ type: 'picker' })
    setTemplatesLoading(true)
    try {
      const list = await listFormTemplatesAction()
      setTemplates(list)
    } catch (e) { console.error(e) }
    finally { setTemplatesLoading(false) }
  }, [listFormTemplatesAction])

  const handlePickTemplate = useCallback(async (key: FormTemplateKey) => {
    await createFormFromTemplateAction({ template_key: key })
    setModal(null)
  }, [createFormFromTemplateAction])

  const handleSaveForm = useCallback(async (data: { name: string; description: string; fields: FormField[] }) => {
    if (modal?.type === 'builder' && modal.form) {
      await updateForm(modal.form.id, data)
    } else {
      await addForm(data)
    }
    setModal(null)
  }, [modal, addForm, updateForm])

  const handleSubmitResponse = useCallback(async (data: Record<string, string>, submittedBy: string) => {
    if (modal?.type === 'preview' && modal.form) {
      await addFormResponse(modal.form.id, { data, submittedBy: submittedBy || 'Anonyme' })
      setModal(null)
    }
  }, [modal, addFormResponse])

  const handleDelete = useCallback(async (id: string) => {
    if (confirm(tt("Supprimer ce formulaire et toutes ses réponses ?"))) {
      await deleteForm(id)
    }
  }, [deleteForm])

  return (
    <div className="tools-rh-scope">
      <div className="space-y-6 pb-12">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <Link
              to="/app/outils"
              className="h-10 w-10 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors shrink-0 mt-1"
              title={tt("Retour au tableau de bord")}
              aria-label={tt("Retour au tableau de bord")}
            >
              <LayoutDashboard className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-ink-900">{tt("Formulaires & sondages")}</h1>
              <p className="mt-1 text-sm text-ink-500">{tt("Créez des formulaires personnalisés ou utilisez nos modèles prêts à l'emploi")}</p>
            </div>
          </div>
          <Button variant="accent" onClick={openPicker}>
            <Plus className="h-4 w-4" />{tt("Nouveau formulaire")}</Button>
        </div>

        {loading ? (
          <Panel>
            <div className="flex items-center justify-center py-16 text-ink-500">
              <Loader2 className="h-5 w-5 animate-spin me-2" />{tt("Chargement des formulaires…")}</div>
          </Panel>
        ) : forms.length === 0 ? (
          <Panel>
            <EmptyState
              icon={ClipboardList}
              title={tt("Aucun formulaire")}
              description={tt("Créez votre premier formulaire ou choisissez un modèle pour démarrer.")}
              action={
                <Button variant="accent" onClick={openPicker}>
                  <Plus className="h-4 w-4" />{tt("Créer un formulaire")}</Button>
              }
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {forms.map((form) => {
              const tplMeta = TEMPLATE_META[(form.formType === 'mixed' ? 'nps' : form.formType) as FormTemplateKey] || TEMPLATE_META.classic
              const TplIcon = tplMeta.icon
              return (
                <div key={form.id} className="panel panel-hover p-5 group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-11 h-11 rounded-lg flex items-center justify-center text-white" style={{ background: tplMeta.gradient }}>
                      <TplIcon className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="tag-accent">{form.fields.length} champs</div>
                      {form.isAnonymous && <span className="tag text-[10px]">{tt("Anonyme")}</span>}
                    </div>
                  </div>
                  <h3 className="font-semibold text-ink-900 mb-1">{form.name}</h3>
                  <p className="text-sm text-ink-500 mb-4 line-clamp-2">{form.description || tt("Aucune description")}</p>
                  <div className="flex items-center gap-2 text-xs text-ink-500 mb-4">
                    <Users className="h-3.5 w-3.5" />
                    <span>{tt("{{length}} réponse(s)", { length: form.responses.length })}</span>
                    <span className="text-ink-300">·</span>
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatDate(form.dateCreated)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-ink-100">
                    <Button variant="ghost" size="sm" onClick={() => setModal({ type: 'preview', form })}>
                      <Eye className="h-3.5 w-3.5" />{" "}{tt("Remplir")}</Button>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setModal({ type: 'report', form })}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-accent-700 hover:bg-accent-50"
                        title={tt("Voir le rapport")}><BarChart3 className="h-4 w-4" /></button>
                      <button onClick={() => setModal({ type: 'send', form })}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-accent-700 hover:bg-accent-50"
                        title={tt("Envoyer")}><Send className="h-4 w-4" /></button>
                      <button onClick={() => setModal({ type: 'responses', form })}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
                        title={tt("Voir les réponses")}><Users className="h-4 w-4" /></button>
                      <button onClick={() => setModal({ type: 'builder', form })}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
                        title={tt("Modifier")}><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(form.id)}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50"
                        title={tt("Supprimer")}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {modal?.type === 'picker' && (
          <TemplatePicker
            templates={templates}
            loading={templatesLoading}
            onClose={() => setModal(null)}
            onPick={handlePickTemplate}
            onBlank={() => setModal({ type: 'builder' })}
          />
        )}
        {modal?.type === 'builder' && (
          <FormBuilder form={modal.form} onClose={() => setModal(null)} onSave={handleSaveForm} />
        )}
        {modal?.type === 'preview' && (
          <FormPreview form={modal.form} onClose={() => setModal(null)} onSubmit={handleSubmitResponse} />
        )}
        {modal?.type === 'responses' && (
          <ResponsesModal form={modal.form} onClose={() => setModal(null)} fetchResponses={getFormResponsesAction} />
        )}
        {modal?.type === 'send' && (
          <SendFormModal
            form={modal.form}
            onClose={() => setModal(null)}
            onSendBulkEmails={(employeIds) => sendFormToEmployeesAction(modal.form.id, employeIds)}
            onGetAnonymousLink={(email) => sendAnonymousFormLinkAction(modal.form.id, email)}
          />
        )}
        {modal?.type === 'report' && (
          <ReportModal form={modal.form} onClose={() => setModal(null)} fetchReport={getFormReportAction} />
        )}
      </div>
    </div>
  )
}