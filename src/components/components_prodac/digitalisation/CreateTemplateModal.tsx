import React, { useState, useRef, useEffect } from 'react'
import { UploadCloud, FileText, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { Field, Input, Select } from '../ui/Field'
import {
  templateUpload,
  metaCategories,
  type MetaCategorie,
} from '@/lib/api/templating_contrat_api'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

export function CreerTemplateModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [nom, setNom] = useState('')
  const [typeContratCode, setTypeContratCode] = useState('CDI')
  const [createdBy, setCreatedBy] = useState('')
  const [categories, setCategories] = useState<MetaCategorie[]>([])
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let vivant = true
    metaCategories()
      .then((res) => {
        if (!vivant) return
        setCategories(res.categories)
        if (res.categories.length && !res.categories.some((c) => c.code === typeContratCode)) {
          setTypeContratCode(res.categories[0].code)
        }
      })
      .catch((e: any) => {
        toast.error(e?.message || tt("Impossible de charger les types de contrat"))
      })
    return () => {
      vivant = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pick = (f?: File | null) => {
    if (!f) return
    setFile(f)
    if (!nom) setNom(f.name.replace(/\.[^.]+$/, ''))
  }

  const submit = async () => {
    if (!file) {
      toast.error(tt("Sélectionne le fichier DOCX modèle"))
      return
    }
    if (!nom.trim()) {
      toast.error(tt("Le nom est requis"))
      return
    }
    setBusy(true)
    const t = toast.loading(tt("Analyse du document…"))
    try {
      await templateUpload({
        fichier: file,
        nom: nom.trim(),
        type_contrat_code: typeContratCode,
        created_by: createdBy.trim() || undefined,
      })
      toast.success(tt("Template créé depuis le document"), { id: t })
      onCreated()
      onClose()
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de l'analyse"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <Modal
      open
      onClose={onClose}
      title={tt("Importer un document")}
      subtitle={tt("DOCX modèle — sera analysé en template")}
      icon={UploadCloud}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            <X size={14} />{" "}{tt("Annuler")}</Button>
          <Button variant="accent" onClick={submit} loading={busy}>
            <UploadCloud size={14} />{" "}{tt("Importer")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-ink-300 bg-ink-50/40 hover:bg-ink-50 transition-colors p-6 text-center"
        >
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileText className="h-8 w-8 text-accent-600" />
              <div className="text-start">
                <div className="font-medium text-ink-900 truncate max-w-xs">
                  {file.name}
                </div>
                <div className="text-xs text-ink-500">{tt("{{toFixed}} Ko", { toFixed: (file.size / 1024).toFixed(0) })}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-ink-500">
              <UploadCloud className="h-8 w-8 text-ink-400" />
              <span className="text-sm">{tt("Cliquer pour choisir le fichier DOCX modèle")}</span>
            </div>
          )}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={tt("Nom")} required>
            <Input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder={tt("Nom du template")}
            />
          </Field>

          <Field label={tt("Type de contrat")}>
            <Select
              value={typeContratCode}
              onChange={(e) => setTypeContratCode(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.libelle}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label={tt("Créé par")} hint={tt("Optionnel — identifiant de l'auteur")}>
          <Input
            value={createdBy}
            onChange={(e) => setCreatedBy(e.target.value)}
            placeholder={tt("Ex. : identifiant RH")}
          />
        </Field>
      </div>
    </Modal>,
    document.body,
  )
}