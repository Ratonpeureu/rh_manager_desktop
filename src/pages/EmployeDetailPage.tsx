import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Banknote,
  Calendar,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  ExternalLink,
  FileSignature,
  FileText,
  IdCard,
  ImageIcon,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users2,
  Wallet,
} from 'lucide-react'

import { LoadingBlock } from '@/components/ui/Spinner'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

import {
  deleteEmploye,
  deleteEmployeeDocument,
  deleteEmployeePhoto,
  downloadEmployeeDocument,
  downloadEmployeePhoto,
  getEmploye,
  getEmployeComplet,
  getEmployeeDocuments,
  getEmployeeExtraFields,
  getEmployeeFull,
  getEmployeePhotos,
  patchEmploye,
  replaceEmployeeDocument,
  saveEmploye,
  type EmployeeFileMeta,
  updateEmployeeExtraFields,
  updateEmployeFull,
  uploadEmployeeDocument,
  uploadEmployeePhoto,
} from '@/lib/api_routes/emp_api'

import { listRegimes } from '@/lib/api_routes/pai_api'
import { getPointages } from '@/lib/api_routes/pointage_api'
import { tt } from '@/i18n/translate';

const DEPARTEMENTS = [
  "Opérations Centre d'Appel",
  'Supervision',
  'Qualité & Formation',
  'Technique & IT',
  'RH & Administration',
  'Commercial & Ventes',
  'Support Client',
  'Back Office',
  'Direction Générale',
]

const CONTRATS = ['CDI', 'CDD', 'Stage', 'Freelance', 'Intérim']

const MODES_TRAVAIL = ['presentiel', 'teletravail', 'hybride']

const TYPES_PIECE = [
  'CNI',
  'Passeport',
  'Carte de séjour',
  'Permis de conduire',
]

const NATIONALITES = [
  'Sénégalaise',
  'Malienne',
  'Ivoirienne',
  'Guinéenne',
  'Mauritanienne',
  'Togolaise',
  'Burkinabè',
  'Camerounaise',
  'Française',
  'Marocaine',
]

type ModePaiement = '' | 'virement_bancaire' | 'mobile_money' | 'especes'

type ExtraPair = {
  key: string
  value: string
}

