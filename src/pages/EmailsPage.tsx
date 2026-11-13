import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  Mail, Inbox, Send, MailOpen, Search, Plus, RefreshCw,
  Sparkles, ChevronRight, ChevronLeft, X, AtSign, User2,
  CheckCircle2, Loader2,
  Crown, Reply, Forward,
  Paperclip, Download, Trash2,
  ShieldCheck, Lock, Copy, Clock, AlertTriangle, FileText, Eye, Ban, Unlock,
  ImageIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  rhEmailsList, rhEmailsStats, rhEmailsSend, rhEmailsMarkRead, rhEmailsContacts,
  RhEmail, RhEmailStats, RhContact, EmailFolder,
  rhEmailsSearch, rhEmailsDelete, rhEmailsBulkDelete,
  rhEmailsSendWithFiles, rhEmailsGetAttachments, rhEmailsDownloadAttachment,
  AttachmentMeta,
  // ── Secure send (E2E)
  secureSend, secureListSent, secureListReceived, secureOpen, secureRevoke,
  secureDownloadFromBase64, secureDownloadAttachment, validateDecryptCode,
  SecurePackageMeta, OpenedPackage, SecureAttachment,
} from '@/lib/api_routes/email_api';

import {
  SYSTEM_INBOX_ADDR,
} from '@/lib/api'
import {
  listDocuments, DocumentSummary,
} from '@/lib/manage_docs'
import { useAuth } from '@/lib/auth';
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';


/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */
function fmtTime(iso: string) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) {
      return d.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });
    }
    const sameYear = d.getFullYear() === now.getFullYear();
    return d.toLocaleDateString(appLocale(), sameYear
      ? { day: '2-digit', month: 'short' }
      : { day: '2-digit', month: 'short', year: '2-digit' });
  } catch { return iso.slice(0, 16); }
}

