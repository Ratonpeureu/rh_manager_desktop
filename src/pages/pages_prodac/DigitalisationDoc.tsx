import React, { useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Search,
  Plus,
  RefreshCw,
  X,
  Layers,
  FileStack,
  Tags,
  UserSearch,
  Archive,
  FolderOpen,
  ChevronRight,
} from 'lucide-react'
import { Toaster } from 'react-hot-toast'
import { Button } from '@/components/components_prodac/ui/Button'
import { Input, Select, Field } from '@/components/components_prodac/ui/Field'
import { EmptyState } from '@/components/components_prodac/ui/Panel'
import { LoadingBlock } from '@/components/components_prodac/ui/Loading'
import { SlidePanelLayout } from '@/components/components_prodac/ui/SlidePanelLayout'
import { KpiCard } from '@/components/components_prodac/ui/KpiCard'
import { toArray } from '@/components/components_prodac/ui/Helper'
import {
  DocSection,
  StatutBadge,
} from '@/components/digitalaisation/DocSection.tsx'
import { CreerTemplateModal } from '@/components/components_prodac/digitalisation/CreateTemplateModal'
import { TemplateDetailPanel } from '@/components/components_prodac/digitalisation/TemplateDetailPanel'
import {
  templatesList,
  metaCategories,
  contratsEmployeSync,
} from '@/lib/api/template_api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { DigitalTemplate, DocumentGenere, Employe } from '@/lib/type'
import { DocumentViewer } from '@/components/components_prodac/digitalisation/DocumentViewer'
import { tt } from '@/i18n/translate';

const PANEL_WIDTH = 'min(720px, 96vw)'

