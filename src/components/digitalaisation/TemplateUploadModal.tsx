import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileText, Loader2, Receipt, UploadCloud, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from '@/components/components_prodac/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import {
  type Limites,
  type Modele,
  type NamespaceObjet,
  documentCategories,
  documentLimites,
  documentTemplateUpload,
} from '@/lib/document_temp_api'
import { CATEGORIE_BULLETIN, LIBELLE_OBJET, libelleCategorie, messageHumain } from './docxRender'
import { tt } from '@/i18n/translate';

const NOUVELLE = '__new__'
const OBJETS = Object.keys(LIBELLE_OBJET) as NamespaceObjet[]

export function TemplateUploadModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (modele: Modele) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [survol, setSurvol] = useState(false)
  const [nom, setNom] = useState('')
  const [categories, setCategories] = useState<string[]>([])
  const [categorie, setCategorie] = useState('')
  const [nouvelleCategorie, setNouvelleCategorie] = useState('')
  const [objets, setObjets] = useState<NamespaceObjet[]>([])
  const [createdBy, setCreatedBy] = useState('')
  const [limites, setLimites] = useState<Limites | null>(null)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let vivant = true
    void Promise.allSettled([documentCategories(), documentLimites()]).then(([cats, lim]) => {
      if (!vivant) return
      const liste = cats.status === 'fulfilled' ? cats.value : []
      // « Bulletin de paie » est toujours proposé, même si aucun modèle de ce type n'existe encore
      const avecBulletin = Array.from(new Set([CATEGORIE_BULLETIN, ...liste]))
      setCategories(avecBulletin)
      setCategorie(liste.find((c) => c !== CATEGORIE_BULLETIN) ?? avecBulletin[0] ?? NOUVELLE)
      setLimites(lim.status === 'fulfilled' ? lim.value : null)
    })
    return () => {
      vivant = false
    }
  }, [])

  const categorieFinale = categorie === NOUVELLE ? nouvelleCategorie.trim() : categorie
  const estBulletin = categorieFinale === CATEGORIE_BULLETIN

  const accept = useMemo(() => {
    if (estBulletin) return '.docx'
    return (limites?.formats ?? []).map((f) => `.${f.replace(/^\./, '').toLowerCase()}`).join(',')
  }, [limites, estBulletin])

  const choisir = (f?: File | null) => {
    if (!f) return
    setFile(f)
    setErreur(null)
    if (!nom.trim()) setNom(f.name.replace(/\.[^.]+$/, ''))
  }

  const basculerObjet = (o: NamespaceObjet) =>
    setObjets((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]))

  const envoyer = async () => {
    if (!file) return setErreur('Choisissez le fichier du modèle.')
    if (!nom.trim()) return setErreur('Donnez un nom au modèle.')
    if (!categorieFinale) return setErreur('Indiquez le type de document.')
    if (estBulletin && !file.name.toLowerCase().endsWith('.docx')) {
      return setErreur('Un modèle de bulletin doit être un fichier Word (.docx).')
    }
    setErreur(null)
    setBusy(true)
    try {
      const modele = await documentTemplateUpload({
        fichier: file,
        nom: nom.trim(),
        categorie_document: categorieFinale,
        objets_lies: estBulletin ? ['bulletin'] : objets,
        created_by: createdBy.trim() || undefined,
      })
      if (modele?.statut === 'error') {
        // le modèle est enregistré mais refusé : on garde la fenêtre ouverte avec le motif
        setErreur(modele.erreur_analyse ?? 'Le modèle a été refusé.')
        onCreated(modele)
        return
      }
      toast.success(estBulletin ? tt("Modèle de bulletin importé — disponible dans la Paie") : tt("Modèle importé"))
      onCreated(modele)
      onClose()
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <Modal
      open
      onClose={busy ? () => undefined : onClose}
      title={tt("Importer un modèle")}
      subtitle={
        estBulletin
          ? tt("Modèle de bulletin de paie : il sera proposé dans la configuration de la Paie")
          : tt("Les informations à remplir sont détectées automatiquement")
      }
      icon={estBulletin ? Receipt : UploadCloud}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            <X size={14} />{" "}{tt("Annuler")}</Button>
          <Button variant="accent" onClick={envoyer} loading={busy}>
            <UploadCloud size={14} />{" "}{tt("Importer")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept={accept || undefined}
          className="hidden"
          onChange={(e) => choisir(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setSurvol(true)
          }}
          onDragLeave={() => setSurvol(false)}
          onDrop={(e) => {
            e.preventDefault()
            setSurvol(false)
            choisir(e.dataTransfer.files?.[0])
          }}
          className={`w-full rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            survol ? 'border-accent-500 bg-accent-50' : 'border-ink-300 bg-ink-50/40 hover:bg-ink-50'
          }`}
        >
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileText className="h-8 w-8 text-accent-600" />
              <div className="min-w-0 text-start">
                <div className="max-w-xs truncate font-medium text-ink-900">{file.name}</div>
                <div className="text-xs text-ink-500">{tt("{{toFixed}} Ko · cliquer pour changer", { toFixed: (file.size / 1024).toFixed(0) })}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-ink-500">
              <UploadCloud className="h-8 w-8 text-ink-400" />
              <span className="text-sm">{tt("Glissez votre fichier ici ou cliquez pour le choisir")}</span>
              {estBulletin ? (
                <span className="text-[11px] text-ink-400">{tt("DOCX uniquement")}</span>
              ) : (
                limites && (
                  <span className="text-[11px] text-ink-400">
                    {limites.formats.map((f) => f.replace(/^\./, '').toUpperCase()).join(', ')}{" "}{tt("· {{taille_max_mo}} Mo maximum", { taille_max_mo: limites.taille_max_mo })}</span>
                )
              )}
            </div>
          )}
        </button>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tt("Nom du modèle")} required>
            <Input value={nom} onChange={(e) => setNom(e.target.value)} placeholder={tt("Ex : Contrat CDI cadre")} />
          </Field>
          <Field label={tt("Type de document")} required>
            <Select value={categorie} onChange={(e) => setCategorie(e.target.value)}>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {libelleCategorie(c)}
                </option>
              ))}
              <option value={NOUVELLE}>{tt("+ Nouveau type…")}</option>
            </Select>
          </Field>
        </div>

        {categorie === NOUVELLE && (
          <Field label={tt("Nouveau type de document")} hint={tt("Ex : Contrat CDI, Attestation de travail")}>
            <Input value={nouvelleCategorie} onChange={(e) => setNouvelleCategorie(e.target.value)} />
          </Field>
        )}

        {estBulletin ? (
          <div className="rounded-md border border-accent-300 bg-accent-50/50 p-3 text-xs text-ink-700">{tt("Importez votre bulletin tel quel, sans rien y ajouter. Les montants et les informations sont détectés et reliés automatiquement aux données du bulletin de paie. Vous pourrez vérifier et corriger chaque champ dans « Champs du modèle ». Une fois prêt, il apparaît dans la Paie, où vous le choisissez comme modèle par défaut ou pour un régime.")}</div>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink-800">{tt("Ce document reprend aussi les informations d'un(e)…")}</legend>
            <p className="text-[11px] text-ink-500">{tt("Facultatif. Vous choisirez l'élément concerné au moment de créer le document.")}</p>
            <div className="flex flex-wrap gap-2">
              {OBJETS.map((o) => {
                const actif = objets.includes(o)
                return (
                  <label
                    key={o}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors ${
                      actif ? 'border-accent-300 bg-accent-50 text-ink-900' : 'border-ink-200 bg-white text-ink-600'
                    }`}
                  >
                    <input type="checkbox" className="accent-accent-500" checked={actif} onChange={() => basculerObjet(o)} />
                    {LIBELLE_OBJET[o]}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        <Field label={tt("Importé par")} hint={tt("Facultatif")}>
          <Input value={createdBy} onChange={(e) => setCreatedBy(e.target.value)} placeholder={tt("Votre nom")} />
        </Field>

        {busy && (
          <div className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
            <Loader2 className="h-4 w-4 animate-spin" />{tt("Lecture du document et détection des informations à remplir… Cela peut prendre quelques instants.")}</div>
        )}
        {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>}
      </div>
    </Modal>,
    document.body,
  )
}