function fmtFull(iso: string) {
  try {
    return new Date(iso).toLocaleString(appLocale(), {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}

function avatarLabel(addr: string, rhEmail: string) {
  if (addr === rhEmail) return 'RH';
  if (addr === SYSTEM_INBOX_ADDR) return 'SY';
  const name = addr.split('@')[0];
  return (name.slice(0, 2)).toUpperCase();
}

function avatarGradient(addr: string, rhEmail: string) {
  if (addr === rhEmail) return 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)';
  if (addr === SYSTEM_INBOX_ADDR) return 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)';
  return 'linear-gradient(135deg, #FFF8D6 0%, #F5C518 100%)';
}

function autoLinkify(text: string): React.ReactNode {
  const urlRe = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRe);
  return parts.map((p, i) => {
    if (urlRe.test(p)) {
      urlRe.lastIndex = 0;
      return (
        <a key={i} href={p} target="_blank" rel="noreferrer"
          className="text-accent-700 underline decoration-accent-400 hover:decoration-accent-700">
          {p}
        </a>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

/** Détecte si une pièce jointe est une image (MIME si dispo, sinon extension). */
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|bmp|svg|avif|heic|heif)$/i;
function isImageAttachment(att: AttachmentMeta): boolean {
  const a = att as any;
  const mime: string | undefined = a.mime_type || a.content_type || a.mime;
  if (mime && typeof mime === 'string') {
    if (mime.toLowerCase().startsWith('image/')) return true;
  }
  return IMAGE_EXT_RE.test(att.filename || '');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ════════════════════════════════════════════════════════════════════════
   STAT PILL
   ════════════════════════════════════════════════════════════════════════ */
function StatPill({
  icon: Icon, label, value, gradient, solid, delay = 0,
}: { icon: any; label: string; value: number | string; gradient: string; solid: string; delay?: number }) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-40 h-40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{label}</p>
          <p className="mt-2 text-4xl font-black text-ink-900 tabular-nums leading-none">{value}</p>
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 transition-transform"
          style={{ background: gradient, boxShadow: `0 8px 20px -6px ${solid}80` }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div className="absolute start-0 end-0 bottom-0 h-1 opacity-70" style={{ background: gradient }} />
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   EMAIL ROW
   ════════════════════════════════════════════════════════════════════════ */
function EmailRow({
  email, isSent, active, onClick, rhEmail, checked, onCheck,
}: {
  email: RhEmail; isSent: boolean; active: boolean; onClick: () => void; rhEmail: string;
  checked: boolean; onCheck: (checked: boolean) => void;
}) {
  const partner = isSent ? email.recipient : email.sender;
  const unread = !email.is_read && !isSent;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
      className={[
        'group relative w-full text-start px-3 py-3 transition-all duration-150 cursor-pointer',
        'border-b border-ink-150',
        active ? 'bg-accent-50/70' : unread ? 'bg-white' : 'bg-paper-plain',
        'hover:bg-accent-50/50',
      ].join(' ')}
    >
      {active && (
        <span
          className="absolute start-0 top-2 bottom-2 w-[3px] rounded-e"
          style={{ background: 'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)' }}
        />
      )}
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onCheck(e.target.checked)}
          className="mt-2 accent-accent-500 shrink-0 cursor-pointer"
          aria-label={`Sélectionner ${email.subject || 'ce message'}`}
        />
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 text-[11px] font-bold shrink-0 shadow-flat border border-ink-200"
          style={{ background: avatarGradient(partner, rhEmail) }}
        >
          {avatarLabel(partner, rhEmail)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {unread && (
              <span className="h-1.5 w-1.5 rounded-full bg-accent-500 animate-pulse shrink-0" />
            )}
            <span className={[
              'truncate text-[13px]',
              unread ? 'font-bold text-ink-900' : 'font-semibold text-ink-700',
            ].join(' ')}>
              {isSent ? tt("À {{partner}}", { partner }) : partner}
            </span>
            <span className="ms-auto text-[10px] font-mono text-ink-500 tabular-nums shrink-0">
              {fmtTime(email.timestamp)}
            </span>
          </div>
          <div className={[
            'truncate text-[12.5px] mt-0.5',
            unread ? 'font-semibold text-ink-900' : 'text-ink-700',
          ].join(' ')}>
            {email.subject || tt("(sans objet)")}
          </div>
          <div className="truncate text-[11px] text-ink-500 mt-0.5">
            {email.body.split('\n')[0]}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COMPOSER MODAL (standard)
   ════════════════════════════════════════════════════════════════════════ */
function ComposerModal({
  open, onClose, onSent, defaultTo, defaultSubject, defaultBody, rhEmail,
}: {
  open: boolean;
  onClose: () => void;
  onSent: () => void;
  defaultTo?: string;
  defaultSubject?: string;
  defaultBody?: string;
  rhEmail: string;
}) {
  const [to, setTo] = useState(defaultTo ?? '');
  const [subject, setSubject] = useState(defaultSubject ?? '');
  const [body, setBody] = useState(defaultBody ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [contacts, setContacts] = useState<RhContact[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [searching, setSearching] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    if (open) {
      setTo(defaultTo ?? '');
      setSubject(defaultSubject ?? '');
      setBody(defaultBody ?? '');
      setFiles([]);
      setBusy(false);
    }
  }, [open, defaultTo, defaultSubject, defaultBody]);

  useEffect(() => {
    if (!open) return;
    let cancel = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await rhEmailsContacts(to.trim());
        if (!cancel) setContacts(r);
      } catch { /* noop */ }
      finally { if (!cancel) setSearching(false); }
    }, 200);
    return () => { cancel = true; clearTimeout(t); };
  }, [to, open]);

  const pickContact = (c: RhContact) => {
    setTo(c.email_interne);
    setShowSuggest(false);
  };

  const handleRemoveFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim()) {
      toast.error(tt("Destinataire et sujet requis"));
      return;
    }
    setBusy(true);
    const t = toast.loading(tt("Envoi…"));
    try {
      if (files.length > 0) {
        await rhEmailsSendWithFiles(to.trim(), subject.trim(), body, files);
      } else {
        await rhEmailsSend({ recipient: to.trim(), subject: subject.trim(), body });
      }
      toast.success(tt("Message envoyé"), { id: t });
      onSent();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur"), { id: t });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(15,14,10,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
          >
            <Mail className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">{tt("Composer un message")}</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">{tt("Nouveau message")}</h2>
          </div>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Destinataire */}
          <div className="relative">
            <label className="label-base">{tt("Destinataire")}</label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                className="input-base ps-9"
                value={to}
                onChange={(e) => { setTo(e.target.value); setShowSuggest(true); }}
                onFocus={() => setShowSuggest(true)}
                placeholder="employe_xxxxx@internal.rh"
                required
              />
              {searching && (
                <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 animate-spin" />
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { addr: rhEmail, label: tt("RH (moi)") },
                { addr: SYSTEM_INBOX_ADDR, label: tt("Système") },
              ].map((q) => (
                <button
                  key={q.addr}
                  type="button"
                  onClick={() => setTo(q.addr)}
                  className="tag hover:bg-ink-50"
                >
                  <AtSign className="h-3 w-3" />
                  {q.label}
                </button>
              ))}
            </div>

            {showSuggest && contacts.length > 0 && (
              <div className="absolute z-10 start-0 end-0 mt-1 max-h-60 overflow-y-auto rounded-md border border-ink-200 bg-white shadow-raise-lg divide-y divide-ink-150">
                {contacts.slice(0, 12).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickContact(c)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-start hover:bg-accent-50/70 transition-colors"
                  >
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                      style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
                    >
                      {(c.prenom[0] || '') + (c.nom[0] || '')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-ink-900 truncate">
                        {c.prenom} {c.nom}
                      </div>
                      <div className="text-[11px] text-ink-500 truncate font-mono">
                        {c.email_interne}
                      </div>
                    </div>
                    {c.poste && (
                      <span className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
                        {c.poste}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sujet */}
          <div>
            <label className="label-base">{tt("Sujet")}</label>
            <input
              className="input-base"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={tt("Objet du message")}
              required
            />
          </div>

          {/* Corps */}
          <div>
            <label className="label-base">{tt("Message")}</label>
            <textarea
              className="input-base min-h-[200px] py-3 leading-relaxed resize-y"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={tt("Bonjour,\\n\\n…\\n\\nCordialement,\\nL'équipe RH")}
            />
          </div>

          {/* Pièces jointes */}
          <div>
            <label className="label-base">{tt("Pièces jointes")}</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {files.map((f, i) => (
                <span key={i} className="tag inline-flex items-center gap-1">
                  <span className="truncate max-w-[120px]">{f.name}</span>
                  <span className="text-[10px] text-ink-500">{tt("({{toFixed}} Ko)", { toFixed: (f.size / 1024).toFixed(0) })}</span>
                  <button type="button" onClick={() => handleRemoveFile(i)} className="text-ink-400 hover:text-danger">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                className="tag border-dashed border-ink-300 hover:bg-accent-50"
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus className="h-3.5 w-3.5" />{" "}{tt("Ajouter")}</button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                onChange={(e) => {
                  if (e.target.files) {
                    setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                    e.target.value = '';
                  }
                }}
              />
            </div>
            <p className="text-[11px] text-ink-500 mt-1">{tt("Max. 50 Mo par fichier, 100 Mo cumulés. Les pièces sont chiffrées.")}</p>
          </div>
        </form>

        <footer className="px-6 py-4 border-t border-ink-200 bg-ink-50/40 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">{tt("Annuler")}</button>
          <button type="button" onClick={submit} disabled={busy || !to.trim() || !subject.trim()} className="btn-accent">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" strokeWidth={2.4} />}{tt("Envoyer")}</button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SECURE COMPOSER MODAL — E2E chiffré (modèle Tutanota)
   ════════════════════════════════════════════════════════════════════════ */
function SecureComposerModal({
  open, onClose, onSent, rhEmail,
}: {
  open: boolean;
  onClose: () => void;
  onSent: () => void;
  rhEmail: string;
}) {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [secretPhrase, setSecretPhrase] = useState('');
  const [expiresHours, setExpiresHours] = useState<number>(72);
  const [maxDownloads, setMaxDownloads] = useState<number>(3);

  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const [busy, setBusy] = useState(false);
  const [contacts, setContacts] = useState<RhContact[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [searching, setSearching] = useState(false);

  const [result, setResult] = useState<{
    package_id: string;
    decrypt_code: string;
    expires_at: string;
    max_downloads: number;
    attachments_count: number;
    warning: string;
  } | null>(null);

  const mountedRef = useRef(true);
  const toastIdRef = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (open) {
      setTo('');
      setSubject('');
      setBody('');
      setSecretPhrase('');
      setExpiresHours(72);
      setMaxDownloads(3);
      setSelectedDocIds([]);
      setBusy(false);
      setResult(null);
    }
  }, [open]);

  // Recherche contacts
  useEffect(() => {
    if (!open) return;
    let cancel = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await rhEmailsContacts(to.trim());
        if (!cancel) setContacts(r);
      } catch { /* noop */ }
      finally { if (!cancel) setSearching(false); }
    }, 200);
    return () => { cancel = true; clearTimeout(t); };
  }, [to, open]);

  const pickContact = (c: RhContact) => {
    setTo(c.email_interne);
    setShowSuggest(false);
  };

  const loadDocs = async () => {
    if (docs.length > 0) return;
    setLoadingDocs(true);
    try {
      const list = await listDocuments();
      if (mountedRef.current) setDocs(Array.isArray(list) ? list : []);
    } catch (err: any) {
      toast.error(err?.message || tt("Impossible de charger les documents"));
    } finally {
      if (mountedRef.current) setLoadingDocs(false);
    }
  };

  const toggleDoc = (id: string) => {
    setSelectedDocIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleClose = useCallback(() => {
    if (toastIdRef.current) {
      toast.dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }
    setBusy(false);
    onClose();
  }, [onClose]);

  const submit = async () => {
    if (!to.trim() || !subject.trim()) {
      toast.error(tt("Destinataire et sujet requis"));
      return;
    }
    if (!secretPhrase.trim()) {
      toast.error(tt("Phrase secrète requise"));
      return;
    }
    if (busy) return;

    setBusy(true);
    const tId = toast.loading(tt("Chiffrement et envoi…"));
    toastIdRef.current = tId;

    try {
      const r = await secureSend(
        {
          recipient: to.trim(),
          subject: subject.trim(),
          body,
          doc_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
          expires_hours: expiresHours,
          max_downloads: maxDownloads,
        },
        secretPhrase.trim(),
      );

      if (!mountedRef.current) {
        toast.success(tt("Message sécurisé envoyé"), { id: tId });
        return;
      }

      toast.success(tt("Message sécurisé envoyé"), { id: tId });
      toastIdRef.current = null;
      setResult(r);
      setSecretPhrase('');
      onSent();
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur"), { id: tId });
      toastIdRef.current = null;
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.decrypt_code);
      toast.success(tt("Code copié"));
    } catch {
      toast.error(tt("Impossible de copier"));
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(15,14,10,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={handleClose}
    >
      <div
        className="panel w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)' }}
          >
            <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">{tt("Envoi chiffré de bout en bout")}</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">{tt("Message sécurisé")}</h2>
          </div>
          <button onClick={handleClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        {result ? (
          /* ─── Vue résultat ─── */
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-xl border border-green-200 bg-green-50/60 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-ink-900">{tt("Paquet sécurisé envoyé")}</p>
                  <p className="text-[12px] text-ink-700 mt-1">{result.warning}</p>
                </div>
              </div>
            </div>

            <div>
              <label className="label-base flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />{" "}{tt("Code de déchiffrement")}</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 font-mono text-lg font-bold text-ink-900 tracking-widest bg-ink-50 border border-ink-200 rounded-md px-4 py-3 select-all">
                  {result.decrypt_code}
                </code>
                <button onClick={copyCode} className="btn-outline h-12 px-3" title={tt("Copier")}>
                  <Copy className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[11px] text-ink-500 mt-2 leading-relaxed">
                <AlertTriangle className="inline h-3 w-3 text-amber-600 me-1" />{tt("Transmettez ce code")}{" "}<strong>hors-bande</strong>{" "}{tt("(SMS, téléphone, en personne).")}<strong>{" "}{tt("Jamais")}</strong>{" "}{tt("par email ou messagerie. Ce code n'est affiché qu'une seule fois.")}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">{tt("Expire le")}</div>
                <div className="font-semibold text-ink-900 mt-1">{fmtFull(result.expires_at)}</div>
              </div>
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">{tt("Ouvertures max")}</div>
                <div className="font-semibold text-ink-900 mt-1 tabular-nums">{result.max_downloads}</div>
              </div>
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">{tt("Pièces jointes")}</div>
                <div className="font-semibold text-ink-900 mt-1 tabular-nums">{result.attachments_count}</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={handleClose} className="btn-accent">
                <CheckCircle2 className="h-4 w-4" />{" "}{tt("Terminé")}</button>
            </div>
          </div>
        ) : (
          /* ─── Vue formulaire ─── */
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="rounded-xl border border-ink-300 bg-ink-50/40 p-3 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-ink-700 shrink-0 mt-0.5" />
                <p className="text-[12px] text-ink-700 leading-relaxed">{tt("Vous le recevrez après envoi — à transmettre hors-bande au destinataire.")}</p>
              </div>

              {/* Destinataire */}
              <div className="relative">
                <label className="label-base">{tt("Destinataire")}</label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input
                    className="input-base ps-9"
                    value={to}
                    onChange={(e) => { setTo(e.target.value); setShowSuggest(true); }}
                    onFocus={() => setShowSuggest(true)}
                    placeholder="employe_xxxxx@internal.rh"
                    required
                  />
                  {searching && (
                    <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 animate-spin" />
                  )}
                </div>
                {showSuggest && contacts.length > 0 && (
                  <div className="absolute z-10 start-0 end-0 mt-1 max-h-60 overflow-y-auto rounded-md border border-ink-200 bg-white shadow-raise-lg divide-y divide-ink-150">
                    {contacts.slice(0, 12).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickContact(c)}
                        className="w-full flex items-center gap-3 px-3 py-2 text-start hover:bg-accent-50/70 transition-colors"
                      >
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                          style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
                        >
                          {(c.prenom[0] || '') + (c.nom[0] || '')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-ink-900 truncate">{c.prenom} {c.nom}</div>
                          <div className="text-[11px] text-ink-500 truncate font-mono">{c.email_interne}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sujet */}
              <div>
                <label className="label-base">{tt("Sujet")}</label>
                <input
                  className="input-base"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={tt("Objet du message")}
                  required
                />
              </div>

              {/* Corps */}
              <div>
                <label className="label-base">{tt("Message (chiffré)")}</label>
                <textarea
                  className="input-base min-h-[160px] py-3 leading-relaxed resize-y"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={tt("Contenu confidentiel…")}
                />
              </div>

              {/* Phrase secrète */}
              <div>
                <label className="label-base flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />{" "}{tt("Phrase secrète de l'entreprise")}</label>
                <input
                  type="password"
                  autoComplete="off"
                  className="input-base font-mono"
                  value={secretPhrase}
                  onChange={(e) => setSecretPhrase(e.target.value)}
                  placeholder={tt("Saisissez votre phrase secrète")}
                  required
                />
                <p className="text-[11px] text-ink-500 mt-1">{tt("Requise pour déchiffrer les pièces jointes avant le ré-chiffrement E2E. Elle reste locale et n'est jamais stockée.")}</p>
              </div>

              {/* Options de sécurité */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-base flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />{" "}{tt("Expiration (heures)")}</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    className="input-base"
                    value={expiresHours}
                    onChange={(e) => setExpiresHours(Math.max(1, parseInt(e.target.value || '72', 10)))}
                  />
                </div>
                <div>
                  <label className="label-base flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" />{" "}{tt("Ouvertures max")}</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="input-base"
                    value={maxDownloads}
                    onChange={(e) => setMaxDownloads(Math.max(1, parseInt(e.target.value || '3', 10)))}
                  />
                </div>
              </div>

              {/* Pièces jointes via documents */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="label-base flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />{" "}{tt("Pièces jointes (documents)")}</label>
                  <button
                    type="button"
                    onClick={loadDocs}
                    disabled={loadingDocs}
                    className="tag border-dashed border-ink-300 hover:bg-accent-50"
                  >
                    {loadingDocs ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                    {docs.length === 0 ? tt("Charger mes documents") : tt("Recharger")}
                  </button>
                </div>

                {docs.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto rounded-md border border-ink-200 divide-y divide-ink-150">
                    {docs.map((d) => {
                      const checked = selectedDocIds.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleDoc(d.id)}
                          className={[
                            'w-full flex items-center gap-2 px-3 py-2 text-start text-[12.5px] transition-colors',
                            checked ? 'bg-accent-50/60' : 'hover:bg-ink-50',
                          ].join(' ')}
                        >
                          <input type="checkbox" checked={checked} readOnly className="accent-accent-500" />
                          <FileText className="h-3.5 w-3.5 text-ink-500 shrink-0" />
                          <span className="flex-1 truncate font-medium text-ink-900">{d.name}</span>
                          <span className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">{d.type}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedDocIds.length > 0 && (
                  <p className="text-[11px] text-ink-500 mt-1">{tt("{{count}} document(s) sélectionné(s).", { count: selectedDocIds.length })}</p>
                )}
              </div>
            </div>

            <footer className="px-6 py-4 border-t border-ink-200 bg-ink-50/40 flex justify-end gap-2">
              <button type="button" onClick={handleClose} className="btn-outline" disabled={busy}>{tt("Annuler")}</button>
              <button
                type="button"
                onClick={submit}
                disabled={busy || !to.trim() || !subject.trim() || !secretPhrase.trim()}
                className="btn-accent"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" strokeWidth={2.4} />}{tt("Envoyer chiffré")}</button>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}



/* ════════════════════════════════════════════════════════════════════════
   SECURE INBOX MODAL — Liste reçus / envoyés + ouverture avec code
   ════════════════════════════════════════════════════════════════════════ */
function SecureInboxModal({
  open, onClose, rhEmail,
}: {
  open: boolean;
  onClose: () => void;
  rhEmail: string;
}) {
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [received, setReceived] = useState<SecurePackageMeta[]>([]);
  const [sent, setSent] = useState<SecurePackageMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<SecurePackageMeta | null>(null);
  const [code, setCode] = useState('');
  const [opened, setOpened] = useState<OpenedPackage | null>(null);
  const [opening, setOpening] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([
        secureListReceived().catch(() => []),
        secureListSent().catch(() => []),
      ]);
      setReceived(Array.isArray(r) ? r : []);
      setSent(Array.isArray(s) ? s : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setSelected(null);
      setOpened(null);
      setCode('');
      refresh();
    }
  }, [open, refresh]);

  const handleOpen = async () => {
    if (!selected) return;
    if (!validateDecryptCode(code)) {
      toast.error(tt("Format de code invalide (XXXX-XXXX-XXXX-XXXX)"));
      return;
    }
    setOpening(true);
    const t = toast.loading(tt("Déchiffrement…"));
    try {
      const r = await secureOpen(selected.id, code);
      toast.success(tt("Paquet ouvert"), { id: t });
      setOpened(r);
      refresh();
    } catch (err: any) {
      toast.error(err?.message || tt("Code incorrect"), { id: t });
    } finally {
      setOpening(false);
    }
  };

  const handleDownloadAtt = async (att: SecureAttachment) => {
    try {
      if (att.content_b64) {
        secureDownloadFromBase64(att);
      } else if (att.download_required && selected) {
        const blob = await secureDownloadAttachment(selected.id, att.filename, code);
        triggerBlobDownload(blob, att.filename);
      }
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur de téléchargement"));
    }
  };

  const handleRevoke = async (pkgId: string) => {
    if (!confirm(tt("Révoquer ce paquet ? Le destinataire ne pourra plus l'ouvrir."))) return;
    const t = toast.loading(tt("Révocation…"));
    try {
      await secureRevoke(pkgId);
      toast.success(tt("Paquet révoqué"), { id: t });
      refresh();
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur"), { id: t });
    }
  };

  const statusColor = (s: SecurePackageMeta['status']) => {
    switch (s) {
      case 'ouvert': return 'bg-green-100 text-green-800 border-green-200';
      case 'révoqué': return 'bg-red-100 text-red-800 border-red-200';
      case 'expiré': return 'bg-ink-100 text-ink-600 border-ink-200';
      case 'verrouillé': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'épuisé': return 'bg-ink-100 text-ink-600 border-ink-200';
      default: return 'bg-accent-50 text-ink-900 border-accent-200';
    }
  };

  const list = tab === 'received' ? received : sent;

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(15,14,10,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-4xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)' }}
          >
            <Lock className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">{tt("Messagerie chiffrée E2E")}</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">{tt("Boîte sécurisée")}</h2>
          </div>
          <button onClick={refresh} className="btn-ghost h-9 w-9 p-0" title={tt("Actualiser")}>
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-ink-200 flex gap-1">
          {(['received', 'sent'] as const).map((k) => (
            <button
              key={k}
              onClick={() => { setTab(k); setSelected(null); setOpened(null); setCode(''); }}
              className={[
                'px-4 py-2 text-[12.5px] font-semibold rounded-t-md transition-colors',
                tab === k ? 'bg-white text-ink-900 border border-ink-200 border-b-white -mb-px' : 'text-ink-500 hover:text-ink-900',
              ].join(' ')}
            >
              {k === 'received' ? tt("Reçus ({{length}})", { length: received.length }) : tt("Envoyés ({{length}})", { length: sent.length })}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(280px,360px)_1fr]">
          {/* Liste */}
          <div className="border-e border-ink-200 overflow-y-auto">
            {loading ? (
              <div className="p-3 space-y-2">
                {[0, 1, 2].map(i => <div key={i} className="h-16 rounded-md bg-ink-100/70 animate-shimmer" />)}
              </div>
            ) : list.length === 0 ? (
              <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Lock className="h-6 w-6 text-ink-400" />
                </div>
                <div className="text-sm text-ink-600 font-medium">{tt("Aucun paquet")}</div>
              </div>
            ) : (
              list.map((p) => {
                const active = selected?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => { setSelected(p); setOpened(null); setCode(''); }}
                    className={[
                      'w-full text-start px-3 py-3 border-b border-ink-150 transition-colors',
                      active ? 'bg-accent-50/70' : 'hover:bg-accent-50/40',
                    ].join(' ')}
                  >
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-ink-700 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-ink-900">
                            {tab === 'received' ? p.sender : tt("À {{recipient}}", { recipient: p.recipient })}
                          </span>
                          <span className="ms-auto text-[10px] font-mono text-ink-500 tabular-nums shrink-0">
                            {fmtTime(p.sent_at)}
                          </span>
                        </div>
                        <div className="truncate text-[12px] text-ink-700 mt-0.5">{p.subject_hint || tt("(sans objet)")}</div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusColor(p.status)}`}>
                            {p.status}
                          </span>
                          <span className="text-[10px] text-ink-500">
                            {p.downloads_remaining}/{p.max_downloads} ouvertures
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Détail */}
          <div className="overflow-y-auto">
            {!selected ? (
              <div className="h-full flex items-center justify-center p-8 text-center">
                <div>
                  <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                    <Lock className="h-7 w-7 text-ink-400" />
                  </div>
                  <div className="font-display text-xl text-ink-900">{tt("Sélectionnez un paquet")}</div>
                </div>
              </div>
            ) : opened ? (
              /* Vue déchiffrée */
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="font-display text-2xl text-ink-900 leading-tight">{opened.subject}</h3>
                  <div className="mt-1 text-[12px] text-ink-600 flex flex-wrap gap-x-3">
                    <span className="inline-flex items-center gap-1"><User2 className="h-3 w-3" /> {opened.sender}</span>
                    <span className="text-ink-400">·</span>
                    <span className="font-mono">{fmtFull(opened.sent_at)}</span>
                  </div>
                </div>

                <div className="rounded-md border border-ink-200 bg-paper p-4">
                  <div className="prose prose-sm max-w-none text-ink-800 whitespace-pre-wrap break-words leading-relaxed">
                    {autoLinkify(opened.body || '(message vide)')}
                  </div>
                </div>

                {opened.attachments.length > 0 && (
                  <div>
                    <div className="label-base flex items-center gap-1.5">
                      <Paperclip className="h-3.5 w-3.5" />{" "}{tt("Pièces jointes ({{length}})", { length: opened.attachments.length })}</div>
                    <div className="space-y-2 mt-1">
                      {opened.attachments.map((att, i) => (
                        <button
                          key={i}
                          onClick={() => handleDownloadAtt(att)}
                          className="flex items-center gap-2 w-full text-start p-2 rounded-md hover:bg-white border border-ink-200 hover:border-accent-300 transition-colors"
                        >
                          <Paperclip className="h-4 w-4 text-ink-400 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-ink-900 truncate font-medium">{att.filename}</p>
                            <p className="text-[11px] text-ink-500">{tt("{{toFixed}} Ko · {{mime_type}}", { toFixed: (att.size_bytes / 1024).toFixed(0), mime_type: att.mime_type })}</p>
                          </div>
                          <Download className="h-4 w-4 text-accent-600 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {opened.warning && (
                  <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-ink-800">{opened.warning}</p>
                  </div>
                )}

                <div className="text-[11px] text-ink-500">{tt("Ouvertures restantes :")}{" "}<span className="font-bold tabular-nums">{opened.downloads_remaining}</span>
                </div>
              </div>
            ) : (
              /* Vue verrouillée ou envoi */
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div
                    className="h-12 w-12 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
                    style={{ background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)' }}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl text-ink-900 leading-tight truncate">
                      {selected.subject_hint || tt("(sans objet)")}
                    </h3>
                    <div className="mt-1 text-[12px] text-ink-600">
                      <div className="flex items-center gap-1.5"><User2 className="h-3 w-3" />{" "}{tt("De :")}{" "}<span className="font-semibold">{selected.sender}</span></div>
                      <div className="flex items-center gap-1.5"><AtSign className="h-3 w-3" />{" "}{tt("À :")}{" "}<span className="font-mono">{selected.recipient}</span></div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-ink-500">{tt("Envoyé le {{fmtFull}}", { fmtFull: fmtFull(selected.sent_at) })}{selected.expires_at && <>{" "}{tt("· Expire le {{fmtFull}}", { fmtFull: fmtFull(selected.expires_at) })}</>}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">{tt("Ouvertures")}</div>
                    <div className="font-bold text-ink-900 tabular-nums">{selected.downloads_remaining}/{selected.max_downloads}</div>
                  </div>
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">{tt("Statut")}</div>
                    <div className={`inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusColor(selected.status)}`}>
                      {selected.status}
                    </div>
                  </div>
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">{tt("Tentatives")}</div>
                    <div className="font-bold text-ink-900 tabular-nums">{selected.failed_attempts}</div>
                  </div>
                </div>

                {tab === 'received' && !selected.is_revoked && !selected.is_expired && selected.downloads_remaining > 0 ? (
                  <div className="rounded-xl border border-ink-300 bg-ink-50/40 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-ink-700" />
                      <span className="text-sm font-semibold text-ink-900">{tt("Code de déchiffrement requis")}</span>
                    </div>
                    <input
                      className="input-base font-mono uppercase tracking-widest text-center text-base"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder={tt("XXXX-XXXX-XXXX-XXXX")}
                      maxLength={19}
                    />
                    <p className="text-[11px] text-ink-500">
                      <AlertTriangle className="inline h-3 w-3 text-amber-600 me-1" />{tt("5 tentatives maximum avant verrouillage automatique.")}</p>
                    <button
                      onClick={handleOpen}
                      disabled={opening || !validateDecryptCode(code)}
                      className="btn-accent w-full"
                    >
                      {opening ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unlock className="h-4 w-4" strokeWidth={2.4} />}{tt("Déchiffrer et ouvrir")}</button>
                  </div>
                ) : tab === 'sent' && !selected.is_revoked && !selected.is_expired ? (
                  <button
                    onClick={() => handleRevoke(selected.id)}
                    className="btn-outline w-full text-danger border-red-200 hover:bg-red-50"
                  >
                    <Ban className="h-4 w-4" />{" "}{tt("Révoquer ce paquet")}</button>
                ) : (
                  <div className="rounded-md border border-ink-200 bg-ink-50/40 p-3 text-[12px] text-ink-600 text-center">{tt("Ce paquet n'est plus accessible.")}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ════════════════════════════════════════════════════════════════════════
   IMAGE LIGHTBOX — visualiseur plein écran (flèches, Échap, téléchargement)
   ════════════════════════════════════════════════════════════════════════ */
function ImageLightbox({
  items, index, onIndex, onClose, onDownload,
}: {
  items: { att: AttachmentMeta; url?: string }[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  onDownload: (att: AttachmentMeta) => void;
}) {
  const total = items.length;
  const current = items[index];

  const prev = useCallback(() => onIndex((index - 1 + total) % total), [index, total, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % total), [index, total, onIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, prev, next]);

  if (!current) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex flex-col animate-fade-in"
      style={{ background: 'rgba(8,8,6,0.92)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      {/* Barre du haut */}
      <div
        className="flex items-center gap-3 px-4 py-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{current.att.filename}</p>
          <p className="text-[11px] text-white/60 font-mono">
            {index + 1} / {total} · {current.att.size_human}
          </p>
        </div>
        <button
          onClick={() => onDownload(current.att)}
          className="h-9 px-3 rounded-md bg-white/10 hover:bg-white/20 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
          title={tt("Télécharger")}
        >
          <Download className="h-4 w-4" />{" "}{tt("Télécharger")}</button>
        <button
          onClick={onClose}
          className="h-9 w-9 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          title={tt("Fermer (Échap)")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Image */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center px-4 pb-2">
        {total > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute start-3 z-10 h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            title={tt("Précédente")}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {current.url ? (
          <img
            src={current.url}
            alt={current.att.filename}
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full object-contain rounded-md shadow-2xl"
          />
        ) : (
          <Loader2 className="h-8 w-8 text-white/70 animate-spin" />
        )}

        {total > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute end-3 z-10 h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            title={tt("Suivante")}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bandeau de miniatures */}
      {total > 1 && (
        <div
          className="px-4 pb-4 pt-2 flex gap-2 justify-center overflow-x-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {items.map((it, i) => (
            <button
              key={it.att.id}
              onClick={() => onIndex(i)}
              className={[
                'h-14 w-14 shrink-0 rounded-md overflow-hidden border-2 transition-all bg-white/10',
                i === index ? 'border-accent-400 scale-105' : 'border-transparent opacity-60 hover:opacity-100',
              ].join(' ')}
            >
              {it.url && <img src={it.url} alt="" className="h-full w-full object-cover" />}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ATTACHMENTS VIEW — images en galerie + autres fichiers en liste
   ════════════════════════════════════════════════════════════════════════ */
const MAX_VISIBLE_TILES = 6;

function AttachmentsView({ emailId }: { emailId: string }) {
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // 1. Liste des pièces jointes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setAttachments([]);
    setImageUrls({});
    setFailedIds(new Set());
    setLightboxIndex(null);
    rhEmailsGetAttachments(emailId)
      .then(list => { if (!cancelled) setAttachments(Array.isArray(list) ? list : []); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [emailId]);

  const images = useMemo(
    () => attachments.filter((a) => isImageAttachment(a) && !failedIds.has(a.id)),
    [attachments, failedIds],
  );
  const files = useMemo(
    () => attachments.filter((a) => !isImageAttachment(a) || failedIds.has(a.id)),
    [attachments, failedIds],
  );

  // 2. Chargement des blobs d'images (avec nettoyage des object URLs)
  useEffect(() => {
    const imgs = attachments.filter(isImageAttachment);
    if (imgs.length === 0) return;

    let cancelled = false;
    const created: string[] = [];

    imgs.forEach(async (att) => {
      try {
        const blob = await rhEmailsDownloadAttachment(att.id);
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        created.push(url);
        setImageUrls((prev) => ({ ...prev, [att.id]: url }));
      } catch {
        if (!cancelled) {
          setFailedIds((prev) => new Set(prev).add(att.id));
        }
      }
    });

    return () => {
      cancelled = true;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [attachments]);

  const handleDownload = async (attachment: AttachmentMeta) => {
    try {
      const blob = await rhEmailsDownloadAttachment(attachment.id);
      triggerBlobDownload(blob, attachment.filename);
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur de téléchargement"));
    }
  };

  if (loading) return <p className="text-sm text-ink-500 py-2 px-4">{tt("Chargement des pièces jointes…")}</p>;
  if (attachments.length === 0) return null;

  const lightboxItems = images.map((att) => ({ att, url: imageUrls[att.id] }));

  /** Tuile image (vignette cliquable) */
  const Tile = ({
    att, className = '', overlay,
  }: { att: AttachmentMeta; className?: string; overlay?: React.ReactNode }) => {
    const url = imageUrls[att.id];
    const idx = images.findIndex((x) => x.id === att.id);
    return (
      <button
        type="button"
        onClick={() => setLightboxIndex(idx)}
        title={att.filename}
        className={[
          'group relative overflow-hidden rounded-lg border border-ink-200 bg-ink-100/60',
          'hover:border-accent-400 hover:shadow-raise transition-all focus:outline-none focus:ring-2 focus:ring-accent-400',
          className,
        ].join(' ')}
      >
        {url ? (
          <img
            src={url}
            alt={att.filename}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center animate-shimmer">
            <ImageIcon className="h-6 w-6 text-ink-300" />
          </div>
        )}
        {/* Nom au survol */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 px-2 py-1 text-[10px] font-medium text-white truncate bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          {att.filename}
        </span>
        {overlay}
      </button>
    );
  };

  /** Galerie adaptée au nombre d'images */
  const renderGallery = () => {
    const n = images.length;
    if (n === 0) return null;

    // 1 image : grande, ratio préservé
    if (n === 1) {
      const att = images[0];
      const url = imageUrls[att.id];
      return (
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          title={att.filename}
          className="group relative block max-w-full rounded-lg border border-ink-200 bg-ink-100/60 overflow-hidden hover:border-accent-400 hover:shadow-raise transition-all"
        >
          {url ? (
            <img
              src={url}
              alt={att.filename}
              className="block max-h-56 max-w-full w-auto object-contain mx-auto"
            />
          ) : (
            <div className="h-40 w-64 flex items-center justify-center animate-shimmer">
              <ImageIcon className="h-7 w-7 text-ink-300" />
            </div>
          )}
        </button>
      );
    }

    // 2 images : côte à côte
    if (n === 2) {
      return (
        <div className="grid grid-cols-2 gap-2 h-44">
          {images.map((att) => <Tile key={att.id} att={att} />)}
        </div>
      );
    }

    // 3 images : 1 grande à gauche + 2 empilées à droite
    if (n === 3) {
      return (
        <div className="grid grid-cols-2 grid-rows-2 gap-2 h-56">
          <Tile att={images[0]} className="row-span-2" />
          <Tile att={images[1]} />
          <Tile att={images[2]} />
        </div>
      );
    }

    // 4+ : grille de tuiles carrées, "+N" sur la dernière
    const visible = images.slice(0, MAX_VISIBLE_TILES);
    const hidden = n - visible.length;
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {visible.map((att, i) => {
          const isLast = i === visible.length - 1 && hidden > 0;
          return (
            <Tile
              key={att.id}
              att={att}
              className="aspect-square"
              overlay={isLast ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-white text-xl font-bold">
                  +{hidden}
                </span>
              ) : undefined}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="border-t border-ink-200 p-4 bg-ink-50/30 space-y-4">
      {/* Images */}
      {images.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-600 mb-2 flex items-center gap-1.5">
            <ImageIcon className="h-3.5 w-3.5" />{tt("Images ({{length}})", { length: images.length })}</h4>
          {renderGallery()}
        </div>
      )}

      {/* Autres fichiers */}
      {files.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-600 mb-2 flex items-center gap-1.5">
            <Paperclip className="h-3.5 w-3.5" />
            {images.length > 0 ? tt("Autres fichiers ({{length}})", { length: files.length }) : tt("Pièces jointes ({{length}})", { length: files.length })}
          </h4>
          <div className="space-y-2">
            {files.map((att) => (
              <button
                key={att.id}
                onClick={() => handleDownload(att)}
                className="flex items-center gap-2 w-full text-start p-2 rounded-md hover:bg-white border border-ink-200 hover:border-accent-300 transition-colors"
              >
                <Paperclip className="h-4 w-4 text-ink-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink-900 truncate font-medium">{att.filename}</p>
                  <p className="text-[11px] text-ink-500">{att.size_human}</p>
                </div>
                <Download className="h-4 w-4 text-accent-600 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visualiseur */}
      {lightboxIndex !== null && images.length > 0 && (
        <ImageLightbox
          items={lightboxItems}
          index={Math.min(lightboxIndex, images.length - 1)}
          onIndex={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */
const FOLDERS: { id: EmailFolder; label: string; Icon: any; gradient: string; solid: string }[] = [
  { id: 'inbox',  label: tt("Boîte de réception"), Icon: Inbox,    gradient: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', solid: '#F5C518' },
  { id: 'unread', label: tt("Non lus"),            Icon: MailOpen, gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', solid: '#EF4444' },
  { id: 'sent',   label: tt("Envoyés"),            Icon: Send,     gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', solid: '#10B981' },
  { id: 'all',    label: tt("Tous les messages"),  Icon: Mail,     gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)', solid: '#64748B' },
];

export default function EmailsPage() {
  const [folder, setFolder] = useState<EmailFolder>('inbox');
  const [emails, setEmails] = useState<RhEmail[]>([]);
  const [stats, setStats] = useState<RhEmailStats | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 5;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statutFilter, setStatutFilter] = useState<'' | 'read' | 'unread'>('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const { entreprise } = useAuth();
  const rhEmail = entreprise?.rhEmail || '';

  const [composer, setComposer] = useState<{
    open: boolean; to?: string; subject?: string; body?: string;
  }>({ open: false });

  // ── Secure
  const [secureComposerOpen, setSecureComposerOpen] = useState(false);
  const [secureInboxOpen, setSecureInboxOpen] = useState(false);

  const mounted = useRef(true);
  const detailScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);


  const refresh = useCallback(async (reset = true) => {
    try {
      const currentOffset = reset ? 0 : offset;
      const [list, st] = await Promise.all([
        rhEmailsSearch({
          folder,
          q: debouncedSearch || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          statut: statutFilter || undefined,
          limit: PAGE_SIZE,
          offset: currentOffset,
        }).catch(() => []),
        rhEmailsStats().catch(() => null),
      ]);
      if (!mounted.current) return;
      const arr = Array.isArray(list) ? list : [];
      setEmails(reset ? arr : (prev) => [...prev, ...arr]);
      setHasMore(arr.length >= PAGE_SIZE);
      setOffset(reset ? arr.length : currentOffset + arr.length);
      setStats(st);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [folder, offset, debouncedSearch, dateFrom, dateTo, statutFilter]);

  const loadMore = useCallback(() => refresh(false), [refresh]);

  useEffect(() => {
    mounted.current = true;
    setOffset(0);
    refresh(true);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh(true);
    }, 99_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      mounted.current = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [folder, debouncedSearch, dateFrom, dateTo, statutFilter]);



  const visibleEmails = useMemo(() => {
    return emails.slice(0, visibleCount);
  }, [emails, visibleCount]);

  const canShowMore = visibleCount < emails.length || (!debouncedSearch && hasMore);

  const handleShowMore = () => {
    const needsApiRequest = visibleCount >= emails.length;
    setVisibleCount((current) => current + PAGE_SIZE);
    if (needsApiRequest && !debouncedSearch && hasMore) {
      loadMore();
    }
  };
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [folder, search]);


  useEffect(() => {
    if (emails.length > 0 && !emails.find((e) => e.id === selectedId)) {
      setSelectedId(emails[0].id);
    } else if (emails.length === 0) {
      setSelectedId(null);
    }
  }, [emails, selectedId]);

  const selected = emails.find((e) => e.id === selectedId) || null;

  const selectedIsSent = selected?.sender === rhEmail;

  useEffect(() => {
    (async () => {
      if (!selected) return;
      if (selectedIsSent) return;
      if (selected.is_read) return;
      try {
        await rhEmailsMarkRead(selected.id);
        setEmails((prev) => prev.map((e) => e.id === selected.id ? { ...e, is_read: true } : e));
        rhEmailsStats().then(setStats).catch(() => {});
      } catch { /* noop */ }
    })();
  }, [selected?.id, selectedIsSent, selected?.is_read]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      detailScrollRef.current?.scrollTo({
        top: 0,
        behavior: 'auto',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [selectedId]);

  const openReply = () => {
    if (!selected) return;
    setComposer({
      open: true,
      to: selectedIsSent ? selected.recipient : selected.sender,
      subject: selected.subject.startsWith('Re:') ? selected.subject : `Re: ${selected.subject}`,
      body: `\n\n\n──────────\nLe ${fmtFull(selected.timestamp)}, ${selected.sender} a écrit :\n${selected.body.split('\n').map(l => `> ${l}`).join('\n')}`,
    });
  };

  const openForward = () => {
    if (!selected) return;
    setComposer({
      open: true,
      subject: selected.subject.startsWith('Tr:') ? selected.subject : `Tr: ${selected.subject}`,
      body: `\n\n──────────\nMessage transféré\nDe : ${selected.sender}\nLe : ${fmtFull(selected.timestamp)}\nObjet : ${selected.subject}\n\n${selected.body}`,
    });
  };

  if (!rhEmail) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-center">
        <div className="panel p-8 max-w-md">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-red-50 border border-red-200 shadow-raise mb-4">
            <Mail className="h-6 w-6 text-danger" />
          </div>
          <h2 className="text-xl font-bold text-ink-900 mb-2">{tt("Adresse RH non configurée")}</h2>
          <p className="text-sm text-ink-500">{tt("Votre adresse e-mail interne n'a pas été définie. Veuillez contacter le support pour activer votre boîte de messagerie.")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
        <div
          className="pointer-events-none absolute -top-32 -end-20 w-[420px] h-[420px] rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F5C51866 0%, transparent 60%)' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />

        <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <Mail className="h-3 w-3 text-accent-400" />{tt("Messagerie interne · Chiffrée")}</div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">{tt("Vos")}<span className="relative inline-block ms-2">
                <span className="relative z-10">{tt("messages RH")}</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                  style={{ background: 'linear-gradient(90deg, #F5C518 0%, transparent 100%)' }}
                />
              </span>
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl flex items-center gap-1.5">
              <Crown className="h-3.5 w-3.5 text-accent-600" />{tt("Boîte")}{" "}<span className="font-mono font-semibold text-ink-700">{rhEmail}</span>{" "}{tt("— isolée, chiffrée à la volée.")}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => refresh(true)} className="btn-outline" title={tt("Actualiser")}>
              <RefreshCw className="h-4 w-4" />
            </button>
            <button onClick={() => setSecureInboxOpen(true)} className="btn-outline" title={tt("Boîte sécurisée")}>
              <Lock className="h-4 w-4" />{tt("Boîte sécurisée")}</button>
            <button onClick={() => setSecureComposerOpen(true)} className="btn-outline border-ink-900 text-ink-900 hover:bg-ink-900 hover:text-white" title={tt("Envoi chiffré E2E")}>
              <ShieldCheck className="h-4 w-4" strokeWidth={2.4} />{tt("Sécurisé")}</button>
            <button onClick={() => setComposer({ open: true })} className="btn-accent shadow-glow-y">
              <Plus className="h-4 w-4" strokeWidth={2.4} />{tt("Composer")}</button>
          </div>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatPill icon={Inbox}     label={tt("Reçus")}   value={stats?.received ?? 0} gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)" solid="#1F2937" delay={0} />
        <StatPill icon={MailOpen}  label={tt("Non lus")} value={stats?.unread ?? 0}   gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)" solid="#EF4444" delay={80} />
        <StatPill icon={Send}      label={tt("Envoyés")} value={stats?.sent ?? 0}     gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)" solid="#10B981" delay={160} />
        <StatPill icon={Mail}      label={tt("Total")}   value={stats?.total ?? 0}    gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)" solid="#F59E0B" delay={240} />
      </div>

      {/* 3-COL LAYOUT */}
      <div className="panel overflow-hidden grid grid-cols-1 md:grid-cols-[220px_minmax(280px,360px)_1fr] md:h-[640px]">

        {/* Sidebar dossiers */}
        <aside className="border-b md:border-b-0 md:border-e border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div className="p-3 space-y-0.5">
            <div className="label-micro px-2 mb-2">{tt("Dossiers")}</div>
            {FOLDERS.map((f) => {
              const count =
                f.id === 'inbox'  ? stats?.received :
                f.id === 'unread' ? stats?.unread :
                f.id === 'sent'   ? stats?.sent :
                stats?.total;
              const active = folder === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFolder(f.id)}
                  className={[
                    'group relative w-full flex items-center gap-2.5 px-3 h-10 rounded-md text-[13px] font-medium transition-all duration-150',
                    active ? 'text-ink-900 font-semibold' : 'text-ink-600 hover:text-ink-900 hover:bg-ink-100/70',
                  ].join(' ')}
                  style={active ? {
                    background: 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)',
                    boxShadow: 'inset 0 0 0 1px #F5C518, 0 1px 0 0 rgb(184 136 0 / 0.08)',
                  } : undefined}
                >
                  {active && (
                    <span
                      className="absolute -start-px top-1.5 bottom-1.5 w-[3px] rounded-e"
                      style={{ background: 'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)' }}
                    />
                  )}
                  <span
                    className={[
                      'h-7 w-7 rounded flex items-center justify-center transition-all shrink-0',
                      active ? '' : 'bg-transparent group-hover:bg-white group-hover:border-ink-200 border border-transparent',
                    ].join(' ')}
                    style={active ? {
                      background: f.gradient,
                      boxShadow: `0 4px 12px -2px ${f.solid}55`,
                    } : undefined}
                  >
                    <f.Icon
                      className="h-3.5 w-3.5"
                      strokeWidth={active ? 2.4 : 2}
                      style={{ color: active ? '#0F0E0A' : undefined }}
                    />
                  </span>
                  <span className="flex-1 text-start truncate">{f.label}</span>
                  {count !== undefined && (
                    <span className={[
                      'text-[10px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded',
                      active ? 'bg-white text-ink-900 border border-ink-200' : 'text-ink-500',
                    ].join(' ')}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Bouton vers boîte sécurisée */}
            <button
              onClick={() => setSecureInboxOpen(true)}
              className="group relative w-full flex items-center gap-2.5 px-3 h-10 rounded-md text-[13px] font-medium transition-all duration-150 text-ink-600 hover:text-ink-900 hover:bg-ink-100/70 mt-1"
            >
              <span className="h-7 w-7 rounded flex items-center justify-center bg-transparent group-hover:bg-white group-hover:border-ink-200 border border-transparent shrink-0">
                <Lock className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <span className="flex-1 text-start truncate">{tt("Boîte sécurisée")}</span>
              <ShieldCheck className="h-3 w-3 text-ink-400" />
            </button>
          </div>

          <div className="divider-y mx-3" />

          <div className="px-5 pb-4">
            <div className="label-micro mb-2">{tt("Adresses")}</div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                <span className="font-mono text-ink-700 truncate">{rhEmail}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
                <span className="font-mono text-ink-500 truncate">{SYSTEM_INBOX_ADDR}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Liste */}
        <section className="border-b md:border-b-0 md:border-e border-ink-200 flex flex-col min-h-[400px]">
          <div className="p-3 border-b border-ink-200 bg-white space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                className="input-base ps-9 h-9"
                placeholder={tt("Rechercher dans sujet + contenu…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search !== debouncedSearch && (
                <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 animate-spin" />
              )}
            </div>

            {/* Filtres dates + statut */}
            <div className="flex flex-wrap gap-1.5 items-center">
              <input
                type="date"
                className="input-base h-8 text-[11px] px-2 w-[130px]"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                title={tt("Depuis le")}
              />
              <span className="text-ink-400 text-[11px]">→</span>
              <input
                type="date"
                className="input-base h-8 text-[11px] px-2 w-[130px]"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title={tt("Jusqu'au")}
              />

              <button
                type="button"
                onClick={() => setStatutFilter(statutFilter === 'unread' ? '' : 'unread')}
                className={`tag ${statutFilter === 'unread' ? 'tag-accent' : ''}`}
              >{tt("Non lus")}</button>
              <button
                type="button"
                onClick={() => setStatutFilter(statutFilter === 'read' ? '' : 'read')}
                className={`tag ${statutFilter === 'read' ? 'tag-accent' : ''}`}
              >{tt("Lus")}</button>

              {(dateFrom || dateTo || statutFilter) && (
                <button
                  type="button"
                  onClick={() => { setDateFrom(''); setDateTo(''); setStatutFilter(''); }}
                  className="tag hover:bg-red-50 hover:text-danger ms-auto"
                >
                  <X className="h-3 w-3" />{tt("Effacer")}</button>
              )}
            </div>
          </div>

          {selectedIds.size > 0 && (
            <div className="px-3 py-2 bg-ink-900 text-white flex items-center gap-2 text-[12px]">
              <span className="font-semibold">{tt("{{count}} sélectionné(s)", { count: selectedIds.size })}</span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="ms-auto text-white/70 hover:text-white"
              >{tt("Annuler")}</button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={async () => {
                  if (!confirm(tt("Supprimer {{size}} message(s) ?", { size: selectedIds.size }))) return;
                  setBulkBusy(true);
                  const t = toast.loading(tt("Suppression…"));
                  try {
                    const r = await rhEmailsBulkDelete([...selectedIds]);
                    toast.success(tt("{{deleted}} supprimé(s)", { deleted: r.deleted }), { id: t });
                    setSelectedIds(new Set());
                    setSelectedId(null);
                    refresh(true);
                  } catch (e: any) {
                    toast.error(e?.message || tt("Erreur"), { id: t });
                  } finally {
                    setBulkBusy(false);
                  }
                }}
                className="px-3 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {bulkBusy
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <Trash2 className="h-3.5 w-3.5" />}{tt("Supprimer")}</button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {loading && emails.length === 0 ? (
              <div className="p-3 space-y-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-md bg-ink-100/70 animate-shimmer"
                  />
                ))}
              </div>
            ) : emails.length === 0 ? (
              <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Mail className="h-6 w-6 text-ink-400" />
                </div>

                <div className="text-sm text-ink-600 font-medium">{tt("Aucun message")}</div>

                <p className="text-[11px] text-ink-500 mt-1">
                  {search
                    ? tt("Aucun résultat pour cette recherche")
                    : tt("Cette boîte est vide")}
                </p>
              </div>
            ) : (
              <>
                {visibleEmails.map((email) => (
                  <EmailRow
                    key={email.id}
                    email={email}
                    isSent={email.sender === rhEmail}
                    active={email.id === selectedId}
                    onClick={() => setSelectedId(email.id)}
                    rhEmail={rhEmail}
                    checked={selectedIds.has(email.id)}
                    onCheck={(c) => {
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (c) next.add(email.id); else next.delete(email.id);
                        return next;
                      });
                    }}
                  />
                ))}

                {canShowMore && (
                  <button
                    type="button"
                    onClick={handleShowMore}
                    className="w-full py-3 text-[12px] font-semibold text-accent-700 hover:bg-accent-50/50 transition-colors"
                  >{tt("Charger plus de mails")}</button>
                )}
              </>
            )}
          </div>
        </section>

        {/* Détail */}
        <section className="flex flex-col min-h-[400px] md:min-h-0">

          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-center p-8">
              <div>
                <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Sparkles className="h-7 w-7 text-accent-500" />
                </div>
                <div className="font-display text-2xl text-ink-900">{tt("Sélectionnez un message")}</div>
                <p className="text-sm text-ink-500 mt-1">{tt("Ou composez-en un nouveau pour démarrer.")}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-ink-200 bg-gradient-to-b from-white to-paper">
                <div className="flex items-start gap-3 mb-3">
                  <div
                    className="h-12 w-12 rounded-md flex items-center justify-center text-ink-900 font-bold shrink-0 shadow-flat border border-ink-200"
                    style={{ background: avatarGradient(selectedIsSent ? selected.recipient : selected.sender, rhEmail) }}
                  >
                    {avatarLabel(selectedIsSent ? selected.recipient : selected.sender, rhEmail)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl text-ink-900 leading-tight truncate">
                      {selected.subject || tt("(sans objet)")}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                      <span className="inline-flex items-center gap-1 text-ink-700">
                        <User2 className="h-3 w-3 text-ink-500" />
                        <span className="font-semibold">{selected.sender}</span>
                      </span>
                      <ChevronRight className="h-3 w-3 text-ink-400" />
                      <span className="inline-flex items-center gap-1 text-ink-700">
                        <AtSign className="h-3 w-3 text-ink-500" />
                        <span className="font-mono">{selected.recipient}</span>
                      </span>
                      <span className="ms-auto text-[11px] text-ink-500 font-mono">
                        {fmtFull(selected.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={openReply} className="btn-accent h-9">
                    <Reply className="h-3.5 w-3.5" strokeWidth={2.4} />{tt("Répondre")}</button>
                  <button onClick={openForward} className="btn-outline h-9">
                    <Forward className="h-3.5 w-3.5" />{tt("Transférer")}</button>
                  <button
                    onClick={async () => {
                      if (!confirm(tt("Supprimer ce message ?"))) return;
                      const t = toast.loading(tt("Suppression…"));
                      try {
                        await rhEmailsDelete(selected.id);
                        toast.success(tt("Message supprimé"), { id: t });
                        setSelectedId(null);
                        refresh(true);
                      } catch (e: any) {
                        toast.error(e?.message || tt("Erreur"), { id: t });
                      }
                    }}
                    className="btn-outline h-9 text-danger border-red-200 hover:bg-red-50 ms-auto"
                    title={tt("Supprimer ce message")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  {!selectedIsSent && (
                    <span className="ms-auto tag tag-success">
                      <CheckCircle2 className="h-3 w-3" />{tt("Lu")}</span>
                  )}
                  {selectedIsSent && (
                    <span className="ms-auto tag-accent">
                      <Send className="h-3 w-3" />{tt("Envoyé")}</span>
                  )}
                </div>
              </div>

              {/* Body & Pièces jointes (scroll unique) */}
              <div
                ref={detailScrollRef}
                className="flex-1 min-h-0 overflow-y-auto"
              >
                <div className="p-6">
                  <div className="prose prose-sm max-w-none text-ink-800 whitespace-pre-wrap break-words leading-relaxed">
                    {autoLinkify(selected.body)}
                  </div>
                </div>

                {/* Pièces jointes (images en galerie + fichiers) */}
                <AttachmentsView emailId={selected.id} />
              </div>
            </>
          )}
        </section>
      </div>

      <ComposerModal
        open={composer.open}
        onClose={() => setComposer({ open: false })}
        onSent={() => refresh(true)}
        defaultTo={composer.to}
        defaultSubject={composer.subject}
        defaultBody={composer.body}
        rhEmail={rhEmail}
      />

      <SecureComposerModal
        open={secureComposerOpen}
        onClose={() => setSecureComposerOpen(false)}
        onSent={() => { /* secure list rafraîchie dans son modal */ }}
        rhEmail={rhEmail}
      />

      <SecureInboxModal
        open={secureInboxOpen}
        onClose={() => setSecureInboxOpen(false)}
        rhEmail={rhEmail}
      />
    </div>
  );
}