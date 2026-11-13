import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X, RefreshCw, ScanLine, FileText, PenLine, CheckSquare, Minus,
  Hash, Link2, AlertTriangle, FileStack, ChevronLeft, ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getTemplateDetail, type TemplateContratDetail } from '@/lib/api_contrat';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* ────────────────────────────────────────────────────────────────────────
   Helpers de présentation (alignés au reste du site, rien d'inventé côté data)
   ──────────────────────────────────────────────────────────────────────── */

function formatDate(d?: string | null) {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(appLocale(), { day: '2-digit', month: 'short', year: 'numeric' });
}

function StatutTag({ statut }: { statut: string }) {
  const cls = statut === 'signe' || statut === 'validé' || statut === 'actif' ? 'tag-success' : 'tag';
  return <span className={cls}>{statut}</span>;
}

/* style_info renvoyé  (toutes les clés sont optionnelles côté front) */
interface StyleInfo {
  couleur_principale?: string;
  couleur_secondaire?: string;
  couleur_texte?: string;
  police_principale?: string;
  taille_police_corpo?: number;
  taille_police_titre?: number;
  interlignes?: number;
  marges?: { top?: number; bottom?: number; left?: number; right?: number };
}

/* champs_detectes : structure libre côté backend → on lit ce qui existe sans rien supposer */
interface ChampDetecte {
  code_champ?: string;
  label?: string;
  type?: string;
  page?: number;
  position_pixel?: { x?: number; y?: number; width?: number; height?: number };
}

/* elements_graphiques : signature / checkbox / line / ... */
interface ElementGraphique {
  type?: string;
  label?: string;
  page?: number;
  position_pixel?: { x?: number; y?: number; width?: number; height?: number };
  color?: string;
  checked?: boolean;
  line_width?: number;
}

const safeStyle = (s: any): StyleInfo => (s && typeof s === 'object' ? s : {});
const asArray = <T,>(v: any): T[] => (Array.isArray(v) ? (v as T[]) : []);

/* Icône selon le type de champ détecté */
function champIcon(type?: string) {
  const t = (type || '').toLowerCase();
  if (t.includes('date')) return Hash;
  if (t.includes('check') || t.includes('bool')) return CheckSquare;
  if (t.includes('sign')) return PenLine;
  return FileText;
}

/* Jeton de variable rendu DANS le document */
function VariableToken({ champ, accent }: { champ: ChampDetecte; accent: string }) {
  const code = champ.code_champ || champ.label || 'champ';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline font-mono text-[0.85em] leading-none"
      style={{ borderColor: accent, color: accent, background: `${accent}14` }}
      title={champ.label || code}
    >
      {`{{ ${code} }}`}
    </span>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   APERÇU DOCUMENT — rend le template "comme un document digitalisé"
   à partir de style_info + champs_detectes + elements_graphiques.
   ════════════════════════════════════════════════════════════════════════ */
function DocumentPreview({
  detail,
  champs,
  elements,
  style,
}: {
  detail: TemplateContratDetail;
  champs: ChampDetecte[];
  elements: ElementGraphique[];
  style: StyleInfo;
}) {
  const totalPages = Math.max(1, detail.nb_pages || 1);
  const [page, setPage] = useState(1);

  const accent = style.couleur_principale || '#D97706';
  const textColor = style.couleur_texte || '#2A2823';
  const titleSize = style.taille_police_titre || 14;
  const bodySize = style.taille_police_corpo || 11;
  const lineHeight = style.interlignes || 1.4;
  const marges = style.marges || {};

  /* Regroupe les champs et éléments par page (page par défaut = 1) */
  const champsPage = useMemo(
    () => champs.filter((c) => (c.page || 1) === page),
    [champs, page],
  );
  const elementsPage = useMemo(
    () => elements.filter((e) => (e.page || 1) === page),
    [elements, page],
  );

  const signatures = elementsPage.filter((e) => (e.type || '').toLowerCase().includes('sign'));
  const checkboxes = elementsPage.filter((e) => (e.type || '').toLowerCase().includes('check'));
  const lines = elementsPage.filter((e) => (e.type || '').toLowerCase().includes('line'));

  return (
    <div className="rounded-xl border border-ink-200 bg-ink-100/50 p-4">
      {/* Barre de pagination */}
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <FileStack className="h-4 w-4 text-accent-600" />{tt("Aperçu du document")}</span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 disabled:opacity-40"
              aria-label={tt("Page précédente")}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1 text-xs text-ink-600">{tt("Page {{page}} / {{totalPages}}", { page, totalPages })}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 disabled:opacity-40"
              aria-label={tt("Page suivante")}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* La "feuille" — ratio A4 */}
      <div
        className="mx-auto w-full max-w-[460px] overflow-hidden rounded-sm bg-white shadow-raise"
        style={{ aspectRatio: '1 / 1.414' }}
      >
        <div
          className="flex h-full flex-col overflow-y-auto"
          style={{
            paddingTop: (marges.top ?? 24) + 8,
            paddingBottom: (marges.bottom ?? 24) + 8,
            paddingLeft: (marges.left ?? 24) + 8,
            paddingRight: (marges.right ?? 24) + 8,
            fontFamily: style.police_principale || 'Georgia, serif',
            color: textColor,
            lineHeight,
          }}
        >
          {/* En-tête / titre du document */}
          <div className="mb-4 border-b pb-3" style={{ borderColor: accent }}>
            <h3
              className="font-semibold uppercase tracking-wide"
              style={{ fontSize: titleSize + 4, color: accent }}
            >
              {detail.nom || tt("Template")}
            </h3>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider" style={{ color: style.couleur_secondaire || '#6B6655' }}>{tt("{{type_contrat_code}} · v{{version}} · Page {{page}}/{{totalPages}}", { type_contrat_code: detail.type_contrat_code, version: detail.version, page, totalPages })}</p>
          </div>

          {/* Corps : les variables détectées, rendues comme du contenu de contrat */}
          <div className="flex-1 space-y-3" style={{ fontSize: bodySize + 2 }}>
            {champsPage.length === 0 && elementsPage.length === 0 ? (
              <p className="text-center text-[11px] italic" style={{ color: '#9C9784' }}>{tt("Aucun contenu détecté sur cette page.")}</p>
            ) : (
              champsPage.map((c, i) => {
                const Icon = champIcon(c.type);
                return (
                  <p key={`${c.code_champ || c.label || 'c'}-${i}`} className="flex items-baseline gap-1.5">
                    <Icon className="mt-0.5 h-3 w-3 shrink-0" style={{ color: accent }} />
                    <span>
                      <span className="font-medium">{c.label || c.code_champ}</span>
                      {' : '}
                      <VariableToken champ={c} accent={accent} />
                    </span>
                  </p>
                );
              })
            )}

            {/* Cases à cocher détectées */}
            {checkboxes.map((cb, i) => (
              <p key={`cb-${i}`} className="flex items-center gap-2">
                <span
                  className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border"
                  style={{ borderColor: textColor }}
                >
                  {cb.checked ? <span className="h-2 w-2" style={{ background: accent }} /> : null}
                </span>
                <span className="text-[0.95em]">{cb.label || tt("Case {{v}}", { v: i + 1 })}</span>
              </p>
            ))}
          </div>

          {/* Lignes détectées (séparateurs) */}
          {lines.length > 0 && (
            <div className="my-3 space-y-2">
              {lines.map((_, i) => (
                <div key={`ln-${i}`} className="h-px w-full" style={{ background: textColor, opacity: 0.4 }} />
              ))}
            </div>
          )}

          {/* Zones de signature détectées */}
          {signatures.length > 0 && (
            <div className="mt-auto grid grid-cols-2 gap-4 pt-4">
              {signatures.map((s, i) => (
                <div key={`sig-${i}`}>
                  <div className="h-10 rounded-sm border border-dashed" style={{ borderColor: textColor }} />
                  <p className="mt-1 text-[9px] uppercase tracking-wider" style={{ color: '#9C9784' }}>
                    {s.label || tt("Signature {{v}}", { v: i + 1 })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   DRAWER — DÉTAIL TEMPLATE (vue document)
   ════════════════════════════════════════════════════════════════════════ */
export default function TemplateDetailContrat({
  templateId,
  onClose,
}: {
  templateId: string;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<TemplateContratDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try { setDetail(await getTemplateDetail(templateId)); }
    catch (e: any) { setError(true); toast.error(e?.message ?? tt("Erreur de chargement")); }
    finally { setLoading(false); }
  }, [templateId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const style = useMemo(() => safeStyle(detail?.style_info), [detail]);
  const champs = useMemo(() => asArray<ChampDetecte>(detail?.champs_detectes), [detail]);
  const elements = useMemo(() => asArray<ElementGraphique>(detail?.elements_graphiques), [detail]);
  const avertissements = useMemo(() => asArray<string>(detail?.avertissements), [detail]);

  /* mapping_employe : { code_champ → chemin source } */
  const mapping: Record<string, string> = useMemo(() => {
    const cfg: any = detail?.auto_fill_config;
    return cfg && typeof cfg.mapping_employe === 'object' ? cfg.mapping_employe : {};
  }, [detail]);

  return (
    <motion.aside
      key="template-detail-drawer"
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'tween', duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
      className="fixed top-0 end-0 z-[100] h-full w-full max-w-2xl bg-ink-50 shadow-raise-lg border-s border-ink-200 flex flex-col"
      role="dialog" aria-modal="false" aria-label={tt("Détail du template")}
    >
      {/* Header */}
      <div className="flex items-center gap-3 bg-ink-50/95 backdrop-blur border-b border-ink-200 px-5 py-4 shrink-0">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-raise shrink-0"
          style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}>
          <ScanLine className="h-5 w-5" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-xl text-ink-900 leading-tight truncate">{detail?.nom || tt("Template")}</h2>
          {detail && (
            <p className="text-[11px] text-ink-500">{tt("{{type_contrat_code}} · v{{version}} · {{nb_pages}} page(s)", { type_contrat_code: detail.type_contrat_code, version: detail.version, nb_pages: detail.nb_pages })}</p>
          )}
        </div>
        {detail && <StatutTag statut={detail.statut} />}
        <button onClick={onClose} aria-label={tt("Fermer")}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
        {loading && <div className="flex items-center justify-center py-16 text-ink-400"><Spinner className="h-6 w-6" /></div>}

        {!loading && error && (
          <div className="panel p-6 text-center">
            <p className="text-sm text-ink-600 mb-4">{tt("Impossible de charger le template.")}</p>
            <Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
          </div>
        )}

        {!loading && !error && detail && (
          <>
            {/* Le document digitalisé */}
            <DocumentPreview detail={detail} champs={champs} elements={elements} style={style} />

            {/* Avertissements du scan */}
            {avertissements.length > 0 && (
              <div className="rounded-xl border-s-4 border-accent-400 bg-accent-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <AlertTriangle className="h-4 w-4 text-accent-600" />{" "}{tt("Avertissements")}</p>
                <ul className="space-y-1.5">
                  {avertissements.map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-ink-700">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />{a}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Variables détectées + mapping auto-fill */}
            {champs.length > 0 && (
              <div className="rounded-xl border border-ink-200 bg-white shadow-flat overflow-hidden">
                <div className="flex items-center gap-2 bg-ink-50 border-b border-ink-150 px-5 py-3">
                  <span className="text-sm font-semibold text-ink-900">{tt("Variables du template ({{length}})", { length: champs.length })}</span>
                </div>
                <ul className="divide-y divide-ink-100">
                  {champs.map((c, i) => {
                    const code = c.code_champ || '';
                    const src = code ? mapping[code] : undefined;
                    const Icon = champIcon(c.type);
                    return (
                      <li key={`${code || c.label}-${i}`} className="flex items-center gap-3 px-5 py-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-50 text-accent-600 shrink-0">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink-900 truncate">{c.label || code}</p>
                          {code && (
                            <code className="font-mono text-[11px] text-ink-500">{`{{ ${code} }}`}</code>
                          )}
                        </div>
                        <code className="font-mono text-[11px] bg-ink-100 text-ink-600 rounded px-1.5 py-0.5 shrink-0">
                          {c.type || 'text'}
                        </code>
                        {src && (
                          <span className="hidden sm:flex items-center gap-1 text-[11px] text-ink-500 shrink-0">
                            <Link2 className="h-3 w-3" /> {src}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Éléments graphiques détectés */}
            {elements.length > 0 && (
              <div className="rounded-xl border border-ink-200 bg-white shadow-flat p-5">
                <p className="mb-3 text-sm font-semibold text-ink-900">{tt("Éléments graphiques ({{length}})", { length: elements.length })}</p>
                <div className="flex flex-wrap gap-2">
                  {elements.map((e, i) => {
                    const t = (e.type || '').toLowerCase();
                    const Icon = t.includes('sign') ? PenLine : t.includes('check') ? CheckSquare : Minus;
                    return (
                      <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50 px-2.5 py-1 text-[11px] text-ink-600">
                        <Icon className="h-3.5 w-3.5 text-ink-400" />
                        {e.label || e.type || tt("élément")}
                        {typeof e.page === 'number' && <span className="text-ink-400">{tt("· p.{{page}}", { page: e.page })}</span>}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Métadonnées du scan */}
            <div className="rounded-xl border border-ink-200 bg-white shadow-flat overflow-hidden">
              <div className="flex items-center gap-2 bg-ink-50 border-b border-ink-150 px-5 py-3">
                <span className="text-sm font-semibold text-ink-900">{tt("Métadonnées")}</span>
              </div>
              <dl className="p-5 space-y-3">
                {[
                  ['Type de contrat', detail.type_contrat_code],
                  ['Version', `v${detail.version}`],
                  ['Pages', detail.nb_pages],
                  ['Confiance du scan', `${Math.round((detail.confiance_scan || 0) * 100)} %`],
                  ['Créé par', detail.created_by || '—'],
                  ['Validé par', detail.validated_by || '—'],
                  ['Date validation', formatDate(detail.date_validation)],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex items-center justify-between gap-3 border-b border-dashed border-ink-150 pb-1.5">
                    <span className="text-sm text-ink-600">{label}</span>
                    <span className="text-sm font-medium text-ink-800 text-end">{value}</span>
                  </div>
                ))}
              </dl>
            </div>

            {/* Notes du scan */}
            {detail.notes_scan && (
              <div className="rounded-xl border border-ink-200 bg-white shadow-flat p-5">
                <p className="mb-2 text-sm font-semibold text-ink-900">{tt("Notes du scan")}</p>
                <p className="text-sm text-ink-700 leading-relaxed">{String(detail.notes_scan)}</p>
              </div>
            )}
          </>
        )}
      </div>
    </motion.aside>
  );
}

