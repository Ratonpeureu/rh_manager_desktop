import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { Select } from '@/components/ui/Field'
import type { GenererOptions, RapportSignatures, SignaturesParRole } from '@/lib/document_temp_api'
import { libelleRole, messageHumain } from './docxRender'
import { elementsDuSignataire, type ScannedElementDTO } from './signaturesApi'
import { resumeRapport } from './signaturesVm'
import { tt } from '@/i18n/translate';

export interface SignataireOption {
  id: string
  label: string
}

export const ROLES_PAR_DEFAUT = ['employe', 'directeur', 'rh']

export interface OptionsSignatures {
  actif: boolean
  obligatoire: boolean
  roles: SignaturesParRole // rôle → ids d'éléments (signature et/ou tampon)
}

export const OPTIONS_SIGNATURES_VIDES: OptionsSignatures = { actif: false, obligatoire: false, roles: {} }

export const nbElementsChoisis = (roles: SignaturesParRole) =>
  Object.values(roles).reduce((n, ids) => n + ids.length, 0)

/** À étaler dans l'appel : documentGenerer(tid, eid, { ...autres, ...versOptionsGeneration(opts) }) */
export function versOptionsGeneration(
  o: OptionsSignatures,
): Pick<GenererOptions, 'apposer_signatures' | 'signatures' | 'signatures_obligatoires'> {
  if (!o.actif) return {}
  const signatures = Object.fromEntries(Object.entries(o.roles).filter(([, ids]) => ids.length > 0))
  return {
    apposer_signatures: Object.keys(signatures).length > 0,
    signatures,
    signatures_obligatoires: o.obligatoire,
  }
}

/** Toast de résultat après génération. */
export function annoncerRapportSignatures(r: RapportSignatures | null | undefined) {
  if (!r) return
  const res = resumeRapport(r)
  if (res.nonPlacees.length > 0) {
    toast.error(
      tt("Signatures non placées — {{join}}. Ouvrez le document et utilisez « Placer les signatures sur le PDF ».", { join: res.nonPlacees.join(' ; ') }),
      { duration: 9000 },
    )
  } else if (res.aVerifier) {
    toast(tt("Signatures placées : vérifiez leur emplacement avant de diffuser."), { icon: '⚠️', duration: 7000 })
  } else {
    toast.success(tt("Signatures placées automatiquement"))
  }
}

