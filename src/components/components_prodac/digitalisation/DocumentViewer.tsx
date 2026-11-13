import React, { useEffect, useMemo, useState, useRef } from "react";
import { X, RefreshCw, FileDown, FileText, FileCode, Printer, Eye, Tag, Paperclip, Trash2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import mammoth from 'mammoth';
import { Button } from '../ui/Button';
import { Field, Select } from '../ui/Field';
import { EmptyState } from '../ui/Panel';
import { LoadingBlock } from '../ui/Loading';
import { StatutBadge } from './DocSection';
import { ContratGenere, contratGet, contratDownloadDocx, contratDownloadPdf, contratAttacher, contratDelete, templateApercuVisuel, saveBlob } from '@/lib/api/templating_contrat_api';
import { Employe } from '@/lib/type';
import { tt } from '@/i18n/translate';
const PANEL_WIDTH = 'min(720px, 96vw)';
type DocumentViewerProps = {
  doc: ContratGenere | null;
  employes: Employe[];
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
};
export function DocumentViewer({
  doc,
  employes,
  open,
  onClose,
  onChanged
}: DocumentViewerProps) {
  const [detail, setDetail] = useState<ContratGenere | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [html, setHtml] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachEmploye, setAttachEmploye] = useState('');
  const printRef = useRef<HTMLDivElement>(null);
  const docId = doc?.id ?? null;
  const templateId = doc?.template_id ?? null;
  const employeId = doc?.employe_id ?? null;
  const current = useMemo(() => detail ?? doc, [detail, doc]);
  /* ── Chargement du détail (métadonnées backend) ── */
  const loadDetail = async () => {
    if (!docId) return;
    setDetailLoading(true);
    try {
      const res = await contratGet(docId);
      setDetail(res);
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur détail document"));
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };
  /* ── Aperçu visuel : Blob DOCX → HTML via mammoth ── */
  const loadPreview = async () => {
    if (!templateId || !employeId) {
      setPreviewError(tt("Aperçu indisponible : template ou employé manquant sur ce document."));
      setHtml('');
      return;
    }
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const {
        blob
      } = await templateApercuVisuel(templateId, String(employeId), {});
      if (blob.type.includes('html') || blob.type.includes('text')) {
        setHtml(await blob.text());
      } else {
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({
          arrayBuffer
        });
        setHtml(result.value);
      }
    } catch (e: any) {
      setPreviewError(e?.message || tt("Échec de la prévisualisation."));
      setHtml('');
    } finally {
      setPreviewLoading(false);
    }
  };
  useEffect(() => {
    if (open && docId) {
      setDetail(null);
      setHtml('');
      setPreviewError(null);
      setAttachOpen(false);
      setAttachEmploye('');
      loadDetail();
      loadPreview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docId]);
  /* ── Téléchargements (routes backend) ── */
  const dl = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e: any) {
      toast.error(e?.message || tt("Téléchargement impossible"));
    }
  };
  /* ── Impression de l'aperçu rendu ── */
  const handlePrint = () => {
    if (!html) {
      toast.error(tt("Aucun aperçu à imprimer."));
      return;
    }
    const w = window.open('', '_blank', 'width=820,height=1000');
    if (!w) {
      toast.error(tt("Impossible d'ouvrir la fenêtre d'impression."));
      return;
    }
    const titre = current?.type_contrat_code || current?.id || 'Document';
    const styles = `
      @page { margin: 24mm 18mm; }
      body { font-family: Georgia, serif; font-size: 14px; line-height: 1.8; color: #1c1917; padding: 0; margin: 0; }
      img { max-width: 100%; }
      table { border-collapse: collapse; }
      td, th { border: 1px solid #ddd; padding: 4px 8px; }
    `;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${titre}</title><style>${styles}</style></head><body>${html}</body></html>`)
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
    }, 250);
  };
  /* ── Rattache à un employé ── */
  const doAttach = async () => {
    if (!docId || !attachEmploye) return;
    setBusy(true);
    const t = toast.loading(tt("Rattachement du contrat à l’employé…"));
    try {
      await contratAttacher(docId, attachEmploye);
      toast.success(tt("Contrat rattaché"), {
        id: t
      });
      setAttachOpen(false);
      setAttachEmploye('');
      await loadDetail();
      onChanged?.();
    } catch (e: any) {
      toast.error(e?.message || tt("Échec du rattachement"), {
        id: t
      });
    } finally {
      setBusy(false);
    }
  };
  /* ── Suppression du contrat ── */
  const doDelete = async () => {
    if (!docId) return;
    if (!window.confirm(tt("Supprimer ce contrat généré ?"))) return;
    setBusy(true);
    const t = toast.loading(tt("Suppression du contrat…"));
    try {
      await contratDelete(docId);
      toast.success(tt("Contrat supprimé"), {
        id: t
      });
      onChanged?.();
      onClose();
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de la suppression"), {
        id: t
      });
    } finally {
      setBusy(false);
    }
  };
  return /* Panneau slide décalé sur la droite — non superposé (aucun voile). */<aside role="dialog" aria-modal="false" aria-label={tt("Aperçu du document")} style={{
    width: PANEL_WIDTH
  }} className={`fixed inset-y-0 end-0 z-50 flex max-w-full flex-col border-s border-ink-200 bg-paper shadow-raise-lg transition-transform duration-300 ease-out ${open ? 'translate-x-0' : 'pointer-events-none translate-x-full'}`}>
      {/* En-tête */}
      <div className="border-b border-ink-200 bg-paper/95 backdrop-blur px-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl text-ink-900 truncate">
                {current?.type_contrat_code || current?.id || tt("Document")}
              </h2>
              <StatutBadge statut={current?.statut} />
            </div>
            <p className="text-xs text-ink-500 mt-0.5 flex items-center gap-2 flex-wrap">
              {current?.type_contrat_code && <span className="inline-flex items-center gap-1">
                  <Tag size={11} /> {current.type_contrat_code}
                </span>}
              {current?.template_id && <span className="tag">{tt("Template : {{template_id}}", { template_id: current.template_id })}</span>}
              {current?.employe_id && <span>{tt("Employé : {{employe_id}}", { employe_id: current.employe_id })}</span>}
              {current?.date_generation && <span>{current.date_generation}</span>}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label={tt("Fermer")}>
            <X size={16} />
          </Button>
        </div>

        {/* Actions globales */}
        <div className="mt-3 flex flex-wrap items-center gap-2 pb-3">
          <Button variant="accent" size="sm" onClick={handlePrint} disabled={previewLoading || !html}>
            <Printer size={14} />{" "}{tt("Imprimer")}</Button>
          <Button variant="outline" size="sm" disabled={!docId} onClick={() => docId && dl(async () => saveBlob(await contratDownloadDocx(docId)))}>
            <FileCode size={14} />{" "}{tt("DOCX")}</Button>
          <Button variant="outline" size="sm" disabled={!docId} onClick={() => docId && dl(async () => saveBlob(await contratDownloadPdf(docId)))}>
            <FileText size={14} />{" "}{tt("PDF")}</Button>
          <Button variant="ghost" size="sm" onClick={() => {
          setAttachOpen(v => !v);
          setAttachEmploye('');
        }}>
            <Paperclip size={14} />{" "}{tt("Rattacher")}</Button>
          <Button variant="ghost" size="sm" onClick={loadPreview} loading={previewLoading}>
            <RefreshCw size={14} />{" "}{tt("Recalculer")}</Button>
          <Button variant="danger" size="sm" className="ms-auto" onClick={doDelete} loading={busy} disabled={!docId}>
            <Trash2 size={14} />{" "}{tt("Supprimer")}</Button>
        </div>

        {/* Rattache à un employé */}
        {attachOpen && <div className="flex items-end gap-2 border-t border-ink-200 pt-3 pb-3">
            <Field label={tt("Employé")} className="flex-1">
              <Select value={attachEmploye} onChange={e => setAttachEmploye(e.target.value)}>
                <option value="">{tt("— Sélectionner —")}</option>
                {employes.map(e => <option key={e.id} value={String(e.id)}>
                    {e.prenom} {e.nom} · {e.id}
                  </option>)}
              </Select>
            </Field>
            <Button variant="accent" size="md" onClick={doAttach} loading={busy} disabled={!attachEmploye}>
              <CheckCircle2 size={14} />
            </Button>
            <Button variant="ghost" size="md" onClick={() => setAttachOpen(false)}>
              <X size={14} />
            </Button>
          </div>}
      </div>

      {/* Corps : aperçu en lecture */}
      <div className="flex-1 overflow-y-auto bg-ink-50/30">
        {!docId ? <div className="p-5">
            <EmptyState icon={FileText} title={tt("Aucun document")} description={tt("Sélectionnez un document à visualiser.")} />
          </div> : previewLoading || detailLoading ? <div className="p-5">
            <LoadingBlock label={tt("Chargement de l'aperçu…")} />
          </div> : previewError ? <div className="p-5">
            <EmptyState icon={Eye} title={tt("Aperçu indisponible")} description={previewError} action={<Button variant="outline" onClick={loadPreview}>
                  <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>} />
          </div> : !html ? <div className="p-5">
            <EmptyState icon={FileDown} title={tt("Aucun contenu")} description={tt("Aucun contenu pour cet aperçu.")} />
          </div> : <div className="mx-auto max-w-3xl px-5 py-5">
            <div className="panel bg-paper min-h-[560px] px-8 py-10 shadow-inner">
              <div ref={printRef} className="font-serif text-sm leading-relaxed text-ink-900 whitespace-pre-wrap break-words" style={{
            fontFamily: 'Georgia, serif',
            fontSize: 14,
            lineHeight: 1.8
          }} dangerouslySetInnerHTML={{
            __html: html
          }} />
            </div>
          </div>}
      </div>
    </aside>;
}