export default function DigitalisationDoc() {
  const [templates, setTemplates] = useState<DigitalTemplate[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [employes, setEmployes] = useState<Employe[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // filtres = paramètres backend
  const [fCategorie, setFCategorie] = useState('')
  const [fStatut, setFStatut] = useState('')
  const [fActif, setFActif] = useState(true)
  const [q, setQ] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // documents par employé
  const [empFilter, setEmpFilter] = useState('')
  const [empDocs, setEmpDocs] = useState<DocumentGenere[]>([])
  const [empDocsLoading, setEmpDocsLoading] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<DocumentGenere | null>(null)

  const loadTemplates = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await templatesList({
        type_contrat_code: fCategorie || undefined,
        statut: fStatut || undefined,
      })
      let list = toArray<DigitalTemplate>(res)
      // Le backend /api/templating_docs n'expose pas de filtre "actif" :
      // on conserve le comportement de l'UI côté client uniquement.
      if (fActif) list = list.filter((t) => t.actif !== false)
      setTemplates(list)
    } catch (e: any) {
      setError(e?.message || tt("Erreur lors du chargement des templates."))
      setTemplates([])
    } finally {
      setLoading(false)
    }
  }

  const loadMeta = async () => {
    try {
      const [cats, emps] = await Promise.all([
        metaCategories().catch(() => ({ categories: [] })),
        getEmployes(true).catch(() => []),
      ])
      const catList = toArray<any>((cats as any)?.categories ?? cats).map(
        (c) => (typeof c === 'string' ? c : c.libelle || c.code),
      )
      setCategories(catList)
      setEmployes(toArray<Employe>(emps))
    } catch {
      /* noop */
    }
  }

  useEffect(() => {
    loadTemplates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fCategorie, fStatut, fActif])

  useEffect(() => {
    loadMeta()
  }, [])

  const loadEmpDocs = async (agentId: string) => {
    setEmpFilter(agentId)
    if (!agentId) {
      setEmpDocs([])
      return
    }
    setEmpDocsLoading(true)
    try {
      const res = await contratsEmployeSync(agentId)
      setEmpDocs(toArray<DocumentGenere>(res))
    } catch {
      setEmpDocs([])
    } finally {
      setEmpDocsLoading(false)
    }
  }

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return templates
    return templates.filter((tp) =>
      [tp.nom, tp.categorie, tp.description, tp.statut]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t)),
    )
  }, [templates, q])

  const stats = useMemo(() => {
    const ready = templates.filter((t) =>
      ['ready', 'pret'].includes((t.statut || '').toLowerCase()),
    ).length
    const pending = templates.filter((t) =>
      ['pending', 'analysing'].includes((t.statut || '').toLowerCase()),
    ).length
    const totalVars = templates.reduce(
      (s, t) => s + (t.nb_variables ?? toArray(t.variables).length),
      0,
    )
    return {
      total: templates.length,
      ready,
      pending,
      categories: categories.length,
      totalVars,
    }
  }, [templates, categories])

  return (
    <div className="min-h-screen bg-ink-50">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontSize: 13,
          },
        }}
      />
      <SlidePanelLayout.Content shift={!!selectedId} width={PANEL_WIDTH}>
        <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
          {/* HERO */}
          <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
            <div className="pointer-events-none absolute inset-0 bg-dotted bg-dot-12 opacity-40" />
            <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />{tt("Documents administratifs")}</div>
                <h1 className="font-display text-3xl sm:text-4xl text-ink-900 leading-tight">{tt("Digitalisation des documents")}</h1>
                <p className="mt-2 text-sm text-ink-500">{tt("Digitalisation, annotation, variables, prévisualisation, génération & documents gérés intégralement.")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="accent"
                  size="md"
                  onClick={() => setCreateOpen(true)}
                >
                  <Plus size={16} />{" "}{tt("Digitaliser un document")}</Button>
                <Button variant="outline" size="md" onClick={loadTemplates}>
                  <RefreshCw size={16} />{" "}{tt("Rafraîchir")}</Button>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label={tt("Templates")}
              value={stats.total}
              sub={`${stats.categories} catégorie(s)`}
              Icon={FileStack}
              gradient="linear-gradient(135deg, #C2DE0A 0%, #8FA601 100%)"
              solid="#A4BD01"
              delay={0}
            />
            <KpiCard
              label={tt("Prêts")}
              value={stats.ready}
              sub="analysés & prêts"
              Icon={FileText}
              gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
              solid="#10B981"
              delay={80}
            />
            <KpiCard
              label={tt("En analyse")}
              value={stats.pending}
              sub="en cours / en attente"
              Icon={RefreshCw}
              gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
              solid="#3B82F6"
              delay={160}
            />
            <KpiCard
              label={tt("Variables")}
              value={stats.totalVars}
              sub="détectées au total"
              Icon={Tags}
              gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
              solid="#F59E0B"
              delay={240}
            />
          </div>

          {/* LISTE DES TEMPLATES */}
          <DocSection
            icon={Layers}
            title={tt("Bibliothèque de templates")}
            subtitle={tt("{{length}} template(s)", { length: filtered.length })}
            action={
              <div className="relative">
                <Search
                  size={14}
                  className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-400"
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tt("Rechercher…")}
                  className="ps-9 h-9 w-48"
                />
              </div>
            }
          >
            {/* Filtres backend */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              <Field label={tt("Catégorie")}>
                <Select
                  value={fCategorie}
                  onChange={(e) => setFCategorie(e.target.value)}
                >
                  <option value="">{tt("Toutes les catégories")}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={tt("Statut")}>
                <Select
                  value={fStatut}
                  onChange={(e) => setFStatut(e.target.value)}
                >
                  <option value="">{tt("Tous les statuts")}</option>
                  <option value="pending">pending</option>
                  <option value="analysing">analysing</option>
                  <option value="ready">ready</option>
                  <option value="error">error</option>
                </Select>
              </Field>
              <Field label={tt("Activité")}>
                <Select
                  value={fActif ? '1' : '0'}
                  onChange={(e) => setFActif(e.target.value === '1')}
                >
                  <option value="1">{tt("Actifs uniquement")}</option>
                  <option value="0">{tt("Tous (inclut archivés)")}</option>
                </Select>
              </Field>
            </div>

            {loading ? (
              <LoadingBlock label={tt("Chargement des templates…")} />
            ) : error ? (
              <EmptyState
                icon={X}
                title={tt("Erreur")}
                description={error}
                action={
                  <Button variant="outline" onClick={loadTemplates}>
                    <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={tt("Aucun template")}
                description={tt("Aucun document digitalisé pour ces filtres.")}
                action={
                  <Button variant="accent" onClick={() => setCreateOpen(true)}>
                    <Plus size={16} />{" "}{tt("Digitaliser un document")}</Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((tp) => (
                  <TemplateCard
                    key={tp.id}
                    tpl={tp}
                    selected={selectedId === tp.id}
                    onOpen={() => setSelectedId(tp.id)}
                  />
                ))}
              </div>
            )}
          </DocSection>

          {/* DOCUMENTS PAR EMPLOYÉ */}
          <DocSection
            icon={UserSearch}
            title={tt("Documents par employé")}
            subtitle={tt("Documents générés rattachés à un agent")}
            gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
            solid="#3B82F6"
            action={
              <div className="w-64">
                <Select
                  value={empFilter}
                  onChange={(e) => loadEmpDocs(e.target.value)}
                >
                  <option value="">{tt("— Choisir un employé —")}</option>
                  {employes.map((e) => (
                    <option key={e.matricule} value={String(e.matricule)}>
                      {e.prenom} {e.nom} · {e.matricule}
                    </option>
                  ))}
                </Select>
              </div>
            }
          >
            {!empFilter ? (
              <EmptyState
                icon={FolderOpen}
                title={tt("Sélectionne un employé")}
                description={tt("Choisis un agent pour voir ses documents générés.")}
              />
            ) : empDocsLoading ? (
              <LoadingBlock label={tt("Chargement des documents…")} />
            ) : empDocs.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={tt("Aucun document")}
                description={tt("Aucun document généré pour cet employé.")}
              />
            ) : (
              <div className="space-y-2">
                {empDocs.map((d) => (
                  <div
                    key={d.id}
                    className="panel p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-ink-50"
                    onClick={() => setSelectedDoc(d)}
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink-900 truncate">
                        {d.nom_fichier || d.id}
                      </div>
                      <div className="text-[11px] text-ink-500 flex flex-wrap gap-x-3">
                        {d.categorie && <span>{d.categorie}</span>}
                        {d.date_creation && <span>{d.date_creation}</span>}
                        {d.template_id && (
                          <span>{tt("Template : {{template_id}}", { template_id: d.template_id })}</span>
                        )}
                      </div>
                    </div>
                    <StatutBadge statut={d.statut} />
                  </div>
                ))}
              </div>
            )}
          </DocSection>
        </div>
      </SlidePanelLayout.Content>

      {/* PANNEAU DÉTAIL */}
      <SlidePanelLayout
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
        width={PANEL_WIDTH}
      >
        {selectedId && (
          <TemplateDetailPanel
            templateId={selectedId}
            employes={employes}
            onClose={() => setSelectedId(null)}
            onChanged={loadTemplates}
          />
        )}
      </SlidePanelLayout>

      {/* APERÇU D'UN DOCUMENT GÉNÉRÉ */}
      <DocumentViewer
        doc={selectedDoc}
        employes={employes}
        open={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
      />

      {/* CRÉATION */}
      {createOpen && (
        <CreerTemplateModal
          categories={categories}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            loadTemplates()
            loadMeta()
          }}
        />
      )}
    </div>
  )
}

