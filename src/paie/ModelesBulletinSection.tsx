import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Eye, Star, ExternalLink } from 'lucide-react'
import {
  getTemplatesBulletinParRegime,
  putTemplateBulletin,
  delTemplateBulletin,
  setTemplateBulletinRegime,
  delTemplateBulletinRegime,
  apercuTemplateBulletin,
  type TemplatesBulletinParRegime,
  type OrigineTemplate,
} from '@/lib/api_routes/pai_api'
import {
  CATEGORIE_BULLETIN,
  documentTemplatesList,
  type Modele,
} from '@/lib/document_temp_api'
import { Button } from '@/components/ui/Button'
import { LoadingBlock, Spinner } from '@/components/ui/Loading'
import { tt } from '@/i18n/translate';

const ORIGINE_LABEL: Record<OrigineTemplate, string> = {
  regime: 'Propre au régime',
  defaut: 'Modèle par défaut',
  classique: 'Rendu classique',
}

type Props = {
  /** Navigation vers la page de gestion des modèles (templating_docs). Optionnel. */
  onOuvrirTemplating?: () => void
}

export default function ModelesBulletinSection({ onOuvrirTemplating }: Props) {
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [dispos, setDispos] = useState<Modele[]>([])
  const [etat, setEtat] = useState<TemplatesBulletinParRegime | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [liste, e] = await Promise.all([
        // la liste vient de templating : modèles de bulletin prêts
        documentTemplatesList({ categorie_document: CATEGORIE_BULLETIN, statut: 'ready' }),
        // la Paie ne fournit que les choix actuels (défaut + par régime)
        getTemplatesBulletinParRegime(),
      ])
      setDispos(liste)
      setEtat(e)
    } catch (err: any) {
      toast.error(err?.message ?? tt("Erreur de chargement"))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  /* ── Modèle par défaut ── */
  const changerDefaut = async (id: string) => {
    setBusy('defaut')
    try {
      if (id) await putTemplateBulletin(id)
      else await delTemplateBulletin()
      toast.success(tt("Modèle par défaut mis à jour"))
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally { setBusy(null) }
  }

  /* ── Modèle d'un régime ── */
  const changerRegime = async (regimeId: string, id: string) => {
    setBusy(`regime-${regimeId}`)
    try {
      if (id) {
        const r = await setTemplateBulletinRegime(regimeId, id)
        toast.success(
          r?.devenu_defaut
            ? tt("Modèle attribué — il est aussi devenu le modèle par défaut")
            : tt("Modèle attribué au régime"),
        )
      } else {
        await delTemplateBulletinRegime(regimeId)
        toast.success(tt("Le régime utilise maintenant le modèle par défaut"))
      }
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally { setBusy(null) }
  }

  /* ── Aperçu PDF ── */
  const apercu = async (id: string) => {
    setBusy(`apercu-${id}`)
    try {
      const { blob } = await apercuTemplateBulletin(id)
      window.open(URL.createObjectURL(blob), '_blank')
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur aperçu"))
    } finally { setBusy(null) }
  }

  if (loading || !etat) return <LoadingBlock label={tt("Chargement des modèles de bulletin…")} />

  const idsDispos = new Set(dispos.map((d) => d.id))
  const defaut = etat.defaut

  return (
    <div className="space-y-6">

      {/* ═══ EN-TÊTE : lien vers la gestion des modèles ═══ */}
      <section className="panel p-5 flex items-center gap-3 flex-wrap animate-slide-up">
        <p className="text-[12px] text-ink-600 flex-1 min-w-[220px]">{tt("Les modèles de bulletin se créent et se modifient dans le module Documents (type « Bulletin de paie »). Ici, vous choisissez uniquement lequel utiliser.")}</p>
        {onOuvrirTemplating && (
          <Button onClick={onOuvrirTemplating} className="btn-outline">
            <ExternalLink className="h-4 w-4" />{tt("Gérer les modèles")}</Button>
        )}
      </section>

      {/* ═══ A. MODÈLE PAR DÉFAUT ═══ */}
      <section className="panel p-5 space-y-3 animate-slide-up">
        <div className="label-micro">{tt("A · Modèle par défaut")}</div>
        <p className="text-[12px] text-ink-600">{tt("Utilisé par tous les régimes qui n'ont pas de modèle propre.")}</p>
        <div className="flex items-center gap-2">
          <select
            className="input-base flex-1"
            value={defaut?.id ?? ''}
            disabled={busy === 'defaut'}
            onChange={(e) => changerDefaut(e.target.value)}
          >
            <option value="">{tt("— Aucun (rendu classique) —")}</option>
            {defaut && !idsDispos.has(defaut.id) && (
              <option value={defaut.id}>{tt("{{nom}} (indisponible)", { nom: defaut.nom })}</option>
            )}
            {dispos.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
          </select>
          {busy === 'defaut' && <Spinner className="h-4 w-4" />}
        </div>
      </section>

      {/* ═══ B. MODÈLE PAR RÉGIME ═══ */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="p-5 border-b border-ink-200">
          <div className="label-micro">{tt("B · Modèle par régime")}</div>
        </div>
        {etat.regimes.length === 0 ? (
          <div className="p-6 text-sm text-ink-500 text-center">{tt("Aucun régime actif")}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr><th>{tt("Régime")}</th><th>{tt("Modèle attribué")}</th><th>{tt("Utilisé")}</th><th /></tr>
              </thead>
              <tbody>
                {etat.regimes.map((r) => {
                  const explicite = r.template_explicite
                  return (
                    <tr key={r.regime_id}>
                      <td>
                        <div className="font-mono text-[11px] font-bold text-ink-500">{r.code}</div>
                        <div className="font-semibold text-ink-900">{r.libelle}</div>
                      </td>
                      <td>
                        <select
                          className="input-base"
                          value={explicite?.id ?? ''}
                          disabled={busy === `regime-${r.regime_id}`}
                          onChange={(e) => changerRegime(r.regime_id, e.target.value)}
                        >
                          <option value="">{tt("Hériter du modèle par défaut")}</option>
                          {explicite && !idsDispos.has(explicite.id) && (
                            <option value={explicite.id}>{tt("{{nom}} (indisponible)", { nom: explicite.nom })}</option>
                          )}
                          {dispos.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className={r.origine === 'regime' ? 'tag-accent' : r.origine === 'defaut' ? 'tag' : 'tag-danger'}>
                          {ORIGINE_LABEL[r.origine]}
                        </span>
                        {r.template_effectif && (
                          <div className="text-[11px] text-ink-500 mt-1">{r.template_effectif.nom}</div>
                        )}
                      </td>
                      <td className="text-end">
                        {busy === `regime-${r.regime_id}` && <Spinner className="h-4 w-4 inline" />}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ═══ C. MODÈLES DISPONIBLES (lecture seule + aperçu) ═══ */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="p-5 border-b border-ink-200">
          <div className="label-micro">{tt("C · Modèles disponibles ({{length}})", { length: dispos.length })}</div>
        </div>
        {dispos.length === 0 ? (
          <div className="p-6 text-sm text-ink-500 text-center space-y-3">
            <div>{tt("Aucun modèle de bulletin prêt. Créez-en un dans le module Documents avec le type « Bulletin de paie ».")}</div>
            {onOuvrirTemplating && (
              <Button onClick={onOuvrirTemplating} className="btn-accent">
                <ExternalLink className="h-4 w-4" />{tt("Créer un modèle")}</Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {dispos.map((m) => (
              <li key={m.id} className="px-5 py-3 flex items-center gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-ink-900">{m.nom}</span>
                    <span className="tag-success">{tt("Prêt")}</span>
                    {defaut?.id === m.id && (
                      <span className="tag-accent"><Star className="h-3 w-3" />{tt("Défaut")}</span>
                    )}
                  </div>
                  <div className="text-[11px] text-ink-500">{tt("{{nb_variables_detectees}} donnée(s) automatique(s)", { nb_variables_detectees: m.nb_variables_detectees })}</div>
                </div>
                <Button
                  onClick={() => apercu(m.id)}
                  disabled={busy === `apercu-${m.id}`}
                  className="btn-outline"
                >
                  {busy === `apercu-${m.id}` ? <Spinner className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{tt("Aperçu")}</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}