// ═════════════ Une ligne par rôle ═════════════
function LigneRole({
  role,
  signataires,
  ids,
  onIds,
  onCharges,
  disabled,
}: {
  role: string
  signataires: SignataireOption[]
  ids: string[]
  onIds: (ids: string[]) => void
  onCharges: (liste: ScannedElementDTO[]) => void
  disabled?: boolean
}) {
  const [signataireId, setSignataireId] = useState('')
  const [elements, setElements] = useState<ScannedElementDTO[]>([])
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const choisirSignataire = async (id: string) => {
    setSignataireId(id)
    onIds([]) // les éléments choisis appartenaient à l'ancien signataire
    setElements([])
    setErreur(null)
    if (!id) return
    setLoading(true)
    try {
      const liste = await elementsDuSignataire(id)
      setElements(liste)
      onCharges(liste)
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setLoading(false)
    }
  }

  const basculer = (id: string) => onIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ink-800">{libelleRole(role)}</span>
        <Select
          aria-label={tt("Signataire — {{libelleRole}}", { libelleRole: libelleRole(role) })}
          className="w-56"
          value={signataireId}
          disabled={disabled || signataires.length === 0}
          onChange={(e) => void choisirSignataire(e.target.value)}
        >
          <option value="">{tt("Pas de signature")}</option>
          {signataires.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-ink-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}{tt("Chargement des signatures…")}</div>
      )}
      {erreur && <div className="text-xs text-red-700">{erreur}</div>}
      {!loading && signataireId && elements.length === 0 && !erreur && (
        <div className="text-xs text-ink-500">{tt("Aucune signature ni tampon enregistré pour ce signataire.")}</div>
      )}

      {elements.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {elements.map((el) => {
            const actif = ids.includes(el.id)
            const type = el.type_image === 'tampon' ? 'Tampon' : 'Signature'
            const src = el.apercu_b64
              ? `data:image/jpeg;base64,${el.apercu_b64}`
              : el.image_b64
                ? `data:image/png;base64,${el.image_b64}`
                : null
            return (
              <button
                key={el.id}
                type="button"
                aria-pressed={actif}
                disabled={disabled}
                onClick={() => basculer(el.id)}
                className={`relative flex h-16 w-24 items-center justify-center rounded-md border bg-white p-1 transition-colors ${
                  actif ? 'border-accent-500 ring-2 ring-accent-200' : 'border-ink-200 hover:border-ink-400'
                }`}
              >
                {src ? (
                  <img src={src} alt={type} className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="text-[11px] text-ink-500">{type}</span>
                )}
                <span className="absolute bottom-0 end-0 rounded-ss bg-ink-900/70 px-1 text-[9px] text-white">{type}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ═════════════ Sélection (réutilisée par le modal de placement) ═════════════
export function SelectionSignatures({
  value,
  onChange,
  signataires,
  roles = ROLES_PAR_DEFAUT,
  onCharges,
  disabled,
}: {
  value: SignaturesParRole
  onChange: (v: SignaturesParRole) => void
  signataires: SignataireOption[]
  roles?: string[]
  onCharges?: (liste: ScannedElementDTO[]) => void
  disabled?: boolean
}) {
  return (
    <div className="space-y-4">
      {roles.map((role) => (
        <LigneRole
          key={role}
          role={role}
          signataires={signataires}
          ids={value[role] ?? []}
          onIds={(ids) => onChange({ ...value, [role]: ids })}
          onCharges={onCharges ?? (() => undefined)}
          disabled={disabled}
        />
      ))}
    </div>
  )
}

// ═════════════ Bloc « Signatures » de l'écran de génération ═════════════
export function SignaturesOptionsEditor({
  value,
  onChange,
  signataires,
  roles,
  disabled,
  messageDesactive,
}: {
  value: OptionsSignatures
  onChange: (v: OptionsSignatures) => void
  signataires: SignataireOption[]
  roles?: string[]
  disabled?: boolean
  messageDesactive?: string
}) {
  const set = (patch: Partial<OptionsSignatures>) => onChange({ ...value, ...patch })
  const actif = value.actif && !disabled

  return (
    <div className="space-y-3 rounded-md border border-ink-200 bg-ink-50/60 p-4">
      <label className="flex items-start gap-3 text-sm text-ink-700">
        <input
          type="checkbox"
          className="mt-0.5 accent-accent-500"
          checked={actif}
          disabled={disabled}
          onChange={(e) => set({ actif: e.target.checked })}
        />
        <span>
          <span className="font-semibold text-ink-900">{tt("Apposer automatiquement les signatures sur le PDF")}</span>
          <span className="block text-xs text-ink-500">{tt("Placées à l'endroit prévu par le document (« Lu et approuvé », « Le Directeur »…), à une taille proportionnée à la page.")}</span>
        </span>
      </label>

      {disabled && <p className="text-xs text-ink-500">{messageDesactive ?? tt("Disponible uniquement avec un PDF.")}</p>}

      {actif && (
        <>
          {signataires.length === 0 && <p className="text-xs text-amber-700">{tt("Aucun signataire disponible.")}</p>}
          <SelectionSignatures
            value={value.roles}
            onChange={(r) => set({ roles: r })}
            signataires={signataires}
            roles={roles}
          />
          {nbElementsChoisis(value.roles) === 0 && (
            <p className="text-xs text-amber-700">{tt("Choisissez au moins une signature ou un tampon, sinon rien ne sera apposé.")}</p>
          )}
          <label className="flex items-start gap-3 text-xs text-ink-700">
            <input
              type="checkbox"
              className="mt-0.5 accent-accent-500"
              checked={value.obligatoire}
              onChange={(e) => set({ obligatoire: e.target.checked })}
            />{tt("Exiger que toutes les signatures soient placées (sinon le document n'est pas créé)")}</label>
        </>
      )}
    </div>
  )
}