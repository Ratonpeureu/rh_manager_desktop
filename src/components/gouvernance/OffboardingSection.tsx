import React, { useState } from 'react'
import { LogOut, ListChecks, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  genererChecklistOffboarding,
  completerTacheOffboarding,
} from '@/lib/api/gouvernance_and_bank'
import { EmployeSelect } from '@/components/gouvernance/EmployeSelect'
import { tt } from '@/i18n/translate';

/* Backend seul :
   POST /api/gouvernance/employes/{employe_id}/offboarding
   POST /api/gouvernance/offboarding/{tache_id}/complete?preuve=

   Aucune route GET des tâches n'est exposée : la liste affichée est
   exactement celle renvoyée par la génération. */

export function OffboardingSection() {
  const [employeId, setEmployeId] = useState('')
  const [generating, setGenerating] = useState(false)
  const [taches, setTaches] = useState<Record<string, any>[] | null>(null)
  const [preuves, setPreuves] = useState<Record<string, string>>({})
  const [completing, setCompleting] = useState<string | null>(null)
  const [completees, setCompletees] = useState<Record<string, string>>({})

  const generer = async () => {
    setGenerating(true)
    try {
      const data = await genererChecklistOffboarding(employeId)
      setTaches(Array.isArray(data) ? data : [])
      setCompletees({})
      setPreuves({})
      toast.success(tt("Checklist générée"))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la génération de la checklist"))
    } finally {
      setGenerating(false)
    }
  }

  const completer = async (tacheId: string) => {
    setCompleting(tacheId)
    try {
      const result = await completerTacheOffboarding(
        tacheId,
        preuves[tacheId] || undefined,
      )
      setCompletees((current) => ({
        ...current,
        [tacheId]: String(result?.statut || ''),
      }))
      toast.success(tt("Tâche complétée"))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la complétion"))
    } finally {
      setCompleting(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Départ")}
        title={tt("Offboarding")}
        highlight=""
        subtitle={tt("Génération de la checklist de révocation et horodatage des coupures.")}
        glow="rgba(245,197,24,0.4)"
        icon={LogOut}
      />

      <section className="panel p-4 animate-slide-up">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 sm:items-end">
          <Field label={tt("Employé qui part")}>
            <EmployeSelect value={employeId} onChange={setEmployeId} />
          </Field>
          <Button
            variant="accent"
            size="md"
            loading={generating}
            onClick={generer}
            disabled={!employeId}
          >
            <ListChecks className="h-3.5 w-3.5" />{tt("Générer la checklist")}</Button>
        </div>
      </section>

      {generating ? (
        <div className="panel py-10 flex items-center justify-center">
          <Spinner />
        </div>
      ) : taches === null ? (
        <EmptyState
          icon={LogOut}
          title={tt("Aucune checklist")}
          text={tt("Sélectionne un employé puis génère sa checklist de départ.")}
        />
      ) : taches.length === 0 ? (
        <EmptyState
          icon={LogOut}
          title={tt("Aucune tâche renvoyée")}
          text={tt("Aucune tâche pour cet employé.")}
        />
      ) : (
        <section className="space-y-3 animate-slide-up">
          {taches.map((tache) => {
            const tacheId = String(tache.id || '')
            const statut = completees[tacheId] || String(tache.statut || '')
            return (
              <article key={tacheId} className="panel p-4">
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink-900">
                      {String(tache.libelle || '—')}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="tag">{String(tache.type_tache || '')}</span>
                      <span
                        className={
                          statut === 'complete' ? 'tag-success' : 'tag-accent'
                        }
                      >
                        {statut || '—'}
                      </span>
                      {tache.date_limite && (
                        <span className="font-mono text-[11px] text-ink-500">
                          limite {String(tache.date_limite)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full sm:w-auto sm:min-w-[320px] grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 sm:items-end">
                    <Field
                      label={tt("Preuve")}
                      hint={tt("Transmise au support en paramètre de requête")}
                    >
                      <Input
                        value={preuves[tacheId] || ''}
                        onChange={(event) =>
                          setPreuves((current) => ({
                            ...current,
                            [tacheId]: event.target.value,
                          }))
                        }
                        placeholder={tt("Capture confirmée par IT")}
                      />
                    </Field>
                    <Button
                      variant="accent"
                      size="sm"
                      loading={completing === tacheId}
                      onClick={() => completer(tacheId)}
                      disabled={statut === 'complete'}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />{tt("Compléter")}</Button>
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}