/* ── Carte template ───────────────────────────────────────────────── */
function TemplateCard({
  tpl,
  selected,
  onOpen,
}: {
  tpl: DigitalTemplate
  selected: boolean
  onOpen: () => void
}) {
  const nbVars = tpl.nb_variables ?? toArray(tpl.variables).length
  const tags = Array.isArray(tpl.tags)
    ? tpl.tags
    : typeof tpl.tags === 'string' && tpl.tags
      ? (() => {
          try {
            const p = JSON.parse(tpl.tags as string)
            return Array.isArray(p) ? p : [tpl.tags]
          } catch {
            return [tpl.tags as string]
          }
        })()
      : []

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative overflow-hidden rounded-2xl border bg-paper text-start transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg ${selected ? 'border-accent-500 ring-2 ring-accent-500 ring-offset-1' : 'border-ink-200/70'}`}
      style={{
        boxShadow:
          '0 1px 0 rgba(255,255,255,.7) inset, 0 12px 24px -14px rgba(40,30,5,.28)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-70"
        style={{
          background: 'linear-gradient(135deg, #C2DE0A 0%, #8FA601 100%)',
        }}
      />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 w-9 h-9 rounded-lg bg-accent-50 border border-accent-200 flex items-center justify-center">
              <FileText size={16} className="text-accent-700" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-base text-ink-900 truncate">
                {tpl.nom}
              </div>
              <div className="text-[11px] text-ink-500 truncate">
                {tpl.categorie || '—'}
              </div>
            </div>
          </div>
          <StatutBadge statut={tpl.statut} />
        </div>

        {tpl.description && (
          <p className="mt-3 text-sm text-ink-600 line-clamp-2">
            {tpl.description}
          </p>
        )}

        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <span className="tag">{tt("{{nbVars}} variable(s)", { nbVars })}</span>
          {tpl.format_original && (
            <span className="tag">{tpl.format_original}</span>
          )}
          {tpl.actif === false && (
            <span className="tag inline-flex items-center gap-1">
              <Archive size={10} />{" "}{tt("archivé")}</span>
          )}
        </div>

        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {tags.map((t) => (
              <span
                key={t}
                className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border bg-ink-50 border-ink-200 text-ink-600"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-end text-accent-700 text-sm font-semibold opacity-0 group-hover:opacity-100 transition-opacity">{tt("Ouvrir")}{" "}<ChevronRight size={14} />
        </div>
      </div>
    </button>
  )
}