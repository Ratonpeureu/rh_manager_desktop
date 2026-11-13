import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Banknote,
  CalendarDays,
  Clock,
  Coins,
  Download,
  Edit3,
  FileSignature,
  FileText,
  IdCard,
  ImageIcon,
  Phone,
  User,
  Users2,
  Wallet,
} from 'lucide-react'

import { LoadingBlock } from '@/components/ui/Spinner'
import { Button } from '@/components/ui/Button'
import {
  downloadEmployeeDocument,
  downloadEmployeePhoto,
  getEmployeeFull,
  type EmployeeFileMeta,
} from '@/lib/api_routes/emp_api'
import { tt } from '@/i18n/translate';

type ApiRecord = Record<string, unknown>

export default function DetailEmployeProfilPage() {
  const { id } = useParams<{ id: string }>()

  const [loading, setLoading] = useState(true)
  const [employee, setEmployee] = useState<ApiRecord | null>(null)
  const [regime, setRegime] = useState<ApiRecord | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<ApiRecord | null>(null)
  const [extraFields, setExtraFields] = useState<ApiRecord>({})
  const [configured, setConfigured] = useState<ApiRecord>({})
  const [documents, setDocuments] = useState<EmployeeFileMeta[]>([])
  const [photos, setPhotos] = useState<EmployeeFileMeta[]>([])
  const [loadingError, setLoadingError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setLoadingError(tt("Identifiant employé introuvable."))
      return
    }

    let cancelled = false

    const loadProfile = async () => {
      setLoading(true)
      setLoadingError(null)

      try {
        const fullResponse = await getEmployeeFull(id)

        if (cancelled) return

        const result = asRecord(fullResponse)
        const employeeData = asRecord(result?.employe)

        if (!employeeData) {
          throw new Error(
            tt("Le Aucun données de l’employé."),
          )
        }

        setEmployee(employeeData)
        setRegime(asRecord(result?.regime))
        setPaymentMethod(asRecord(result?.moyen_paiement))
        setExtraFields(asRecord(result?.extra_fields) ?? {})
        setConfigured(asRecord(result?.configured) ?? {})
        setPhotos(
          Array.isArray(result?.photos)
            ? (result.photos as EmployeeFileMeta[])
            : [],
        )
        setDocuments(
          Array.isArray(result?.documents)
            ? (result.documents as EmployeeFileMeta[])
            : [],
        )
      } catch (error: unknown) {
        if (cancelled) return

        const message = getErrorMessage(
          error,
          'Erreur de chargement de la fiche employé.',
        )

        setLoadingError(message)
        toast.error(message)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      cancelled = true
    }
  }, [id])

  const downloadPhoto = async (photo: EmployeeFileMeta) => {
    if (!id) return

    try {
      const file = await downloadEmployeePhoto(id, photo.id)

      saveBlob(file.blob, file.filename || `photo_${photo.id}`)
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Erreur lors du téléchargement.'))
    }
  }

  const downloadDocument = async (document: EmployeeFileMeta) => {
    if (!id) return

    try {
      const file = await downloadEmployeeDocument(id, document.id)

      saveBlob(file.blob, file.filename || `document_${document.id}`)
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Erreur lors du téléchargement.'))
    }
  }

  if (loading) {
    return <LoadingBlock />
  }

  if (!employee || !id) {
    return (
      <div className="space-y-6 pb-16 animate-fade-in">
        <Link
          to="/app/employes"
          className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] font-semibold text-ink-500 hover:text-ink-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />{tt("Tous les employés")}</Link>

        <section className="panel p-6">
          <p className="text-sm text-ink-700">
            {loadingError || tt("Aucune donnée employé.")}
          </p>
        </section>
      </div>
    )
  }

  const fullName = [employee.prenom, employee.nom]
    .filter(isDisplayValue)
    .join(' ')

  const initials = `${firstCharacter(employee.prenom)}${firstCharacter(
    employee.nom,
  )}`.toUpperCase()

  const photoB64 = stringValue(employee.photo_b64)
  const isActive = Boolean(employee.actif)

  return (
    <div className="space-y-6 pb-16 animate-fade-in">
      <Link
        to="/app/employes"
        className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] font-semibold text-ink-500 hover:text-ink-900 transition-colors group"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />{tt("Tous les employés")}</Link>

      <header className="panel overflow-hidden animate-slide-up">
        <div className="flex flex-col gap-6 px-6 py-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div className="flex items-start gap-5 min-w-0">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white flex items-center justify-center font-display text-2xl font-bold text-ink-900 shadow-raise border-2 border-accent-500">
              {photoB64 ? (
                <img
                  src={`data:image/jpeg;base64,${photoB64}`}
                  alt={`Photo de ${fullName || 'l’employé'}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials.trim() || <User className="h-7 w-7" />
              )}

              <span
                className={[
                  'absolute bottom-1 end-1 h-3.5 w-3.5 rounded-full border-2 border-white shadow-flat',
                  isActive ? 'bg-success' : 'bg-ink-400',
                ].join(' ')}
                aria-label={isActive ? tt("Actif") : tt("Inactif")}
              />
            </div>

            <div className="min-w-0">
              <div className="label-micro mb-3">{tt("Fiche employé")}</div>

              <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
                {fullName || tt("Employé")}
              </h1>

              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-ink-700 bg-white border border-ink-200 rounded px-2 py-0.5 shadow-flat">
                  {String(employee.id || id).slice(0, 8).toUpperCase()}
                </span>

                {isDisplayValue(employee.poste) && (
                  <span className="tag">{String(employee.poste)}</span>
                )}

                {isDisplayValue(employee.departement) && (
                  <span className="tag-accent">
                    {String(employee.departement)}
                  </span>
                )}

                <span className={isActive ? 'tag-success' : 'tag'}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-success' : 'bg-ink-400'
                    }`}
                  />
                  {isActive ? tt("Actif") : tt("Inactif")}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="md">
              <Link to={`/app/badge?emp=${id}`}>
                <IdCard className="h-3.5 w-3.5" />{tt("Badge")}</Link>
            </Button>

            <Button asChild variant="accent" size="md">
              <Link to={`/app/employes/${id}/modifier`}>
                <Edit3 className="h-3.5 w-3.5" />{tt("Modifier la fiche")}</Link>
            </Button>
          </div>
        </div>
      </header>

      <ProfileSection
        step="1"
        eyebrow={tt("Identité")}
        title={tt("Informations générales")}
        icon={User}
      >
        <ProfileGrid>
          <ProfileField label={tt("Prénom")} value={employee.prenom} />
          <ProfileField label={tt("Nom")} value={employee.nom} />
          <ProfileField label={tt("Poste")} value={employee.poste} />
          <ProfileField label={tt("Département")} value={employee.departement} />
          <ProfileField label={tt("Type de contrat")} value={employee.type_contrat} />
          <ProfileField
            label={tt("Durée du contrat")}
            value={employee.duree_contrat}
          />
          <ProfileField
            label={tt("Date d’embauche")}
            value={employee.date_embauche}
          />
          <ProfileField
            label={tt("Fin période d’essai")}
            value={employee.date_fin_periode_essai}
          />
          <ProfileField
            label={tt("Mode de travail")}
            value={employee.mode_travail}
          />
          <ProfileField
            label={tt("Contrat signé")}
            value={employee.contrat_signe}
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="2"
        eyebrow={tt("Rémunération")}
        title={tt("Salaire & mode de calcul")}
        icon={Wallet}
      >
        <ProfileGrid>
          <ProfileField
            label={tt("Mode de salaire")}
            value={employee.mode_salaire}
          />
          <ProfileField label={tt("Salaire")} value={employee.salaire} />
          <ProfileField
            label={tt("Taux horaire")}
            value={employee.taux_horaire}
          />
          <ProfileField
            label={tt("Horaire affiché")}
            value={employee.horaire}
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="3"
        eyebrow={tt("Planning")}
        title={tt("Horaires de référence")}
        icon={Clock}
      >
        <ProfileGrid columns={4}>
          <ProfileField
            label={tt("Arrivée prévue")}
            value={employee.heure_arrivee_prevue}
          />
          <ProfileField
            label={tt("Pause prévue")}
            value={employee.heure_pause_prevue}
          />
          <ProfileField
            label={tt("Durée pause")}
            value={employee.duree_pause_min}
          />
          <ProfileField
            label={tt("Départ prévu")}
            value={employee.heure_depart_prevue}
          />
          <ProfileField
            label={tt("Jours off")}
            value={employee.jours_off}
            className="sm:col-span-2"
          />
          <ProfileField
            label={tt("Droit aux congés")}
            value={employee.droit_conge}
            className="sm:col-span-2"
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="4"
        eyebrow={tt("Paie")}
        title={tt("Régime de paiement")}
        icon={Users2}
      >
        {regime ? (
          <BackendDataGrid data={regime} />
        ) : (
          <EmptyState label={tt("Aucun régime de paiement.")} />
        )}
      </ProfileSection>

      <ProfileSection
        step="5"
        eyebrow={tt("Paie")}
        title={tt("Moyen de paiement")}
        icon={Banknote}
      >
        {paymentMethod ? (
          <BackendDataGrid data={paymentMethod} />
        ) : (
          <EmptyState label={tt("Aucun moyen de paiement.")} />
        )}
      </ProfileSection>

      <ProfileSection
        step="6"
        eyebrow={tt("Coordonnées")}
        title={tt("Contact & état civil")}
        icon={Phone}
      >
        <ProfileGrid>
          <ProfileField label={tt("Téléphone")} value={employee.telephone} />
          <ProfileField label={tt("Email")} value={employee.email} />
          <ProfileField
            label={tt("Adresse")}
            value={employee.adresse}
            className="sm:col-span-2"
          />
          <ProfileField
            label={tt("Date de naissance")}
            value={employee.date_naissance}
          />
          <ProfileField
            label={tt("Lieu de naissance")}
            value={employee.lieu_naissance}
          />
          <ProfileField
            label={tt("Nationalité")}
            value={employee.nationalite}
            className="sm:col-span-2"
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="7"
        eyebrow={tt("Documents")}
        title={tt("Pièce d’identité")}
        icon={FileSignature}
      >
        <ProfileGrid columns={3}>
          <ProfileField label={tt("Type de pièce")} value={employee.type_piece} />
          <ProfileField
            label={tt("Numéro de pièce")}
            value={employee.num_piece}
          />
          <ProfileField
            label={tt("Date d’expiration")}
            value={employee.date_expiration_piece}
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="8"
        eyebrow={tt("Urgence")}
        title={tt("Contact d’urgence")}
        icon={AlertTriangle}
      >
        <ProfileGrid columns={3}>
          <ProfileField
            label={tt("Nom complet")}
            value={employee.contact_urgence_nom}
          />
          <ProfileField
            label={tt("Téléphone")}
            value={employee.contact_urgence_tel}
          />
          <ProfileField
            label={tt("Lien de parenté")}
            value={employee.contact_urgence_lien}
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="9"
        eyebrow={tt("Performance")}
        title={tt("Évaluation & KPI")}
        icon={Award}
      >
        <ProfileGrid>
          <ProfileField
            label={tt("Score d’évaluation")}
            value={employee.score_evaluation}
          />
          <ProfileField
            label={tt("KPI mensuel atteint")}
            value={employee.kpi_atteint}
          />
        </ProfileGrid>
      </ProfileSection>

      <ProfileSection
        step="10"
        eyebrow={tt("Photos")}
        title={tt("Photos de l’employé")}
        icon={ImageIcon}
      >
        {photos.length === 0 ? (
          <EmptyState label={tt("Aucune photo retournée.")} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {photos.map((photo) => (
              <article
                key={photo.id}
                className="rounded-md border border-ink-200 bg-white shadow-flat overflow-hidden"
              >
                <div className="p-3 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-md bg-ink-100 flex items-center justify-center shrink-0">
                    <ImageIcon className="h-4 w-4 text-ink-700" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-ink-900 truncate">
                      {photo.filename || photo.type_photo || photo.id}
                    </div>

                    {photo.description && (
                      <p className="text-[11px] text-ink-500 truncate">
                        {photo.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-ink-150 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => void downloadPhoto(photo)}
                    className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 inline-flex items-center gap-1"
                  >
                    <Download className="h-3 w-3" />{tt("Télécharger")}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </ProfileSection>

      <ProfileSection
        step="11"
        eyebrow={tt("Documents")}
        title={tt("Documents de l’employé")}
        icon={FileText}
      >
        {documents.length === 0 ? (
          <EmptyState label={tt("Aucun document retourné.")} />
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

                <button
                  type="button"
                  onClick={() => void downloadDocument(document)}
                  className="p-2 text-ink-600 hover:text-ink-900"
                  title={tt("Télécharger")}
                  aria-label={`Télécharger ${
                    document.filename || document.id
                  }`}
                >
                  <Download className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        )}
      </ProfileSection>

      <ProfileSection
        step="12"
        eyebrow={tt("Données complémentaires")}
        title={tt("Champs personnalisés")}
        icon={Coins}
      >
        {Object.keys(extraFields).length === 0 ? (
          <EmptyState label={tt("Aucun champ personnalisé retourné.")} />
        ) : (
          <BackendDataGrid data={extraFields} />
        )}
      </ProfileSection>

      <ProfileSection
        step="13"
        eyebrow={tt("Données système")}
        title={tt("Informations retournées")}
        icon={CalendarDays}
      >
        <ProfileGrid>
          <ProfileField label={tt("Matricule")} value={employee.matricule} />
          <ProfileField
            label={tt("En période d’essai")}
            value={employee.en_periode_essai}
          />
          <ProfileField label={tt("Statut du jour")} value={employee.statut_jour} />
          <ProfileField
            label={tt("Heure d’arrivée du jour")}
            value={employee.heure_arrivee}
          />
          <ProfileField
            label={tt("Heure de départ du jour")}
            value={employee.heure_depart}
          />
          <ProfileField label={tt("Créé le")} value={employee.created_at} />
          <ProfileField label={tt("Email interne")} value={employee.email_interne} />
          <ProfileField
            label={tt("Régime configuré")}
            value={configured.regime}
          />
          <ProfileField
            label={tt("Moyen de paiement configuré")}
            value={configured.moyen_paiement}
          />
        </ProfileGrid>
      </ProfileSection>
    </div>
  )
}

function ProfileSection({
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
          <Icon className="h-5 w-5" strokeWidth={2.4} />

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

function ProfileGrid({
  columns = 2,
  children,
}: {
  columns?: 2 | 3 | 4
  children: React.ReactNode
}) {
  const columnsClass =
    columns === 4
      ? 'sm:grid-cols-4'
      : columns === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2'

  return (
    <dl className={`grid grid-cols-1 ${columnsClass} gap-x-6 gap-y-5`}>
      {children}
    </dl>
  )
}

function ProfileField({
  label,
  value,
  className = '',
}: {
  label: string
  value: unknown
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="label-micro mb-1">{label}</dt>

      <dd className="min-h-10 flex items-center rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-900 shadow-flat break-words whitespace-pre-wrap">
        {formatValue(value)}
      </dd>
    </div>
  )
}

function BackendDataGrid({ data }: { data: ApiRecord }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
      {Object.entries(data).map(([key, value]) => (
        <div key={key}>
          <dt className="label-micro mb-1">{formatBackendKey(key)}</dt>

          <dd className="min-h-10 flex items-center rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-900 shadow-flat break-words whitespace-pre-wrap">
            {formatValue(value)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-6 text-center">
      <div className="label-micro">{label}</div>
    </div>
  )
}

function asRecord(value: unknown): ApiRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as ApiRecord
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function isDisplayValue(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function firstCharacter(value: unknown): string {
  return isDisplayValue(value) ? String(value).trim().charAt(0) : ''
}

function formatBackendKey(key: string): string {
  return key.replace(/_/g, ' ')
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  if (typeof value === 'boolean') {
    return value ? 'Oui' : 'Non'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  if (value === 1) {
    return 'Oui'
  }

  if (value === 0) {
    return 'Non'
  }

  return String(value)
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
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