export default function EmployeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'nouveau'
  const navigate = useNavigate()

  const photoInputRef = useRef<HTMLInputElement>(null)
  const photosInputRef = useRef<HTMLInputElement>(null)
  const documentsInputRef = useRef<HTMLInputElement>(null)
  const replacementDocumentInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [loadingFiles, setLoadingFiles] = useState(false)

  const [regimes, setRegimes] = useState<any[]>([])
  const [assignedRegime, setAssignedRegime] = useState<any | null>(null)

  const [photos, setPhotos] = useState<EmployeeFileMeta[]>([])
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [documents, setDocuments] = useState<EmployeeFileMeta[]>([])

  const [extraPairs, setExtraPairs] = useState<ExtraPair[]>([
    { key: '', value: '' },
  ])

  const [pendingPhotos, setPendingPhotos] = useState<File[]>([])
  const [pendingDocuments, setPendingDocuments] = useState<File[]>([])

  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingDocument, setUploadingDocument] = useState(false)
  const [savingExtraFields, setSavingExtraFields] = useState(false)

  const [replacingDocumentId, setReplacingDocumentId] = useState<string | null>(
    null,
  )

  const [form, setForm] = useState<any>({
    prenom: '',
    nom: '',
    poste: '',
    departement: '',
    type_contrat: 'CDI',
    duree_contrat: '',
    date_embauche: new Date().toISOString().slice(0, 10),
    mode_travail: 'presentiel',
    date_fin_periode_essai: '',
    salaire: '',
    mode_salaire: 'fixe',
    taux_horaire: '',
    horaire: '',
    heure_arrivee_prevue: '08:00',
    heure_pause_prevue: '13:00',
    duree_pause_min: 60,
    heure_depart_prevue: '17:00',
    jours_off: 'Sam, Dim',
    droit_conge: '30 jours/an',
    telephone: '',
    email: '',
    adresse: '',
    date_naissance: '',
    lieu_naissance: '',
    nationalite: 'Sénégalaise',
    type_piece: '',
    num_piece: '',
    date_expiration_piece: '',
    contrat_signe: 0,
    contact_urgence_nom: '',
    contact_urgence_tel: '',
    contact_urgence_lien: '',
    score_evaluation: '',
    kpi_atteint: false,
    regime_id: '',
    moyen_paiement: {
      mode_principal: '' as ModePaiement,
    } as Record<string, unknown>,
    actif: 1,
  })

  const update = (key: string, value: unknown) => {
    setForm((current: any) => ({
      ...current,
      [key]: value,
    }))
  }

  const updateMp = (key: string, value: unknown) => {
    setForm((current: any) => ({
      ...current,
      moyen_paiement: {
        ...current.moyen_paiement,
        [key]: value,
      },
    }))
  }

  const revokePhotoUrls = () => {
    Object.values(photoUrls).forEach((url) => URL.revokeObjectURL(url))
  }

  const loadPhotos = async (employeeId: string) => {
    const response = await getEmployeePhotos(employeeId)
    const list = Array.isArray(response) ? response : []

    revokePhotoUrls()

    const entries = await Promise.all(
      list.map(async (photo) => {
        try {
          const file = await downloadEmployeePhoto(employeeId, photo.id)

          return [photo.id, URL.createObjectURL(file.blob)] as const
        } catch {
          return [photo.id, ''] as const
        }
      }),
    )

    setPhotos(list)
    setPhotoUrls(
      Object.fromEntries(entries.filter(([, url]) => Boolean(url))),
    )
  }

  const loadEmployeeResources = async (employeeId: string) => {
    setLoadingFiles(true)

    try {
      const [fields, docs] = await Promise.all([
        getEmployeeExtraFields(employeeId),
        getEmployeeDocuments(employeeId),
      ])

      const normalizedFields = fields || {}

      const pairs = Object.entries(normalizedFields).map(([key, value]) => ({
        key,
        value: String(value ?? ''),
      }))

      setExtraPairs(pairs.length > 0 ? pairs : [{ key: '', value: '' }])
      setDocuments(Array.isArray(docs) ? docs : [])

      await loadPhotos(employeeId)
    } catch (error: any) {
      toast.error(
        error.message || tt("Erreur de chargement des ressources employé"),
      )
    } finally {
      setLoadingFiles(false)
    }
  }

  useEffect(() => {
    return () => {
      Object.values(photoUrls).forEach((url) => URL.revokeObjectURL(url))
    }
  }, [photoUrls])

  useEffect(() => {
    ;(async () => {
      try {
        const result = await listRegimes(true).catch(() => [])
        setRegimes(Array.isArray(result) ? result : [])
      } catch {
        setRegimes([])
      }
    })()
  }, [])

  useEffect(() => {
    if (isNew || !id) return

    ;(async () => {
      try {
        const employee = await getEmployeeFull(id).catch(() =>
          getEmployeComplet(id).catch(() => getEmploye(id)),
        )

        if (employee) {
          const employeeData = employee?.employe || employee
          const regimeId =
            employee?.regime?.regime_id ||
            employee?.regime?.id ||
            employeeData?.regime_id ||
            ''

          setAssignedRegime(employee?.regime || null)

          setForm((current: any) => ({
            ...current,
            ...employeeData,
            regime_id: regimeId,
            moyen_paiement: employee?.moyen_paiement || {
              mode_principal: '',
            },
          }))
        }

        await loadEmployeeResources(id)
      } catch (error: any) {
        toast.error(error.message || tt("Erreur de chargement de la fiche"))
      } finally {
        setLoading(false)
      }
    })()
  }, [id, isNew])

  const updateExtraPair = (
    index: number,
    field: 'key' | 'value',
    value: string,
  ) => {
    setExtraPairs((pairs) =>
      pairs.map((pair, pairIndex) =>
        pairIndex === index ? { ...pair, [field]: value } : pair,
      ),
    )
  }

  const addExtraPair = () => {
    setExtraPairs((pairs) => [...pairs, { key: '', value: '' }])
  }

  const removeExtraPair = (index: number) => {
    setExtraPairs((pairs) => {
      const nextPairs = pairs.filter((_, pairIndex) => pairIndex !== index)

      return nextPairs.length > 0
        ? nextPairs
        : [{ key: '', value: '' }]
    })
  }

  const buildExtraFields = (): Record<string, string> => {
    return extraPairs.reduce<Record<string, string>>((result, pair) => {
      const key = pair.key.trim()

      if (key) {
        result[key] = pair.value.trim()
      }

      return result
    }, {})
  }

  const saveExtraFields = async () => {
    if (!id || isNew) return

    const payload = buildExtraFields()
    setSavingExtraFields(true)

    try {
      await updateEmployeeExtraFields(id, payload)

      const pairs = Object.entries(payload).map(([key, value]) => ({
        key,
        value,
      }))

      setExtraPairs(pairs.length > 0 ? pairs : [{ key: '', value: '' }])

      toast.success(tt("Champs personnalisés enregistrés"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de l’enregistrement"))
    } finally {
      setSavingExtraFields(false)
    }
  }

  const onPickProfilePhoto = async (file?: File | null) => {
    if (!file) return

    if (isNew) {
      const reader = new FileReader()

      reader.onload = () => {
        const source = String(reader.result || '')
        const base64Index = source.indexOf('base64,')

        update(
          'photo_b64',
          base64Index >= 0 ? source.slice(base64Index + 7) : source,
        )
      }

      reader.onerror = () => toast.error(tt("Erreur de lecture de la photo"))
      reader.readAsDataURL(file)

      return
    }

    if (!id) return

    setUploadingPhoto(true)

    try {
      await uploadEmployeePhoto(id, file, { typePhoto: 'photo' })
      await loadPhotos(id)
      toast.success(tt("Photo ajoutée"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de l’ajout de la photo"))
    } finally {
      setUploadingPhoto(false)
    }
  }

  const uploadAdditionalPhotos = async (files: FileList | null) => {
    if (!id || isNew || !files?.length) return

    setUploadingPhoto(true)

    try {
      for (const file of Array.from(files)) {
        await uploadEmployeePhoto(id, file, {
          typePhoto: 'photo',
        })
      }

      await loadPhotos(id)
      toast.success(tt("Photo(s) ajoutée(s)"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de l’ajout des photos"))
    } finally {
      setUploadingPhoto(false)
    }
  }

  const removePhoto = async (photoId: string) => {
    if (!id || isNew) return

    try {
      await deleteEmployeePhoto(id, photoId)
      await loadPhotos(id)
      toast.success(tt("Photo supprimée"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de la suppression"))
    }
  }

  const downloadPhoto = async (photo: EmployeeFileMeta) => {
    if (!id || isNew) return

    try {
      const file = await downloadEmployeePhoto(id, photo.id)
      saveBlob(file.blob, file.filename || `photo_${photo.id}`)
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors du téléchargement"))
    }
  }

  const addDocument = async (file?: File | null) => {
    if (!id || isNew || !file) return

    setUploadingDocument(true)

    try {
      await uploadEmployeeDocument(id, file)

      const docs = await getEmployeeDocuments(id)
      setDocuments(Array.isArray(docs) ? docs : [])

      toast.success(tt("Document ajouté"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de l’ajout du document"))
    } finally {
      setUploadingDocument(false)
    }
  }

  const downloadDocument = async (document: EmployeeFileMeta) => {
    if (!id || isNew) return

    try {
      const file = await downloadEmployeeDocument(id, document.id)
      saveBlob(file.blob, file.filename || `document_${document.id}`)
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors du téléchargement"))
    }
  }

  const chooseDocumentReplacement = (documentId: string) => {
    setReplacingDocumentId(documentId)
    replacementDocumentInputRef.current?.click()
  }

  const replaceDocument = async (file?: File | null) => {
    if (!id || isNew || !file || !replacingDocumentId) return

    const documentId = replacingDocumentId
    setReplacingDocumentId(null)

    try {
      await replaceEmployeeDocument(id, documentId, file)

      const docs = await getEmployeeDocuments(id)
      setDocuments(Array.isArray(docs) ? docs : [])

      toast.success(tt("Document remplacé"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors du remplacement"))
    }
  }

  const removeDocument = async (documentId: string) => {
    if (!id || isNew) return

    try {
      await deleteEmployeeDocument(id, documentId)

      const docs = await getEmployeeDocuments(id)
      setDocuments(Array.isArray(docs) ? docs : [])

      toast.success(tt("Document supprimé"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de la suppression"))
    }
  }

  const buildPayload = () => {
    const payload: any = {
      ...form,
    }

    const paymentMethod = form.moyen_paiement || {}

    if (!paymentMethod.mode_principal) {
      delete payload.moyen_paiement
    } else {
      payload.moyen_paiement = paymentMethod
    }

    if (!payload.regime_id) delete payload.regime_id

    if (payload.taux_horaire === '' || payload.taux_horaire == null) {
      delete payload.taux_horaire
    } else {
      payload.taux_horaire = parseFloat(String(payload.taux_horaire))
    }

    if (payload.score_evaluation === '' || payload.score_evaluation == null) {
      delete payload.score_evaluation
    } else {
      payload.score_evaluation = parseFloat(String(payload.score_evaluation))
    }

    payload.duree_pause_min = parseInt(
      String(payload.duree_pause_min || 0),
      10,
    )

    payload.contrat_signe = payload.contrat_signe ? 1 : 0

    if (payload.mode_salaire === 'fixe') {
      delete payload.taux_horaire
    }

    return payload
  }

  const save = async () => {
    if (!form.prenom || !form.nom) {
      toast.error(tt("Prénom et nom obligatoires"))
      return
    }

    if (form.mode_salaire === 'horaire' && !form.taux_horaire) {
      toast.error(tt("Taux horaire requis pour le mode horaire"))
      return
    }

    setSaving(true)

    try {
      const payload = buildPayload()

      if (isNew) {
        const created = await saveEmploye(payload)

        const employeeId =
          created?.id ||
          created?.employe?.id ||
          created?.data?.id

        if (!employeeId) {
          throw new Error(
            tt("L'employé a été créé, mais aucun identifiant retrouve veillez reprendre."),
          )
        }

        const customFields = buildExtraFields()

        if (Object.keys(customFields).length > 0) {
          await updateEmployeeExtraFields(employeeId, customFields)
        }

        for (const file of pendingPhotos) {
          await uploadEmployeePhoto(employeeId, file, {
            typePhoto: 'photo',
          })
        }

        for (const file of pendingDocuments) {
          await uploadEmployeeDocument(employeeId, file)
        }

        toast.success(tt("Employé, champs, photos et documents créés"))
        navigate('/app/employes', { replace: true })
        return
      }

      await updateEmployeFull(id!, payload)
      toast.success(tt("Employé mis à jour"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de l’enregistrement"))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!id || isNew) return

    if (!window.confirm(tt("Supprimer définitivement cet employé ?"))) return

    try {
      await deleteEmploye(id)
      toast.success(tt("Employé supprimé"))
      navigate('/app/employes')
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de la suppression"))
    }
  }

  const toggleActif = async () => {
    if (!id || isNew) return

    const newActif = form.actif ? 0 : 1

    try {
      await patchEmploye(id, { actif: newActif })
      update('actif', newActif)

      toast.success(newActif ? tt("Employé activé") : tt("Employé désactivé"))
    } catch (error: any) {
      toast.error(error.message || tt("Erreur lors de la mise à jour"))
    }
  }

  const regimeOptions = useMemo(() => {
    const activeRegimes = regimes.filter((regime) => regime.actif)

    if (
      assignedRegime &&
      assignedRegime.id &&
      !activeRegimes.some((regime) => regime.id === assignedRegime.id)
    ) {
      return [assignedRegime, ...activeRegimes]
    }

    return activeRegimes
  }, [regimes, assignedRegime])

  const selectedRegime = useMemo(() => {
    return (
      regimes.find((regime) => regime.id === form.regime_id) ||
      (assignedRegime && assignedRegime.id === form.regime_id
        ? assignedRegime
        : null)
    )
  }, [regimes, assignedRegime, form.regime_id])

  const profilePhoto = photos.find((photo) => photo.type_photo === 'photo')
  const profilePhotoUrl = profilePhoto ? photoUrls[profilePhoto.id] : ''

  const initials =
    `${(form.prenom || ' ')[0]}${(form.nom || ' ')[0]}`.toUpperCase()

  const modePaiement: ModePaiement =
    form.moyen_paiement?.mode_principal || ''

  if (loading) return <LoadingBlock />

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <Link
        to="/app/employes"
        className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] font-semibold text-ink-500 hover:text-ink-900 transition-colors group"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />{tt("Tous les employés")}</Link>

      <header className="relative panel overflow-hidden animate-slide-up">
        <div className="relative flex items-start justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div className="flex items-start gap-5 min-w-0">
            <div className="relative shrink-0 group">
              {profilePhotoUrl || form.photo_b64 ? (
                <img
                  src={
                    profilePhotoUrl ||
                    `data:image/png;base64,${form.photo_b64}`
                  }
                  className="h-20 w-20 object-cover rounded-lg shadow-raise border-2 border-accent-500"
                  alt=""
                />
              ) : (
                <div className="h-20 w-20 rounded-lg bg-white flex items-center justify-center font-display text-2xl font-bold text-ink-900 shadow-raise border-2 border-accent-500">
                  {initials.trim() || '—'}
                </div>
              )}

              {!isNew && (
                <span
                  className={[
                    'absolute -bottom-1 -end-1 h-4 w-4 rounded-full border-2 border-white shadow-flat',
                    form.actif ? 'bg-success' : 'bg-ink-400',
                  ].join(' ')}
                  aria-label={form.actif ? tt("Actif") : tt("Inactif")}
                />
              )}

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="absolute inset-0 flex items-center justify-center rounded-lg bg-ink-900/55 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                title={
                  profilePhotoUrl || form.photo_b64
                    ? tt("Changer la photo")
                    : tt("Ajouter une photo")
                }
              >
                <Camera className="h-5 w-5" strokeWidth={2.2} />
              </button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  onPickProfilePhoto(event.target.files?.[0])

                  if (photoInputRef.current) {
                    photoInputRef.current.value = ''
                  }
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="label-micro mb-3 flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-accent-600" />
                {isNew ? tt("Création de fiche") : tt("Fiche employé")}
              </div>

              <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
                {isNew ? tt("Nouvel employé") : `${form.prenom} ${form.nom}`}
              </h1>

              {!isNew && (
                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[11px] font-semibold text-ink-700 bg-white border border-ink-200 rounded px-2 py-0.5 shadow-flat">
                    {(form.id || id || '').slice(0, 8).toUpperCase()}
                  </span>

                  {form.poste && <span className="tag">{form.poste}</span>}

                  {form.departement && (
                    <span className="tag-accent">{form.departement}</span>
                  )}

                  <span className={form.actif ? 'tag-success' : 'tag'}>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        form.actif ? 'bg-success' : 'bg-ink-400'
                      }`}
                    />
                    {form.actif ? tt("Actif") : tt("Inactif")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isNew && (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to={`/app/badge?emp=${id}`}>
                    <IdCard className="h-3.5 w-3.5" />{tt("Badge")}</Link>
                </Button>

                <Button variant="outline" size="sm" onClick={toggleActif}>
                  <Power className="h-3.5 w-3.5" />
                  {form.actif ? tt("Désactiver") : tt("Activer")}
                </Button>

                <Button variant="danger" size="sm" onClick={remove}>
                  <Trash2 className="h-3.5 w-3.5" />{tt("Supprimer")}</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 lg:gap-8">
        <main className="space-y-6">
          <FormSection
            step="1"
            eyebrow={tt("Identité")}
            title={tt("Informations générales")}
            icon={User}
          >
            <div className="panel p-4 lg:p-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <Link
                to="/app/employes"
                className="inline-flex items-center justify-center h-10 px-4 rounded-md border border-ink-200 bg-white text-sm font-semibold text-ink-800 shadow-flat hover:text-ink-900"
              >{tt("Annuler")}</Link>

              <Button
                variant="accent"
                size="md"
                onClick={save}
                loading={saving}
                className="sm:min-w-[190px]"
              >
                <Save className="h-3.5 w-3.5" />
                {isNew ? tt("Créer la fiche") : tt("Enregistrer les modifications")}
              </Button>
            </div>
            <Grid cols={2}>
              <Field label={tt("Prénom")} required>
                <Input
                  value={form.prenom || ''}
                  onChange={(event) => update('prenom', event.target.value)}
                />
              </Field>

              <Field label={tt("Nom")} required>
                <Input
                  value={form.nom || ''}
                  onChange={(event) => update('nom', event.target.value)}
                />
              </Field>

              <Field label={tt("Poste")}>
                <Input
                  value={form.poste || ''}
                  onChange={(event) => update('poste', event.target.value)}
                />
              </Field>

              <Field label={tt("Département")}>
                <Select
                  value={form.departement || ''}
                  onChange={(event) =>
                    update('departement', event.target.value)
                  }
                >
                  <option value="">—</option>
                  {DEPARTEMENTS.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={tt("Type de contrat")}>
                <Select
                  value={form.type_contrat || 'CDI'}
                  onChange={(event) =>
                    update('type_contrat', event.target.value)
                  }
                >
                  {CONTRATS.map((contract) => (
                    <option key={contract} value={contract}>
                      {contract}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={tt("Durée du contrat")} hint={tt("Ex. 12 mois pour un CDD")}>
                <Input
                  value={form.duree_contrat || ''}
                  onChange={(event) =>
                    update('duree_contrat', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Date d'embauche")}>
                <Input
                  type="date"
                  value={form.date_embauche || ''}
                  onChange={(event) =>
                    update('date_embauche', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Fin période d'essai")}>
                <Input
                  type="date"
                  value={form.date_fin_periode_essai || ''}
                  onChange={(event) =>
                    update('date_fin_periode_essai', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Mode de travail")}>
                <Select
                  value={form.mode_travail || 'presentiel'}
                  onChange={(event) =>
                    update('mode_travail', event.target.value)
                  }
                >
                  {MODES_TRAVAIL.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={tt("Contrat signé")}>
                <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.contrat_signe)}
                    onChange={(event) =>
                      update('contrat_signe', event.target.checked ? 1 : 0)
                    }
                    className="h-4 w-4 accent-accent-500"
                  />
                  <span className="text-sm text-ink-800">
                    {form.contrat_signe ? tt("Oui") : tt("Non")}
                  </span>
                </label>
              </Field>
            </Grid>
          </FormSection>

          <FormSection
            step="2"
            eyebrow={tt("Rémunération")}
            title={tt("Salaire & mode de calcul")}
            icon={Wallet}
          >
            <Grid cols={2}>
              <Field label={tt("Mode de salaire")}>
                <Select
                  value={form.mode_salaire || 'fixe'}
                  onChange={(event) =>
                    update('mode_salaire', event.target.value)
                  }
                >
                  <option value="fixe">{tt("Fixe (mensuel)")}</option>
                  <option value="horaire">{tt("Horaire")}</option>
                </Select>
              </Field>

              <Field label={tt("Horaire affiché")}>
                <Input
                  value={form.horaire || ''}
                  onChange={(event) => update('horaire', event.target.value)}
                  placeholder={tt("08h00 – 17h00")}
                />
              </Field>

              <Field label={tt("Salaire")} hint={tt("Brut mensuel")}>
                <Input
                  value={form.salaire || ''}
                  onChange={(event) => update('salaire', event.target.value)}
                  placeholder="—"
                />
              </Field>

              {form.mode_salaire === 'horaire' && (
                <Field label={tt("Taux horaire")} hint={tt("FCFA / heure")} required>
                  <Input
                    type="number"
                    value={form.taux_horaire || ''}
                    onChange={(event) =>
                      update('taux_horaire', event.target.value)
                    }
                    placeholder="3500"
                  />
                </Field>
              )}
            </Grid>
          </FormSection>

          <FormSection
            step="3"
            eyebrow={tt("Planning")}
            title={tt("Horaires de référence")}
            icon={Clock}
          >
            <Grid cols={4}>
              <Field label={tt("Arrivée")}>
                <Input
                  type="time"
                  value={form.heure_arrivee_prevue || ''}
                  onChange={(event) =>
                    update('heure_arrivee_prevue', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Pause")}>
                <Input
                  type="time"
                  value={form.heure_pause_prevue || ''}
                  onChange={(event) =>
                    update('heure_pause_prevue', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Durée pause")} hint={tt("Minutes")}>
                <Input
                  type="number"
                  value={form.duree_pause_min || 0}
                  onChange={(event) =>
                    update(
                      'duree_pause_min',
                      parseInt(event.target.value || '0', 10),
                    )
                  }
                />
              </Field>

              <Field label={tt("Départ")}>
                <Input
                  type="time"
                  value={form.heure_depart_prevue || ''}
                  onChange={(event) =>
                    update('heure_depart_prevue', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Jours off")} className="sm:col-span-2">
                <Input
                  value={form.jours_off || ''}
                  onChange={(event) => update('jours_off', event.target.value)}
                  placeholder={tt("Sam, Dim")}
                />
              </Field>

              <Field label={tt("Droit aux congés")} className="sm:col-span-2">
                <Input
                  value={form.droit_conge || ''}
                  onChange={(event) =>
                    update('droit_conge', event.target.value)
                  }
                  placeholder={tt("30 jours/an")}
                />
              </Field>
            </Grid>
          </FormSection>

          <FormSection
            step="4"
            eyebrow={tt("Paie")}
            title={tt("Régime de paiement")}
            icon={Users2}
          >
            <Field
              label={tt("Régime appliqué")}
              hint={tt("Définit les règles de paie applicables.")}
            >
              <div className="flex items-stretch gap-2">
                <Select
                  value={form.regime_id || ''}
                  onChange={(event) =>
                    update('regime_id', event.target.value)
                  }
                  className="flex-1"
                >
                  <option value="">{tt("— Régime par défaut —")}</option>

                  {regimeOptions.map((regime) => (
                    <option key={regime.id} value={regime.id}>
                      {regime.libelle} ({regime.code})
                    </option>
                  ))}
                </Select>

                <Button asChild variant="outline" size="md">
                  <Link to="/app/paie/regimes" title={tt("Gérer les régimes")}>
                    <Plus className="h-3.5 w-3.5" />{tt("Nouveau")}</Link>
                </Button>
              </div>
            </Field>

            {selectedRegime && (
              <div className="mt-4 rounded-md border border-accent-400 bg-accent-50 p-4">
                <div className="flex items-start gap-3">
                  <Users2 className="h-5 w-5 text-accent-700 shrink-0" />

                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-bold text-accent-700 tracking-wider">
                      {selectedRegime.code}
                    </div>

                    <div className="font-display text-lg font-bold text-ink-900">
                      {selectedRegime.libelle}
                    </div>

                    {selectedRegime.description && (
                      <p className="text-[12px] text-ink-600 mt-1">
                        {selectedRegime.description}
                      </p>
                    )}
                  </div>

                  <Link
                    to="/app/paie/regimes"
                    className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 inline-flex items-center gap-1"
                  >{tt("Gérer")}<ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </FormSection>

          <FormSection
            step="5"
            eyebrow={tt("Paie")}
            title={tt("Moyen de paiement")}
            icon={Banknote}
          >
            <div className="space-y-4">
              <Field label={tt("Mode principal")}>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      value: 'virement_bancaire',
                      label: tt("Virement"),
                      Icon: Banknote,
                    },
                    {
                      value: 'mobile_money',
                      label: tt("Mobile Money"),
                      Icon: Smartphone,
                    },
                    {
                      value: 'especes',
                      label: tt("Espèces"),
                      Icon: Coins,
                    },
                  ].map(({ value, label, Icon }) => {
                    const active = modePaiement === value

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => updateMp('mode_principal', value)}
                        className={`flex items-center gap-2 px-3 h-11 rounded-md border bg-white shadow-flat text-start ${
                          active
                            ? 'border-accent-500 bg-accent-50'
                            : 'border-ink-200'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-ink-700" />
                        <span className="text-sm font-semibold text-ink-900">
                          {label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </Field>

              {modePaiement === 'virement_bancaire' && (
                <Grid cols={2}>
                  <Field label={tt("Banque")}>
                    <Input
                      value={form.moyen_paiement?.banque_nom || ''}
                      onChange={(event) =>
                        updateMp('banque_nom', event.target.value)
                      }
                      placeholder={tt("CBAO")}
                    />
                  </Field>

                  <Field label={tt("Code banque")}>
                    <Input
                      value={form.moyen_paiement?.banque_code || ''}
                      onChange={(event) =>
                        updateMp('banque_code', event.target.value)
                      }
                    />
                  </Field>

                  <Field label={tt("Code agence")}>
                    <Input
                      value={form.moyen_paiement?.agence_code || ''}
                      onChange={(event) =>
                        updateMp('agence_code', event.target.value)
                      }
                    />
                  </Field>

                  <Field label={tt("Numéro de compte")}>
                    <Input
                      value={form.moyen_paiement?.numero_compte || ''}
                      onChange={(event) =>
                        updateMp('numero_compte', event.target.value)
                      }
                    />
                  </Field>

                  <Field label={tt("Clé RIB")}>
                    <Input
                      value={form.moyen_paiement?.cle_rib || ''}
                      onChange={(event) =>
                        updateMp('cle_rib', event.target.value)
                      }
                    />
                  </Field>

                  <Field label={tt("Intitulé du compte")}>
                    <Input
                      value={form.moyen_paiement?.intitule_compte || ''}
                      onChange={(event) =>
                        updateMp('intitule_compte', event.target.value)
                      }
                    />
                  </Field>
                </Grid>
              )}

              {modePaiement === 'mobile_money' && (
                <Grid cols={2}>
                  <Field label={tt("Opérateur")}>
                    <Select
                      value={form.moyen_paiement?.operateur_mobile || ''}
                      onChange={(event) =>
                        updateMp('operateur_mobile', event.target.value)
                      }
                    >
                      <option value="">—</option>
                      <option value="Wave">{tt("Wave")}</option>
                      <option value="Orange Money">{tt("Orange Money")}</option>
                      <option value="Free Money">{tt("Free Money")}</option>
                      <option value="Wizall">{tt("Wizall")}</option>
                    </Select>
                  </Field>

                  <Field label={tt("Numéro Mobile Money")}>
                    <Input
                      value={form.moyen_paiement?.numero_mobile_money || ''}
                      onChange={(event) =>
                        updateMp('numero_mobile_money', event.target.value)
                      }
                      placeholder="77 123 45 67"
                    />
                  </Field>

                  <Field label={tt("Titulaire du compte")} className="sm:col-span-2">
                    <Input
                      value={form.moyen_paiement?.nom_titulaire_mobile || ''}
                      onChange={(event) =>
                        updateMp('nom_titulaire_mobile', event.target.value)
                      }
                    />
                  </Field>
                </Grid>
              )}

              {modePaiement === 'especes' && (
                <Field label={tt("Adresse de remise")}>
                  <Input
                    value={
                      form.moyen_paiement?.paiement_especes_adresse || ''
                    }
                    onChange={(event) =>
                      updateMp(
                        'paiement_especes_adresse',
                        event.target.value,
                      )
                    }
                    placeholder={tt("Siège Dakar")}
                  />
                </Field>
              )}

              {!modePaiement && (
                <EmptyResource
                  icon={Banknote}
                  label={tt("Choisis un moyen de paiement pour afficher les informations correspondantes.")}
                />
              )}
            </div>
          </FormSection>

          <FormSection
            step="6"
            eyebrow={tt("Coordonnées")}
            title={tt("Contact & état civil")}
            icon={Phone}
          >
            <Grid cols={2}>
              <Field label={tt("Téléphone")}>
                <Input
                  value={form.telephone || ''}
                  onChange={(event) => update('telephone', event.target.value)}
                />
              </Field>

              <Field label={tt("Email")}>
                <Input
                  type="email"
                  value={form.email || ''}
                  onChange={(event) => update('email', event.target.value)}
                />
              </Field>

              <Field label={tt("Adresse")} className="sm:col-span-2">
                <Textarea
                  value={form.adresse || ''}
                  onChange={(event) => update('adresse', event.target.value)}
                />
              </Field>

              <Field label={tt("Date de naissance")}>
                <Input
                  type="date"
                  value={form.date_naissance || ''}
                  onChange={(event) =>
                    update('date_naissance', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Lieu de naissance")}>
                <Input
                  value={form.lieu_naissance || ''}
                  onChange={(event) =>
                    update('lieu_naissance', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Nationalité")} className="sm:col-span-2">
                <Select
                  value={form.nationalite || ''}
                  onChange={(event) =>
                    update('nationalite', event.target.value)
                  }
                >
                  <option value="">—</option>
                  {NATIONALITES.map((nationality) => (
                    <option key={nationality} value={nationality}>
                      {nationality}
                    </option>
                  ))}
                </Select>
              </Field>
            </Grid>
          </FormSection>

          <FormSection
            step="7"
            eyebrow={tt("Documents")}
            title={tt("Pièce d'identité")}
            icon={FileSignature}
          >
            <Grid cols={3}>
              <Field label={tt("Type de pièce")}>
                <Select
                  value={form.type_piece || ''}
                  onChange={(event) =>
                    update('type_piece', event.target.value)
                  }
                >
                  <option value="">—</option>
                  {TYPES_PIECE.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={tt("Numéro de pièce")}>
                <Input
                  value={form.num_piece || ''}
                  onChange={(event) => update('num_piece', event.target.value)}
                />
              </Field>

              <Field label={tt("Date d'expiration")}>
                <Input
                  type="date"
                  value={form.date_expiration_piece || ''}
                  onChange={(event) =>
                    update('date_expiration_piece', event.target.value)
                  }
                />
              </Field>
            </Grid>
          </FormSection>

          <FormSection
            step="8"
            eyebrow={tt("Urgence")}
            title={tt("Contact d'urgence")}
            icon={AlertTriangle}
          >
            <Grid cols={3}>
              <Field label={tt("Nom complet")}>
                <Input
                  value={form.contact_urgence_nom || ''}
                  onChange={(event) =>
                    update('contact_urgence_nom', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Téléphone")}>
                <Input
                  value={form.contact_urgence_tel || ''}
                  onChange={(event) =>
                    update('contact_urgence_tel', event.target.value)
                  }
                />
              </Field>

              <Field label={tt("Lien de parenté")}>
                <Input
                  value={form.contact_urgence_lien || ''}
                  onChange={(event) =>
                    update('contact_urgence_lien', event.target.value)
                  }
                  placeholder={tt("Père, conjoint…")}
                />
              </Field>
            </Grid>
          </FormSection>

          {!isNew && (
            <FormSection
              step="9"
              eyebrow={tt("Performance")}
              title={tt("Évaluation & KPI")}
              icon={Award}
            >
              <Grid cols={2}>
                <Field label={tt("Score d'évaluation")} hint={tt("Entre 0 et 5")}>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    max={5}
                    value={form.score_evaluation ?? ''}
                    onChange={(event) =>
                      update('score_evaluation', event.target.value)
                    }
                  />
                </Field>

                <Field label={tt("KPI mensuel atteint")}>
                  <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.kpi_atteint)}
                      onChange={(event) =>
                        update('kpi_atteint', event.target.checked)
                      }
                      className="h-4 w-4 accent-accent-500"
                    />

                    <span className="text-sm text-ink-800">
                      {form.kpi_atteint
                        ? tt("Objectifs atteints")
                        : tt("Non atteint")}
                    </span>
                  </label>
                </Field>
              </Grid>
            </FormSection>
          )}

          <FormSection
            step="10"
            eyebrow={tt("Photos")}
            title={tt("Photos de l'employé")}
            icon={ImageIcon}
          >
            {isNew ? (
              <div className="space-y-4">
                <input
                  ref={photosInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files || [])

                    setPendingPhotos((current) => [...current, ...files])

                    if (photosInputRef.current) {
                      photosInputRef.current.value = ''
                    }
                  }}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => photosInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />{tt("Sélectionner des photos")}</Button>

                {pendingPhotos.length === 0 ? (
                  <EmptyResource
                    icon={ImageIcon}
                    label={tt("Aucune photo sélectionnée")}
                  />
                ) : (
                  <PendingFileList
                    files={pendingPhotos}
                    icon={ImageIcon}
                    onRemove={(index) =>
                      setPendingPhotos((files) =>
                        files.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  />
                )}
              </div>
            ) : loadingFiles ? (
              <LoadingBlock />
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={uploadingPhoto}
                    onClick={() => photosInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />{tt("Ajouter des photos")}</Button>

                  <input
                    ref={photosInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => {
                      uploadAdditionalPhotos(event.target.files)

                      if (photosInputRef.current) {
                        photosInputRef.current.value = ''
                      }
                    }}
                  />
                </div>

                {photos.length === 0 ? (
                  <EmptyResource
                    icon={ImageIcon}
                    label={tt("Aucune photo enregistrée")}
                  />
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {photos.map((photo) => (
                      <article
                        key={photo.id}
                        className="rounded-md border border-ink-200 bg-white shadow-flat overflow-hidden"
                      >
                        <div className="aspect-square bg-ink-50 flex items-center justify-center overflow-hidden">
                          {photoUrls[photo.id] ? (
                            <img
                              src={photoUrls[photo.id]}
                              alt={
                                photo.description ||
                                photo.filename ||
                                tt("Photo employé")
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-7 w-7 text-ink-400" />
                          )}
                        </div>

                        <div className="p-3 space-y-2">
                          <div className="text-[11px] font-semibold text-ink-900 truncate">
                            {photo.filename || photo.type_photo || photo.id}
                          </div>

                          {photo.description && (
                            <p className="text-[11px] text-ink-500 truncate">
                              {photo.description}
                            </p>
                          )}

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => downloadPhoto(photo)}
                              className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 inline-flex items-center gap-1"
                            >
                              <Download className="h-3 w-3" />{tt("Télécharger")}</button>

                            <button
                              type="button"
                              onClick={() => removePhoto(photo.id)}
                              className="text-[11px] font-semibold text-danger hover:text-ink-900 inline-flex items-center gap-1"
                            >
                              <Trash2 className="h-3 w-3" />{tt("Supprimer")}</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </FormSection>

          <FormSection
            step="11"
            eyebrow={tt("Documents")}
            title={tt("Documents de l'employé")}
            icon={FileText}
          >
            {isNew ? (
              <div className="space-y-4">
                <input
                  ref={documentsInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files || [])

                    setPendingDocuments((current) => [...current, ...files])

                    if (documentsInputRef.current) {
                      documentsInputRef.current.value = ''
                    }
                  }}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => documentsInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />{tt("Sélectionner des documents")}</Button>

                {pendingDocuments.length === 0 ? (
                  <EmptyResource
                    icon={FileText}
                    label={tt("Aucun document sélectionné")}
                  />
                ) : (
                  <PendingFileList
                    files={pendingDocuments}
                    icon={FileText}
                    onRemove={(index) =>
                      setPendingDocuments((files) =>
                        files.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  />
                )}
              </div>
            ) : loadingFiles ? (
              <LoadingBlock />
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    loading={uploadingDocument}
                    onClick={() => documentsInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />{tt("Ajouter un document")}</Button>

                  <input
                    ref={documentsInputRef}
                    type="file"
                    className="hidden"
                    onChange={(event) => {
                      addDocument(event.target.files?.[0])

                      if (documentsInputRef.current) {
                        documentsInputRef.current.value = ''
                      }
                    }}
                  />

                  <input
                    ref={replacementDocumentInputRef}
                    type="file"
                    className="hidden"
                    onChange={(event) => {
                      replaceDocument(event.target.files?.[0])

                      if (replacementDocumentInputRef.current) {
                        replacementDocumentInputRef.current.value = ''
                      }
                    }}
                  />
                </div>

                {documents.length === 0 ? (
                  <EmptyResource
                    icon={FileText}
                    label={tt("Aucun document enregistré")}
                  />
                ) : (
                  <div className="space-y-2">
                    {documents.map((document) => (
                      <article
                        key={document.id}
                        className="flex items-center gap-3 rounded-md border border-ink-200 bg-white shadow-flat p-3"
                      >
                        <div className="h-10 w-10 rounded-md bg-ink-100 flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4 text-ink-700" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-ink-900 truncate">
                            {document.filename || document.id}
                          </div>

                          <div className="text-[11px] font-mono text-ink-500">
                            {document.mime_type || '—'}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => downloadDocument(document)}
                            className="p-2 text-ink-600 hover:text-ink-900"
                            title={tt("Télécharger")}
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              chooseDocumentReplacement(document.id)
                            }
                            className="p-2 text-ink-600 hover:text-ink-900"
                            title={tt("Remplacer")}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeDocument(document.id)}
                            className="p-2 text-danger hover:text-ink-900"
                            title={tt("Supprimer")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </FormSection>

          <FormSection
            step="12"
            eyebrow={tt("Données complémentaires")}
            title={tt("Champs personnalisés")}
            icon={Sparkles}
          >
            {!isNew && loadingFiles ? (
              <LoadingBlock />
            ) : (
              <div className="space-y-4">
                <div className="rounded-md border border-ink-200 bg-ink-50/40 px-3 py-2.5 text-[12px] text-ink-600">{tt("Ajoute les informations propres à cet employé : matricule, équipement attribué, référence interne, niveau, etc.")}</div>

                <div className="space-y-3">
                  {extraPairs.map((pair, index) => (
                    <div
                      key={index}

                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3"
                    >
                      <Input
                        value={pair.key}
                        placeholder={tt("Clé — ex. Matricule interne")}
                        onChange={(event) =>
                          updateExtraPair(index, 'key', event.target.value)
                        }
                      />

                      <Input
                        value={pair.value}
                        placeholder={tt("Valeur — ex. RH-2026-041")}
                        onChange={(event) =>
                          updateExtraPair(index, 'value', event.target.value)
                        }
                      />

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeExtraPair(index)}
                        title={tt("Supprimer ce champ")}
                        className="sm:self-start"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addExtraPair}
                  >
                    <Plus className="h-3.5 w-3.5" />{tt("Ajouter un champ")}</Button>

                  {!isNew && (
                    <Button
                      variant="accent"
                      size="sm"
                      loading={savingExtraFields}
                      onClick={saveExtraFields}
                    >
                      <Save className="h-3.5 w-3.5" />{tt("Enregistrer les champs")}</Button>
                  )}
                </div>
              </div>
            )}
          </FormSection>
        </main>

      </div>
    </div>
  )
}

function FormSection({
  step,
  eyebrow,
  title,
  icon: Icon,
  children,
}: {
  step: string
  eyebrow: string
  title: string
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <section className="panel p-6 lg:p-7 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-md bg-accent-400 flex items-center justify-center text-ink-900 shrink-0 shadow-raise relative">
          <Icon className="h-4.5 w-4.5" strokeWidth={2.4} />

          <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
            {step}
          </span>
        </div>

        <div className="flex-1 section-rule mb-0 pb-3">
          <div className="label-micro mb-1">{eyebrow}</div>
          <h2 className="section-title text-2xl">{title}</h2>
        </div>
      </div>

      {children}
    </section>
  )
}

function Grid({
  cols,
  children,
}: {
  cols: 2 | 3 | 4
  children: React.ReactNode
}) {
  const classes =
    cols === 4
      ? 'sm:grid-cols-4'
      : cols === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2'

  return (
    <div className={`grid grid-cols-1 ${classes} gap-x-6 gap-y-5`}>
      {children}
    </div>
  )
}

function EmptyResource({
  icon: Icon,
  label,
}: {
  icon: React.ElementType
  label: string
}) {
  return (
    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-6 text-center">
      <Icon className="h-5 w-5 text-ink-400 mx-auto mb-2" />
      <div className="label-micro">{label}</div>
    </div>
  )
}

function PendingFileList({
  files,
  icon: Icon,
  onRemove,
}: {
  files: File[]
  icon: React.ElementType
  onRemove: (index: number) => void
}) {
  return (
    <div className="space-y-2">
      {files.map((file, index) => (
        <article
          key={`${file.name}-${file.lastModified}-${index}`}
          className="flex items-center gap-3 rounded-md border border-ink-200 bg-white p-3"
        >
          <div className="h-10 w-10 rounded-md bg-ink-100 flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4 text-ink-700" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-900">
              {file.name}
            </p>

            <p className="text-[11px] font-mono text-ink-500">
              {file.type || tt("Type inconnu")}{" "}{tt("· {{ceil}} Ko", { ceil: Math.ceil(file.size / 1024) })}</p>
          </div>

          <button
            type="button"
            className="p-2 text-danger hover:text-ink-900"
            onClick={() => onRemove(index)}
            title={tt("Retirer {{name}}", { name: file.name })}
            aria-label={tt("Retirer {{name}}", { name: file.name })}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </article>
      ))}
    </div>
  )
}



function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}