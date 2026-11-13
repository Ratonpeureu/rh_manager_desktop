import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { BarChart3, Loader2, Printer, Sparkles, Trash2 } from 'lucide-react'
import { useIsTabActive } from '@/desktop/tabActive'
import {
  usageBaremes, usageCatalogue, usageCreerRapport, usageJour, usageParametres, usagePeriode,
  usageRapport, usageRapports, usageSauverBareme, usageSupprimerBareme, usageSupprimerRapport,usageSeederBaremes,
  type UsageDelta, type UsageGraphique, type UsageRapport, type UsageStats,
} from '@/lib/api_routes/usage_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const PALETTE = ['#F5C518', '#2F2D24', '#B88800', '#928E7C', '#2F7A4A', '#A8323F', '#FFE26B', '#494638', '#E0AE00', '#BFBBA8']
type Preset = 'jour' | '7j' | '30j' | 'mois' | 'perso'

const fmtNb = (n: number | null | undefined, d = 1) =>
  n == null ? '—' : new Intl.NumberFormat(appLocale(), { maximumFractionDigits: d }).format(n)
const fmtDuree = (s: number) => {
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Erreur')

/* ───────────── Briques ───────────── */
function Delta({ d, inverse = false }: { d?: UsageDelta; inverse?: boolean }) {
  if (!d || d.delta_pct == null) return <span className="text-[11px] text-ink-400">{tt("vs période précédente : —")}</span>
  const bon = inverse ? d.delta < 0 : d.delta > 0
  return (
    <span className={['text-[11px] font-medium', d.delta === 0 ? 'text-ink-500' : bon ? 'text-success' : 'text-danger'].join(' ')}>
      {d.delta > 0 ? '▲' : d.delta < 0 ? '▼' : '='}{" "}{tt("{{fmtNb}} % vs période précédente", { fmtNb: fmtNb(Math.abs(d.delta_pct)) })}</span>
  )
}

function Kpi({ label, valeur, sous }: { label: string; valeur: string; sous?: ReactNode }) {
  return (
    <div className="panel p-4">
      <div className="label-micro">{label}</div>
      <div className="font-display text-3xl text-ink-900 mt-1">{valeur}</div>
      <div className="mt-1">{sous}</div>
    </div>
  )
}

function Graphique({ g, narration }: { g: UsageGraphique; narration?: string }) {
  const vide =
    !g.donnees.length ||
    (g.type !== 'grouped_bar' && g.donnees.every((d: any) => !d.valeur))
  const tip = { contentStyle: { fontSize: 12, borderRadius: 8 } }
  return (
    <div className="panel p-4 break-inside-avoid">
      <div className="text-[13px] font-semibold text-ink-900 mb-2">{g.titre}</div>
      {vide ? (
        <div className="h-[220px] flex items-center justify-center text-sm text-ink-400">{tt("Aucune donnée sur la période")}</div>
      ) : (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            {g.type === 'pie' ? (
              <PieChart>
                <Pie data={g.donnees} dataKey="valeur" nameKey="label" outerRadius={90}>
                  {g.donnees.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip {...tip} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            ) : g.type === 'line' ? (
              <LineChart data={g.donnees}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip {...tip} />
                <Line type="monotone" dataKey="valeur" stroke="#B88800" strokeWidth={2} dot={false} name={g.unite} />
              </LineChart>
            ) : g.type === 'grouped_bar' ? (
              <BarChart data={g.donnees}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip {...tip} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="estime_min" name="Estimé sans le logiciel" fill="#928E7C" />
                <Bar dataKey="reel_min" name="Réel dans le logiciel" fill="#F5C518" />
              </BarChart>
            ) : g.orientation === 'horizontal' ? (
              <BarChart data={g.donnees} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="label" width={170} tick={{ fontSize: 10 }} />
                <Tooltip {...tip} />
                <Bar dataKey="valeur" fill="#F5C518" name={g.unite} />
              </BarChart>
            ) : (
              <BarChart data={g.donnees}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip {...tip} />
                <Bar dataKey="valeur" fill="#F5C518" name={g.unite} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
      {narration && <p className="text-[12px] text-ink-600 mt-2">{narration}</p>}
    </div>
  )
}

function Bloc({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-2 break-inside-avoid">
      <div className="label-micro">{titre}</div>
      {children}
    </section>
  )
}

/* ───────────── Rapport IA ───────────── */
function RapportView({ r }: { r: UsageRapport }) {
  const c = r.contenu
  if (r.statut === 'generation')
    return <div className="panel p-6 flex items-center gap-3 text-sm text-ink-600"><Loader2 className="h-4 w-4 animate-spin" />{" "}{tt("Génération en cours…")}</div>
  if (r.statut === 'erreur' || !c)
    return <div className="panel p-6 text-sm text-danger">{tt("Échec :")}{" "}{r.erreur || tt("rapport indisponible")}</div>
  const sec = (t: string, v?: string | null) =>
    v ? <Bloc titre={t}><p className="text-[13px] text-ink-800 whitespace-pre-wrap select-text">{v}</p></Bloc> : null
  const liste = (t: string, l: string[]) =>
    l.length ? <Bloc titre={t}><ul className="list-disc ps-5 text-[13px] text-ink-800 space-y-1 select-text">{l.map((x, i) => <li key={i}>{x}</li>)}</ul></Bloc> : null
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl text-ink-900">{c.titre || tt("Rapport d’utilisation")}</h2>
        <div className="text-[11px] text-ink-500">{tt("Période {{periode_debut}} → {{periode_fin}}", { periode_debut: r.periode_debut, periode_fin: r.periode_fin })}{r.modele ? tt("· rédigé par {{modele}}", { modele: r.modele }) : ''}</div>
      </div>
      {r.nombres_non_verifies.length > 0 && (
        <div className="panel p-3 text-[12px] text-warn border-warn">{tt("Nombres du texte absents des données mesurées (à vérifier avant présentation) : {{join}}", { join: r.nombres_non_verifies.join(', ') })}</div>
      )}
      {sec('Synthèse', c.synthese)}
      {liste('Points clés', c.points_cles)}
      {sec('Activité', c.analyse_activite)}
      {sec('Temps', c.analyse_temps)}
      {sec('Schémas de travail', c.schemas_de_travail)}
      {sec('Comparaison', c.comparaison)}
      {sec('Évolution', c.evolution)}
      <div className="grid gap-4 lg:grid-cols-2">
        {r.graphiques.map((g) => <Graphique key={g.id} g={g} narration={c.narrations_graphiques[g.id]} />)}
      </div>
      {liste('Limites de la mesure', c.limites)}
      {liste('Pour la présentation', c.recommandations_presentation)}
    </div>
  )
}

/* ───────────── Page ───────────── */
export default function UsagePage() {
  const qc = useQueryClient()
  const actif = useIsTabActive()
  const noPersist = { persist: false }

  const { data: params } = useQuery({ queryKey: ['usage', 'params'], queryFn: usageParametres, staleTime: 60_000, meta: noPersist })
  const today = params?.aujourdhui

  const [preset, setPreset] = useState<Preset>('7j')
  const [debut, setDebut] = useState('')
  const [fin, setFin] = useState('')
  useEffect(() => {
    if (!today || preset === 'perso') return
    const f = today
    const d = preset === 'jour' ? today : preset === '7j' ? addDays(today, -6) : preset === '30j' ? addDays(today, -29) : today.slice(0, 8) + '01'
    setDebut(d); setFin(f)
  }, [today, preset])

  const valide = !!debut && !!fin && debut <= fin
  const stats = useQuery<UsageStats>({
    queryKey: ['usage', 'stats', debut, fin],
    queryFn: () => (debut === fin ? usageJour(debut) : usagePeriode(debut, fin)),
    enabled: valide,
    staleTime: 20_000,
    refetchInterval: actif && !!today && fin === today ? 60_000 : false,
    meta: noPersist,
  })

  const catalogue = useQuery({ queryKey: ['usage', 'catalogue'], queryFn: usageCatalogue, staleTime: 3_600_000, meta: noPersist })
  const baremes = useQuery({ queryKey: ['usage', 'baremes'], queryFn: usageBaremes, meta: noPersist })

  const [sel, setSel] = useState<string | null>(null)
  const rapports = useQuery({
    queryKey: ['usage', 'rapports'],
    queryFn: usageRapports,
    refetchInterval: (q) => (q.state.data?.some((r) => r.statut === 'generation') ? 3000 : false),
    meta: noPersist,
  })
  const rapport = useQuery({
    queryKey: ['usage', 'rapport', sel],
    queryFn: () => usageRapport(sel as string),
    enabled: !!sel,
    refetchInterval: (q) => (q.state.data?.statut === 'generation' ? 3000 : false),
    meta: noPersist,
  })

  const [genEnCours, setGenEnCours] = useState(false)
  const generer = async () => {
    setGenEnCours(true)
    try {
      const r = await usageCreerRapport(debut, fin)
      setSel(r.id)
      await qc.invalidateQueries({ queryKey: ['usage', 'rapports'] })
    } catch (e) { toast.error(errMsg(e)) }
    finally { setGenEnCours(false) }
  }
  const supprimerRapport = async (id: string) => {
    try {
      await usageSupprimerRapport(id)
      if (sel === id) setSel(null)
      await qc.invalidateQueries({ queryKey: ['usage', 'rapports'] })
    } catch (e) { toast.error(errMsg(e)) }
  }

  // ── Formulaire barème ──
  const [bCode, setBCode] = useState('')
  const [bMode, setBMode] = useState('sans_logiciel')
  const [bMin, setBMin] = useState('')
  const [bSource, setBSource] = useState('')
  const [bNote, setBNote] = useState('')
  const sauverBareme = async () => {
    const m = Number(bMin.replace(',', '.'))
    if (!bCode) return toast.error(tt("Choisissez une action"))
    if (!(m > 0)) return toast.error(tt("Les minutes par unité doivent être > 0"))
    if (!bSource.trim()) return toast.error(tt("La source du barème est obligatoire"))
    try {
      await usageSauverBareme({ code_action: bCode, mode_reference: bMode, minutes_par_unite: m, source: bSource, note: bNote || null })
      toast.success(tt("Barème enregistré"))
      setBMin(''); setBSource(''); setBNote('')
      await qc.invalidateQueries({ queryKey: ['usage'] })
    } catch (e) { toast.error(errMsg(e)) }
  }
  const [seedEnCours, setSeedEnCours] = useState(false)
  const seeder = async () => {
    setSeedEnCours(true)
    try {
      const r = await usageSeederBaremes()
      toast.success(r.crees ? tt("{{crees}} barème(s) chargé(s)", { crees: r.crees }) : tt("Tous les barèmes sont déjà présents"))
      await qc.invalidateQueries({ queryKey: ['usage'] })
    } catch (e) { toast.error(errMsg(e)) }
    finally { setSeedEnCours(false) }
  }

  const supprimerBareme = async (id: string) => {
    try { await usageSupprimerBareme(id); await qc.invalidateQueries({ queryKey: ['usage'] }) }
    catch (e) { toast.error(errMsg(e)) }
  }

  const s = stats.data
  const actionsParCategorie = useMemo(() => {
    const m = new Map<string, NonNullable<typeof catalogue.data>['actions']>()
    for (const a of catalogue.data?.actions ?? []) m.set(a.categorie, [...(m.get(a.categorie) ?? []), a])
    return [...m.entries()]
  }, [catalogue.data])

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* ── En-tête & période ── */}
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <div className="flex-1 min-w-[260px]">
          <div className="label-micro mb-1 flex items-center gap-1"><BarChart3 className="h-3 w-3" />{" "}{tt("Reporting")}</div>
          <h1 className="font-display text-3xl text-ink-900">{tt("Rapport d’utilisation")}</h1>
          <p className="text-[12px] text-ink-500 mt-1">{tt("Actions réellement exécutées (enregistrées par le serveur) et temps actif mesuré par l’application desktop.")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {([['jour', 'Aujourd’hui'], ['7j', '7 jours'], ['30j', '30 jours'], ['mois', 'Ce mois'], ['perso', 'Personnalisé']] as [Preset, string][]).map(([p, l]) => (
            <button key={p} onClick={() => setPreset(p)} className={preset === p ? 'btn-accent' : 'btn-outline'}>{l}</button>
          ))}
          <input type="date" className="input-base !w-36" value={debut} max={today} onChange={(e) => { setPreset('perso'); setDebut(e.target.value) }} />
          <input type="date" className="input-base !w-36" value={fin} max={today} onChange={(e) => { setPreset('perso'); setFin(e.target.value) }} />
          <button className="btn-outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" />{" "}{tt("Imprimer")}</button>
        </div>
      </div>

      {!valide && <div className="panel p-6 text-sm text-ink-500">{tt("Choisissez une période valide.")}</div>}
      {stats.isLoading && valide && <div className="panel p-6 flex items-center gap-2 text-sm text-ink-500"><Loader2 className="h-4 w-4 animate-spin" />{" "}{tt("Chargement…")}</div>}
      {stats.isError && <div className="panel p-6 text-sm text-danger">{errMsg(stats.error)}</div>}

      {s && (
        <>
          {/* ── KPI ── */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label={tt("Actions exécutées")} valeur={fmtNb(s.totaux.nb_actions, 0)} sous={<Delta d={s.deltas.nb_actions} />} />
            <Kpi label={tt("Temps actif")} valeur={fmtDuree(s.totaux.temps_actif_s)} sous={<Delta d={s.deltas.temps_actif_s} />} />
            <Kpi label={tt("Sessions de travail")} valeur={fmtNb(s.totaux.nb_sessions, 0)} sous={<Delta d={s.deltas.nb_sessions} />} />
            <Kpi
              label={tt("Actions / heure active")}
              valeur={fmtNb(s.totaux.actions_par_heure_active, 2)}
              sous={<span className="text-[11px] text-ink-400">{tt("{{jours_actifs}} jour(s) actif(s) sur {{nb_jours}} · début moyen", { jours_actifs: s.jours_actifs, nb_jours: s.nb_jours })}{" "}{s.totaux.heure_debut_moyenne ?? '—'}</span>}
            />
          </div>

          {s.totaux.nb_actions_asynchrones > 0 && (
            <p className="text-[11.5px] text-ink-500">{tt("Dont {{fmtNb}} action(s) lancées en traitement de fond : elles comptent la demande acceptée par le serveur, pas la fin du traitement.", { fmtNb: fmtNb(s.totaux.nb_actions_asynchrones, 0) })}{s.lancements_sans_quantite.length > 0 && ' Pour certains lancements, le nombre d’éléments traités n’est pas connu : ' + s.lancements_sans_quantite.map((x) => `${x.libelle} (${x.lancements})`).join(', ') + '.'}
            </p>
          )}

          {/* ── Détail du jour ── */}
          {s.sessions && (
            <Bloc titre="Détail du jour">
              <div className="panel p-4 text-[13px] space-y-2">
                <div>{tt("Première activité :")}{" "}<b>{s.premiere_activite ?? '—'}</b>{" "}{tt("· Dernière :")}{" "}<b>{s.derniere_activite ?? '—'}</b></div>
                {s.reference_7j && (
                  <div className="text-ink-600">{tt("Repère : moyenne des {{jours_pris_en_compte}} jour(s) actif(s) des 7 jours précédents → {{fmtNb}} actions,", { jours_pris_en_compte: s.reference_7j.jours_pris_en_compte, fmtNb: fmtNb(s.reference_7j.nb_actions_moyen, 1) })}{" "}{s.reference_7j.temps_actif_s_moyen != null ? fmtDuree(s.reference_7j.temps_actif_s_moyen) : '—'}{" "}{tt("de temps actif.")}</div>
                )}
                {s.sessions.length === 0 ? <div className="text-ink-400">{tt("Aucune session mesurée.")}</div> : (
                  <table className="table-base w-full">
                    <thead><tr><th className="text-start">{tt("Début")}</th><th className="text-start">{tt("Fin")}</th><th className="text-end">{tt("Durée")}</th><th className="text-end">{tt("Temps actif")}</th></tr></thead>
                    <tbody>{s.sessions.map((x, i) => (
                      <tr key={i}><td>{x.debut}</td><td>{x.fin}</td><td className="text-end">{fmtDuree(x.duree_s)}</td><td className="text-end">{fmtDuree(x.actif_s)}</td></tr>
                    ))}</tbody>
                  </table>
                )}
              </div>
            </Bloc>
          )}

          {/* ── Comparaison ── */}
          <Bloc titre="Comparaison avec des méthodes sans le logiciel">
            {Object.keys(s.comparaison_baremes).length === 0 ? (
              <div className="panel p-4 text-[13px] text-ink-600">{tt("Aucun barème de référence n’est renseigné : aucune comparaison n’est affichée plutôt que d’en inventer une. Renseignez, plus bas, le temps que prend chaque action sans le logiciel, avec sa source.")}</div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {Object.entries(s.comparaison_baremes).map(([mode, c]) => (
                  <div key={mode} className="panel p-4 space-y-2">
                    <div className="text-[13px] font-semibold">{c.libelle_mode}</div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div><div className="label-micro">{tt("Estimé sans outil")}</div><div className="font-display text-2xl">{fmtDuree(c.temps_estime_min * 60)}</div></div>
                      <div><div className="label-micro">{tt("Réel mesuré")}</div><div className="font-display text-2xl">{fmtDuree(c.temps_reel_logiciel_min * 60)}</div></div>
                      <div><div className="label-micro">{tt("Gain")}</div><div className={['font-display text-2xl', c.gain_min >= 0 ? 'text-success' : 'text-danger'].join(' ')}>{c.gain_min >= 0 ? '' : '−'}{fmtDuree(Math.abs(c.gain_min) * 60)}</div></div>
                    </div>
                    <div className="text-[11.5px] text-ink-600">{tt("Ratio :")}{" "}{c.ratio != null ? `×${fmtNb(c.ratio, 2)}` : '—'}{" "}{tt("· couverture des barèmes :")}{" "}{c.couverture_pct != null ? `${fmtNb(c.couverture_pct)} %` : '—'}
                    </div>
                    {c.actions_non_couvertes.length > 0 && (
                      <div className="text-[11.5px] text-warn">{tt("Sans barème (non comptées dans l’estimé) :")}{" "}{c.actions_non_couvertes.map((a) => `${a.libelle} (${fmtNb(a.quantite, 0)})`).join(', ')}
                      </div>
                    )}
                    <details className="text-[11.5px] text-ink-500">
                      <summary className="cursor-default">{tt("Barèmes et sources utilisés")}</summary>
                      <ul className="mt-1 space-y-0.5">{c.baremes_utilises.map((b) => <li key={b.code_action}>{tt("{{libelle}} : {{fmtNb}} min/unité — {{source}}", { libelle: b.libelle, fmtNb: fmtNb(b.minutes_par_unite, 2), source: b.source })}</li>)}</ul>
                      <p className="mt-1">{c.note}</p>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </Bloc>

          {/* ── Graphiques ── */}
          <Bloc titre="Graphiques">
            <div className="grid gap-4 lg:grid-cols-2">{s.graphiques.map((g) => <Graphique key={g.id} g={g} />)}</div>
          </Bloc>

          {/* ── Actions & enchaînements ── */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Bloc titre="Actions exécutées">
              <div className="panel p-0 overflow-hidden">
                <table className="table-base w-full">
                  <thead><tr><th className="text-start">{tt("Action")}</th><th className="text-end">{tt("Quantité")}</th></tr></thead>
                  <tbody>
                    {s.par_action.length === 0 && <tr><td colSpan={2} className="text-ink-400">{tt("Aucune action sur la période")}</td></tr>}
                    {s.par_action.map((a) => <tr key={a.code_action}><td>{a.libelle}</td><td className="text-end">{fmtNb(a.quantite, 1)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </Bloc>
            <Bloc titre="Enchaînements fréquents (≤ 30 min entre deux actions)">
              <div className="panel p-0 overflow-hidden">
                <table className="table-base w-full">
                  <thead><tr><th className="text-start">{tt("Séquence")}</th><th className="text-end">{tt("Fois")}</th></tr></thead>
                  <tbody>
                    {s.flux.length === 0 && <tr><td colSpan={2} className="text-ink-400">{tt("Aucun enchaînement détecté")}</td></tr>}
                    {s.flux.map((f, i) => <tr key={i}><td>{f.de_libelle} → {f.a_libelle}</td><td className="text-end">{f.occurrences}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </Bloc>
          </div>
        </>
      )}

      {/* ── Barèmes ── */}
      <Bloc titre="Barèmes de référence (temps sans le logiciel)">
        <div className="panel p-4 space-y-3 print:hidden">
          <p className="text-[12px] text-ink-500">{tt("Un clic charge des valeurs standard pour toutes les actions. Vous pouvez ensuite ajuster celles que vous avez mesurées.")}</p>
          <button className="btn-accent" disabled={seedEnCours} onClick={seeder}>
            {seedEnCours ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{tt("Charger les barèmes standards")}</button>
          <details>
            <summary className="text-[12px] text-ink-600 cursor-default">{tt("Personnaliser un barème")}</summary>
            <div className="space-y-3 mt-3">
              <div className="grid gap-2 md:grid-cols-[2fr_1.2fr_1fr]">
                <select className="input-base" value={bCode} onChange={(e) => setBCode(e.target.value)}>
                  <option value="">{tt("— Action —")}</option>
                  {actionsParCategorie.map(([cat, list]) => (
                    <optgroup key={cat} label={catalogue.data?.categories[cat] ?? cat}>
                      {list.map((a) => <option key={a.code_action} value={a.code_action}>{a.libelle}</option>)}
                    </optgroup>
                  ))}
                </select>
                <select className="input-base" value={bMode} onChange={(e) => setBMode(e.target.value)}>
                  {Object.entries(catalogue.data?.modes_reference ?? { sans_logiciel: 'Sans logiciel (papier / manuel)', tableur: 'Tableur (Excel)' }).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <input className="input-base" placeholder={tt("Minutes par unité")} inputMode="decimal" value={bMin} onChange={(e) => setBMin(e.target.value)} />
              </div>
              <textarea className="input-base select-text" placeholder={tt("Source (obligatoire)")} value={bSource} onChange={(e) => setBSource(e.target.value)} />
              <input className="input-base" placeholder={tt("Note (facultatif)")} value={bNote} onChange={(e) => setBNote(e.target.value)} />
              <button className="btn-outline" onClick={sauverBareme}>{tt("Enregistrer ce barème")}</button>
            </div>
          </details>
        </div>
        <div className="panel p-0 overflow-hidden">
          <table className="table-base w-full">
            <thead><tr><th className="text-start">{tt("Action")}</th><th className="text-start">{tt("Mode")}</th><th className="text-end">{tt("Min/unité")}</th><th className="text-start">{tt("Source")}</th><th /></tr></thead>
            <tbody>
              {(baremes.data ?? []).length === 0 && <tr><td colSpan={5} className="text-ink-400">{tt("Aucun barème")}</td></tr>}
              {(baremes.data ?? []).map((b) => (
                <tr key={b.id}>
                  <td>{b.libelle}</td>
                  <td>{catalogue.data?.modes_reference[b.mode_reference] ?? b.mode_reference}</td>
                  <td className="text-end">{fmtNb(b.minutes_par_unite, 2)}</td>
                  <td className="text-ink-600">{b.source}</td>
                  <td className="text-end print:hidden"><button className="btn-ghost h-7 w-7 p-0" onClick={() => supprimerBareme(b.id)} aria-label={tt("Supprimer")}><Trash2 className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloc>

      {/* ── Rapport IA ── */}
      <Bloc titre="Rapport complet (analyse IA)">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button className="btn-accent" disabled={!valide || genEnCours} onClick={generer}>
            {genEnCours ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{" "}{tt("Générer le rapport pour la période")}</button>
          <span className="text-[11.5px] text-ink-500">{tt("Les chiffres et graphiques viennent du serveur ; l’IA rédige uniquement l’analyse (93 jours maximum).")}</span>
        </div>
        <div className="panel p-0 overflow-hidden print:hidden">
          <table className="table-base w-full">
            <thead><tr><th className="text-start">{tt("Période")}</th><th className="text-start">{tt("Statut")}</th><th className="text-start">{tt("Créé")}</th><th /></tr></thead>
            <tbody>
              {(rapports.data ?? []).length === 0 && <tr><td colSpan={4} className="text-ink-400">{tt("Aucun rapport généré")}</td></tr>}
              {(rapports.data ?? []).map((r) => (
                <tr key={r.id} className={sel === r.id ? 'bg-accent-50' : ''}>
                  <td>{r.periode_debut} → {r.periode_fin}</td>
                  <td>{r.statut === 'pret' ? tt("Prêt") : r.statut === 'generation' ? tt("En cours…") : tt("Erreur")}</td>
                  <td>{r.created_at ? new Date(r.created_at + 'Z').toLocaleString(appLocale()) : '—'}</td>
                  <td className="text-end whitespace-nowrap">
                    <button className="btn-outline" onClick={() => setSel(r.id)}>{tt("Ouvrir")}</button>{' '}
                    <button className="btn-ghost h-7 w-7 p-0" onClick={() => supprimerRapport(r.id)} aria-label={tt("Supprimer")}><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sel && rapport.data && <RapportView r={rapport.data} />}
        {sel && rapport.isError && <div className="text-sm text-danger">{errMsg(rapport.error)}</div>}
      </Bloc>
    </div>
  )
}