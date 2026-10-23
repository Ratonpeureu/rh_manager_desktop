import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
  createElement,
  Component } from
'react';
import {
  Mail,
  Inbox,
  Send,
  MailOpen,
  Search,
  Plus,
  RefreshCw,
  X,
  AtSign,
  User2,
  CheckCircle2,
  Loader2,
  Reply,
  Forward,
  Paperclip,
  Download,
  ShieldCheck,
  Lock,
  Copy,
  Clock,
  AlertTriangle,
  FileText,
  Eye,
  Ban,
  Unlock,
  Crown } from
'lucide-react';
import {
  useApi,
  validateDecryptCode,
  type EmailFolder,
  type RhEmail,
  type AttachmentMeta,
  type SecurePackageMeta,
  type OpenedPackage,
  type SecureAttachment } from
'../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/PageHeader';
/* ─────────────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────────────── */
function fmtTime(iso?: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const sameYear = d.getFullYear() === now.getFullYear();
    return d.toLocaleDateString(
      'fr-FR',
      sameYear ?
      {
        day: '2-digit',
        month: 'short'
      } :
      {
        day: '2-digit',
        month: 'short',
        year: '2-digit'
      }
    );
  } catch {
    return iso.slice(0, 16);
  }
}
function fmtFull(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}
function avatarLabel(addr: string) {
  return (addr.split('@')[0] || '?').slice(0, 2).toUpperCase();
}
function autoLinkify(text: string): React.ReactNode {
  const urlRe = /(https?:\/\/[^\s]+)/g;
  return text.split(urlRe).map((p, i) =>
  /^https?:\/\//.test(p) ?
  <a
    key={i}
    href={p}
    target="_blank"
    rel="noreferrer"
    className="text-accent-700 underline decoration-accent-400 hover:decoration-accent-700">
    
        {p}
      </a> :

  <span key={i}>{p}</span>

  );
}
/* ─────────────────────────────────────────────────────────────────
   PAGE
   ───────────────────────────────────────────────────────────────── */
const FOLDERS: {
  id: EmailFolder;
  label: string;
  Icon: any;
  gradient: string;
  solid: string;
}[] = [
{
  id: 'inbox',
  label: 'Boîte de réception',
  Icon: Inbox,
  gradient: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
  solid: '#F5C518'
},
{
  id: 'unread',
  label: 'Non lus',
  Icon: MailOpen,
  gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
  solid: '#EF4444'
},
{
  id: 'sent',
  label: 'Envoyés',
  Icon: Send,
  gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
  solid: '#10B981'
},
{
  id: 'all',
  label: 'Tous',
  Icon: Mail,
  gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
  solid: '#64748B'
}];

type Props = {
  emails: any[] | null;
  loading: boolean;
  onRefresh: () => void;
};
export function Messagerie({
  emails: emailsProp,
  loading: loadingProp,
  onRefresh
}: Props) {
  const api = useApi();
  const { user } = useAuth();
  const toast = useToast();
  const myEmail = user?.email_interne || user?.email || '';
  const [folder, setFolder] = useState<EmailFolder>('inbox');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentMeta[] | null>(null);
  const [composer, setComposer] = useState<{
    open: boolean;
    to?: string;
    subject?: string;
    body?: string;
  }>({
    open: false
  });
  const [secureComposerOpen, setSecureComposerOpen] = useState(false);
  const [secureInboxOpen, setSecureInboxOpen] = useState(false);
  // Securisé : compteur pour pastille
  const [securePending, setSecurePending] = useState(0);
  useEffect(() => {
    api('/secure-send/received').
    then((r: SecurePackageMeta[]) => {
      const pending = (Array.isArray(r) ? r : []).filter(
        (p) => !p.is_opened && !p.is_revoked && !p.is_expired
      );
      setSecurePending(pending.length);
    }).
    catch(() => {});
  }, [api, secureInboxOpen]);
  const emails = emailsProp || [];
  /* ── Filtres ─────────────────────────────────────────────── */
  const filteredByFolder = useMemo(() => {
    if (folder === 'unread')
    return emails.filter((e) => !e.is_read && e.recipient === myEmail);
    if (folder === 'sent') return emails.filter((e) => e.sender === myEmail);
    if (folder === 'inbox') return emails.filter((e) => e.recipient === myEmail);
    return emails;
  }, [emails, folder, myEmail]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filteredByFolder;
    return filteredByFolder.filter((e: RhEmail) =>
    (e.subject + ' ' + e.body + ' ' + e.sender + ' ' + e.recipient).
    toLowerCase().
    includes(q)
    );
  }, [filteredByFolder, search]);
  useEffect(() => {
    if (
    filtered.length > 0 &&
    !filtered.find((e: RhEmail) => e.id === selectedId))
    {
      setSelectedId(filtered[0].id);
    } else if (filtered.length === 0) {
      setSelectedId(null);
    }
  }, [filtered, selectedId]);
  const selected = filtered.find((e: RhEmail) => e.id === selectedId) || null;
  const selectedIsSent = selected?.sender === myEmail;
  /* ── Marque comme lu ────────────────────────────────────── */
  useEffect(() => {
    if (!selected || selectedIsSent || selected.is_read) return;
    api(`/emails/${selected.id}/read`, {
      method: 'PATCH'
    }).
    then(() => onRefresh()).
    catch(() => {});
  }, [selected?.id]);
  /* ── Pièces jointes ─────────────────────────────────────── */
  useEffect(() => {
    setAttachments(null);
    if (!selected?.has_attachments) return;
    api(`/emails/${selected.id}/attachments`).
    then((a: AttachmentMeta[]) => setAttachments(a)).
    catch(() => setAttachments([]));
  }, [selected?.id, selected?.has_attachments]);
  /* ── Stats sidebar ──────────────────────────────────────── */
  const counts = useMemo(() => {
    return {
      inbox: emails.filter((e) => e.recipient === myEmail).length,
      unread: emails.filter((e) => !e.is_read && e.recipient === myEmail).
      length,
      sent: emails.filter((e) => e.sender === myEmail).length,
      all: emails.length
    };
  }, [emails, myEmail]);
  const openReply = () => {
    if (!selected) return;
    setComposer({
      open: true,
      to: selectedIsSent ? selected.recipient : selected.sender,
      subject: selected.subject.startsWith('Re:') ?
      selected.subject :
      `Re: ${selected.subject}`,
      body: `\n\n──────────\nLe ${fmtFull(selected.timestamp)}, ${selected.sender} a écrit :\n${selected.body.
      split('\n').
      map((l: string) => `> ${l}`).
      join('\n')}`
    });
  };
  const openForward = () => {
    if (!selected) return;
    setComposer({
      open: true,
      subject: selected.subject.startsWith('Tr:') ?
      selected.subject :
      `Tr: ${selected.subject}`,
      body: `\n\n──────────\nMessage transféré\nDe : ${selected.sender}\nLe : ${fmtFull(selected.timestamp)}\nObjet : ${selected.subject}\n\n${selected.body}`
    });
  };
  return (
    <div className="space-y-5">
      <PageHeader
        title="Messagerie"
        subtitle={`${counts.inbox} reçus · ${counts.unread} non lus · ${counts.sent} envoyés`}
        right={
        <div className="flex items-center gap-2">
            <button
            onClick={onRefresh}
            className="btn-outline"
            title="Actualiser">
            
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
            onClick={() => setSecureInboxOpen(true)}
            className="btn-outline relative"
            title="Boîte sécurisée">
            
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">Sécurisée</span>
              {securePending > 0 &&
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                  {securePending}
                </span>
            }
            </button>
            <button
            onClick={() => setSecureComposerOpen(true)}
            className="btn-outline border-ink-900 text-ink-900 hover:bg-ink-900 hover:text-white">
            
              <ShieldCheck className="w-4 h-4" strokeWidth={2.4} /> Chiffré
            </button>
            <button
            onClick={() =>
            setComposer({
              open: true
            })
            }
            className="btn-accent">
            
              <Plus className="w-4 h-4" /> Composer
            </button>
          </div>
        } />
      

      {/* GRID : Sidebar / Liste / Détail */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(280px,380px)_1fr] gap-4">
        {/* SIDEBAR FOLDERS */}
        <aside className="panel p-3 h-fit lg:sticky lg:top-4">
          <div className="space-y-1">
            {FOLDERS.map((f) => {
              const active = folder === f.id;
              const count = counts[f.id];
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setFolder(f.id);
                    setSelectedId(null);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all ${active ? 'bg-accent-50/80 shadow-flat' : 'hover:bg-ink-50'}`}>
                  
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-flat"
                    style={{
                      background: f.gradient
                    }}>
                    
                    <f.Icon className="w-4 h-4" strokeWidth={2.4} />
                  </div>
                  <span
                    className={`text-sm flex-1 truncate ${active ? 'font-bold text-ink-900' : 'font-medium text-ink-700'}`}>
                    
                    {f.label}
                  </span>
                  {count > 0 &&
                  <span
                    className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded ${active ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700'}`}>
                    
                      {count}
                    </span>
                  }
                </button>);

            })}
          </div>

          <div className="my-3 border-t border-ink-150" />

          <button
            onClick={() => setSecureInboxOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all hover:bg-ink-50">
            
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-flat"
              style={{
                background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)'
              }}>
              
              <ShieldCheck className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <span className="text-sm flex-1 truncate font-medium text-ink-700">
              Boîte sécurisée
            </span>
            {securePending > 0 &&
            <span className="text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-danger text-white">
                {securePending}
              </span>
            }
          </button>

          <div className="mt-3 px-3 py-2.5 rounded-xl bg-ink-50/60 border border-ink-150">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
              <Crown className="w-3 h-3 text-accent-600" /> Mon adresse
            </div>
            <p className="text-[11px] font-mono text-ink-700 truncate mt-1">
              {myEmail || '—'}
            </p>
          </div>
        </aside>

        {/* LISTE */}
        <div className="panel overflow-hidden flex flex-col max-h-[78vh]">
          <div className="p-3 border-b border-ink-150 bg-ink-50/30">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher…"
                className="input-base pl-9 h-9 text-sm" />
              
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingProp ?
            <div className="p-3 space-y-2">
                {[0, 1, 2, 3, 4].map((i) =>
              <div
                key={i}
                className="h-16 rounded-md bg-ink-100/70 animate-pulse" />

              )}
              </div> :
            filtered.length === 0 ?
            <div className="py-16 text-center px-4">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <MailOpen className="w-6 h-6 text-ink-400" />
                </div>
                <div className="text-sm font-semibold text-ink-700">
                  Aucun message
                </div>
                <p className="text-xs text-ink-500 mt-1">
                  {search ?
                'Aucun résultat pour cette recherche.' :
                'Cette boîte est vide.'}
                </p>
              </div> :

            filtered.map((e: RhEmail, i: number) => {
              const isSent = e.sender === myEmail;
              const partner = isSent ? e.recipient : e.sender;
              const active = selectedId === e.id;
              const unread = !e.is_read && !isSent;
              return (
                <button
                  key={e.id}
                  onClick={() => setSelectedId(e.id)}
                  className={`group relative w-full text-left px-3 py-3 transition-all border-b border-ink-150 ${active ? 'bg-accent-50/70' : unread ? 'bg-white' : 'bg-paper-plain'} hover:bg-accent-50/50`}>
                  
                    {active &&
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r"
                    style={{
                      background:
                      'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)'
                    }} />

                  }
                    <div className="flex items-start gap-3">
                      <div
                      className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 text-[11px] font-bold shrink-0 shadow-flat border border-ink-200"
                      style={{
                        background:
                        'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
                      }}>
                      
                        {avatarLabel(partner)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {unread &&
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-500 shrink-0" />
                        }
                          <span
                          className={`truncate text-[13px] ${unread ? 'font-bold text-ink-900' : 'font-semibold text-ink-700'}`}>
                          
                            {isSent ? `À ${partner}` : partner}
                          </span>
                          <span className="ml-auto text-[10px] font-mono text-ink-500 tabular-nums shrink-0">
                            {fmtTime(e.timestamp)}
                          </span>
                        </div>
                        <div
                        className={`truncate text-[12.5px] mt-0.5 ${unread ? 'font-semibold text-ink-900' : 'text-ink-700'}`}>
                        
                          {e.subject || '(sans objet)'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {e.has_attachments &&
                        <Paperclip className="w-3 h-3 text-ink-400" />
                        }
                          <span className="truncate text-[11px] text-ink-500 flex-1">
                            {e.body.split('\n')[0]}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>);

            })
            }
          </div>
        </div>

        {/* DÉTAIL */}
        <div className="panel overflow-hidden max-h-[78vh] flex flex-col">
          {!selected ?
          <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div>
                <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Mail className="w-7 h-7 text-ink-400" />
                </div>
                <div className="font-display text-xl text-ink-900">
                  Sélectionnez un message
                </div>
                <p className="text-sm text-ink-500 mt-1">
                  Le contenu apparaîtra ici.
                </p>
              </div>
            </div> :

          <>
              <header className="px-6 pt-5 pb-3 border-b border-ink-150">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h2 className="font-display text-2xl text-ink-900 leading-tight flex-1">
                    {selected.subject || '(sans objet)'}
                  </h2>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                    onClick={openReply}
                    className="btn-ghost h-9 px-3 text-xs"
                    title="Répondre">
                    
                      <Reply className="w-4 h-4" />{' '}
                      <span className="hidden sm:inline">Répondre</span>
                    </button>
                    <button
                    onClick={openForward}
                    className="btn-ghost h-9 px-3 text-xs"
                    title="Transférer">
                    
                      <Forward className="w-4 h-4" />{' '}
                      <span className="hidden sm:inline">Transférer</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-ink-900 shadow-raise shrink-0"
                  style={{
                    background:
                    'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
                  }}>
                  
                    {avatarLabel(selected.sender)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink-900">
                      {selected.sender}
                    </div>
                    <div className="text-[11px] text-ink-500 flex items-center gap-1.5">
                      <span>→ {selected.recipient}</span>
                      <span>·</span>
                      <span className="font-mono">
                        {fmtFull(selected.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              </header>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="prose prose-sm max-w-none text-ink-800 whitespace-pre-wrap break-words leading-relaxed">
                  {autoLinkify(selected.body || '')}
                </div>

                {selected.has_attachments &&
              <div className="mt-7 pt-5 border-t border-ink-150">
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-ink-600 mb-3 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5" />
                      Pièces jointes
                    </div>
                    {attachments === null ?
                <div className="text-sm text-ink-500">Chargement…</div> :
                attachments.length === 0 ?
                <div className="text-sm text-ink-500">Aucune</div> :

                <div className="space-y-2">
                        {attachments.map((att) =>
                  <AttachmentItem key={att.id} att={att} />
                  )}
                      </div>
                }
                  </div>
              }
              </div>
            </>
          }
        </div>
      </div>

      {composer.open &&
      <ComposerModal
        defaultTo={composer.to}
        defaultSubject={composer.subject}
        defaultBody={composer.body}
        myEmail={myEmail}
        onClose={() =>
        setComposer({
          open: false
        })
        }
        onSent={() => {
          setComposer({
            open: false
          });
          onRefresh();
        }} />

      }

      {secureComposerOpen &&
      <SecureComposerModal
        onClose={() => setSecureComposerOpen(false)}
        onSent={() => {
          setSecureComposerOpen(false);
        }} />

      }

      {secureInboxOpen &&
      <SecureInboxModal
        myEmail={myEmail}
        onClose={() => setSecureInboxOpen(false)} />

      }
    </div>);

}
/* ─────────────────────────────────────────────────────────────────
   ATTACHMENT ITEM
   ───────────────────────────────────────────────────────────────── */
function AttachmentItem({ att }: {att: AttachmentMeta;}) {
  const api = useApi();
  const toast = useToast();
  const download = async () => {
    try {
      const res: Response = await api(`/attachments/${att.id}/download`, {
        raw: true
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.filename || 'fichier';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      toast.push(e?.message || 'Erreur de téléchargement', 'error');
    }
  };
  return (
    <button
      onClick={download}
      className="flex items-center gap-3 w-full p-3 rounded-xl border border-ink-150 hover:border-accent-300 hover:bg-accent-50/40 transition-all">
      
      <div className="w-9 h-9 rounded-lg bg-ink-100 text-ink-700 flex items-center justify-center shrink-0">
        <Paperclip className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1 text-left">
        <div className="text-sm font-semibold text-ink-900 truncate">
          {att.filename}
        </div>
        <div className="text-[11px] text-ink-500 font-mono">
          {att.size_human || (
          att.size ? `${(att.size / 1024).toFixed(1)} Ko` : '—')}
        </div>
      </div>
      <Download className="w-4 h-4 text-accent-600 shrink-0" />
    </button>);

}
/* ─────────────────────────────────────────────────────────────────
   COMPOSER STANDARD
   ───────────────────────────────────────────────────────────────── */
function ComposerModal({
  defaultTo,
  defaultSubject,
  defaultBody,
  myEmail,
  onClose,
  onSent







}: {defaultTo?: string;defaultSubject?: string;defaultBody?: string;myEmail: string;onClose: () => void;onSent: () => void;}) {
  const api = useApi();
  const toast = useToast();
  const [to, setTo] = useState(defaultTo ?? '');
  const [subject, setSubject] = useState(defaultSubject ?? '');
  const [body, setBody] = useState(defaultBody ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [rhEmail, setRhEmail] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    api('/rh-email').
    then((r: any) => setRhEmail(r.rh_email || '')).
    catch(() => {});
  }, [api]);
  const submit = async () => {
    if (!to.trim() || !subject.trim() || busy) return;
    setBusy(true);
    try {
      if (files.length > 0) {
        const fd = new FormData();
        fd.append('recipient', to.trim());
        fd.append('subject', subject.trim());
        fd.append('body', body);
        files.forEach((f) => fd.append('files', f));
        await api('/emails/send-with-files', {
          method: 'POST',
          body: fd
        });
      } else {
        await api('/emails/send', {
          method: 'POST',
          body: JSON.stringify({
            recipient: to.trim(),
            subject: subject.trim(),
            body
          })
        });
      }
      toast.push('Message envoyé', 'success');
      onSent();
    } catch {
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{
        background: 'rgba(15,14,10,0.55)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}>
      
      <div
        className="panel w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}>
        
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
            }}>
            
            <Mail className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">Composer un message</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">
              Nouveau message
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="label-base">Destinataire</label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                className="input-base pl-9"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="prenom.nom@interne.rh" />
              
            </div>
            {rhEmail &&
            <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                type="button"
                onClick={() => setTo(rhEmail)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-ink-50 hover:bg-accent-50 border border-ink-200 text-ink-700">
                
                  <Crown className="w-3 h-3 text-accent-600" /> RH ({rhEmail})
                </button>
              </div>
            }
          </div>
          <div>
            <label className="label-base">Sujet</label>
            <input
              className="input-base"
              value={subject}
              onChange={(e) => setSubject(e.target.value)} />
            
          </div>
          <div>
            <label className="label-base">Message</label>
            <textarea
              className="input-base min-h-[180px] py-3 leading-relaxed resize-y"
              value={body}
              onChange={(e) => setBody(e.target.value)} />
            
          </div>
          <div>
            <label className="label-base">Pièces jointes</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {files.map((f, i) =>
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-ink-50 border border-ink-200">
                
                  <span className="truncate max-w-[140px]">{f.name}</span>
                  <span className="text-[10px] text-ink-500">
                    ({(f.size / 1024).toFixed(0)} Ko)
                  </span>
                  <button
                  type="button"
                  onClick={() =>
                  setFiles((prev) => prev.filter((_, idx) => idx !== i))
                  }
                  className="text-ink-400 hover:text-danger">
                  
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border border-dashed border-ink-300 hover:bg-accent-50 text-ink-700">
                
                <Plus className="h-3.5 w-3.5" /> Ajouter
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                onChange={(e) => {
                  if (e.target.files) {
                    setFiles((prev) => [
                    ...prev,
                    ...Array.from(e.target.files!)]
                    );
                    e.target.value = '';
                  }
                }} />
              
            </div>
            <p className="text-[11px] text-ink-500 mt-1.5">
              Max. 50 Mo par fichier. Pièces chiffrées au stockage.
            </p>
          </div>
        </div>

        <footer className="px-6 py-4 border-t border-ink-200 bg-ink-50/40 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">
            Annuler
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy || !to.trim() || !subject.trim()}
            className="btn-accent">
            
            {busy ?
            <Loader2 className="h-4 w-4 animate-spin" /> :

            <Send className="h-4 w-4" />
            }
            Envoyer
          </button>
        </footer>
      </div>
    </div>);

}
/* ─────────────────────────────────────────────────────────────────
   SECURE COMPOSER (E2E)
   ───────────────────────────────────────────────────────────────── */
function SecureComposerModal({
  onClose,
  onSent



}: {onClose: () => void;onSent: () => void;}) {
  const api = useApi();
  const toast = useToast();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [expiresHours, setExpiresHours] = useState(72);
  const [maxDownloads, setMaxDownloads] = useState(3);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const submit = async () => {
    if (!to.trim() || !subject.trim() || busy) return;
    setBusy(true);
    try {
      const r = await api('/secure-send/send', {
        method: 'POST',
        body: JSON.stringify({
          recipient: to.trim(),
          subject: subject.trim(),
          body,
          doc_ids: [],
          expires_hours: expiresHours,
          max_downloads: maxDownloads
        })
      });
      toast.push('Message sécurisé envoyé', 'success');
      setResult(r);
      onSent();
    } catch {
    } finally {
      setBusy(false);
    }
  };
  const copyCode = async () => {
    if (!result?.decrypt_code) return;
    try {
      await navigator.clipboard.writeText(result.decrypt_code);
      toast.push('Code copié', 'success');
    } catch {
      toast.push('Impossible de copier', 'error');
    }
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{
        background: 'rgba(15,14,10,0.55)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}>
      
      <div
        className="panel w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}>
        
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
            style={{
              background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)'
            }}>
            
            <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">Envoi chiffré de bout en bout</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">
              Message sécurisé
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        {result ?
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-xl border border-green-200 bg-green-50/60 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-ink-900">
                    Paquet sécurisé envoyé
                  </p>
                  <p className="text-[12px] text-ink-700 mt-1">
                    {result.warning}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="label-base flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> Code de déchiffrement
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 font-mono text-lg font-bold text-ink-900 tracking-widest bg-ink-50 border border-ink-200 rounded-md px-4 py-3 select-all">
                  {result.decrypt_code}
                </code>
                <button
                onClick={copyCode}
                className="btn-outline h-12 px-3"
                title="Copier">
                
                  <Copy className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[11px] text-ink-500 mt-2 leading-relaxed">
                <AlertTriangle className="inline h-3 w-3 text-amber-600 mr-1" />
                Transmettez ce code <strong>hors-bande</strong> (SMS, téléphone,
                en personne).
                <strong> Jamais</strong> par email. Affiché une seule fois.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">Expire le</div>
                <div className="font-semibold text-ink-900 mt-1">
                  {fmtFull(result.expires_at)}
                </div>
              </div>
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">Ouvertures max</div>
                <div className="font-semibold text-ink-900 mt-1 tabular-nums">
                  {result.max_downloads}
                </div>
              </div>
              <div className="rounded-md border border-ink-200 p-3">
                <div className="label-micro">Package ID</div>
                <div className="font-mono text-[10px] text-ink-700 mt-1 truncate">
                  {result.package_id}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={onClose} className="btn-accent">
                <CheckCircle2 className="h-4 w-4" /> Terminé
              </button>
            </div>
          </div> :

        <>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="rounded-xl border border-ink-300 bg-ink-50/40 p-3 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-ink-700 shrink-0 mt-0.5" />
                <p className="text-[12px] text-ink-700 leading-relaxed">
                  Le message est chiffré AES-256-GCM. Le serveur ne voit jamais
                  le code. Vous le recevrez après envoi — à transmettre{' '}
                  <strong>hors-bande</strong> au destinataire.
                </p>
              </div>

              <div>
                <label className="label-base">Destinataire</label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input
                  className="input-base pl-9"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="prenom.nom@interne.rh" />
                
                </div>
              </div>

              <div>
                <label className="label-base">Sujet</label>
                <input
                className="input-base"
                value={subject}
                onChange={(e) => setSubject(e.target.value)} />
              
                <p className="text-[11px] text-ink-500 mt-1">
                  Le sujet reste partiellement visible côté serveur (hint).
                </p>
              </div>

              <div>
                <label className="label-base">Message (chiffré)</label>
                <textarea
                className="input-base min-h-[160px] py-3 leading-relaxed resize-y"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Contenu confidentiel…" />
              
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-base flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Expiration (heures)
                  </label>
                  <input
                  type="number"
                  min={1}
                  max={720}
                  className="input-base"
                  value={expiresHours}
                  onChange={(e) =>
                  setExpiresHours(
                    Math.max(1, parseInt(e.target.value || '72', 10))
                  )
                  } />
                
                </div>
                <div>
                  <label className="label-base flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" /> Ouvertures max
                  </label>
                  <input
                  type="number"
                  min={1}
                  max={20}
                  className="input-base"
                  value={maxDownloads}
                  onChange={(e) =>
                  setMaxDownloads(
                    Math.max(1, parseInt(e.target.value || '3', 10))
                  )
                  } />
                
                </div>
              </div>
            </div>

            <footer className="px-6 py-4 border-t border-ink-200 bg-ink-50/40 flex justify-end gap-2">
              <button onClick={onClose} className="btn-outline" disabled={busy}>
                Annuler
              </button>
              <button
              onClick={submit}
              disabled={busy || !to.trim() || !subject.trim()}
              className="btn-accent !bg-ink-900 !text-white hover:!bg-ink-800">
              
                {busy ?
              <Loader2 className="h-4 w-4 animate-spin" /> :

              <ShieldCheck className="h-4 w-4" />
              }
                Envoyer chiffré
              </button>
            </footer>
          </>
        }
      </div>
    </div>);

}
/* ─────────────────────────────────────────────────────────────────
   SECURE INBOX (reçus / envoyés)
   ───────────────────────────────────────────────────────────────── */
function SecureInboxModal({
  myEmail,
  onClose



}: {myEmail: string;onClose: () => void;}) {
  const api = useApi();
  const toast = useToast();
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
      api('/secure-send/received').catch(() => []),
      api('/secure-send/sent').catch(() => [])]
      );
      setReceived(Array.isArray(r) ? r : []);
      setSent(Array.isArray(s) ? s : []);
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const handleOpen = async () => {
    if (!selected) return;
    if (!validateDecryptCode(code)) {
      toast.push('Format de code invalide (XXXX-XXXX-XXXX-XXXX)', 'error');
      return;
    }
    setOpening(true);
    try {
      const r: OpenedPackage = await api(
        `/secure-send/received/${selected.id}/open`,
        {
          method: 'POST',
          body: JSON.stringify({
            decrypt_code: code.trim()
          })
        }
      );
      toast.push('Paquet ouvert', 'success');
      setOpened(r);
      refresh();
    } catch {
    } finally {
      setOpening(false);
    }
  };
  const handleRevoke = async (pkgId: string) => {
    if (
    !confirm("Révoquer ce paquet ? Le destinataire ne pourra plus l'ouvrir."))

    return;
    try {
      await api(`/secure-send/sent/${pkgId}/revoke`, {
        method: 'DELETE'
      });
      toast.push('Paquet révoqué', 'success');
      refresh();
      if (selected?.id === pkgId) setSelected(null);
    } catch {}
  };
  const downloadAttachment = async (att: SecureAttachment) => {
    if (!selected) return;
    try {
      if (att.content_b64) {
        const bytes = Uint8Array.from(atob(att.content_b64), (c) =>
        c.charCodeAt(0)
        );
        const blob = new Blob([bytes], {
          type: att.mime_type
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = att.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else if (att.download_required) {
        const res: Response = await api(
          `/secure-send/received/${selected.id}/attachment?filename=${encodeURIComponent(att.filename)}&decrypt_code=${encodeURIComponent(code)}`,
          {
            raw: true
          }
        );
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = att.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (e: any) {
      toast.push(e?.message || 'Erreur de téléchargement', 'error');
    }
  };
  const statusTone = (s: SecurePackageMeta['status']) => {
    switch (s) {
      case 'ouvert':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'révoqué':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'expiré':
        return 'bg-ink-100 text-ink-600 border-ink-200';
      case 'verrouillé':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'épuisé':
        return 'bg-ink-100 text-ink-600 border-ink-200';
      default:
        return 'bg-accent-50 text-ink-900 border-accent-200';
    }
  };
  const list = tab === 'received' ? received : sent;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{
        background: 'rgba(15,14,10,0.55)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}>
      
      <div
        className="panel w-full max-w-5xl h-[85vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}>
        
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
            style={{
              background: 'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)'
            }}>
            
            <Lock className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">Messagerie chiffrée E2E</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">
              Boîte sécurisée
            </h2>
          </div>
          <button
            onClick={refresh}
            className="btn-ghost h-9 w-9 p-0"
            title="Actualiser">
            
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="px-6 pt-3 border-b border-ink-200 flex gap-1">
          {(['received', 'sent'] as const).map((k) =>
          <button
            key={k}
            onClick={() => {
              setTab(k);
              setSelected(null);
              setOpened(null);
              setCode('');
            }}
            className={`px-4 py-2 text-[12.5px] font-semibold rounded-t-md transition-colors ${tab === k ? 'bg-white text-ink-900 border border-ink-200 border-b-white -mb-px' : 'text-ink-500 hover:text-ink-900'}`}>
            
              {k === 'received' ?
            `Reçus (${received.length})` :
            `Envoyés (${sent.length})`}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(280px,360px)_1fr]">
          {/* Liste */}
          <div className="border-r border-ink-200 overflow-y-auto">
            {loading ?
            <div className="p-3 space-y-2">
                {[0, 1, 2].map((i) =>
              <div
                key={i}
                className="h-16 rounded-md bg-ink-100/70 animate-pulse" />

              )}
              </div> :
            list.length === 0 ?
            <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Lock className="h-6 w-6 text-ink-400" />
                </div>
                <div className="text-sm text-ink-600 font-medium">
                  Aucun paquet
                </div>
              </div> :

            list.map((p) => {
              const active = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelected(p);
                    setOpened(null);
                    setCode('');
                  }}
                  className={`w-full text-left px-3 py-3 border-b border-ink-150 transition-colors ${active ? 'bg-accent-50/70' : 'hover:bg-accent-50/40'}`}>
                  
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-ink-700 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-ink-900">
                            {tab === 'received' ? p.sender : `À ${p.recipient}`}
                          </span>
                          <span className="ml-auto text-[10px] font-mono text-ink-500 tabular-nums shrink-0">
                            {fmtTime(p.sent_at)}
                          </span>
                        </div>
                        <div className="truncate text-[12px] text-ink-700 mt-0.5">
                          {p.subject_hint || '(sans objet)'}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusTone(p.status)}`}>
                          
                            {p.status}
                          </span>
                          <span className="text-[10px] text-ink-500">
                            {p.downloads_remaining}/{p.max_downloads} ouv.
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>);

            })
            }
          </div>

          {/* Détail */}
          <div className="overflow-y-auto">
            {!selected ?
            <div className="h-full flex items-center justify-center p-8 text-center">
                <div>
                  <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                    <Lock className="h-7 w-7 text-ink-400" />
                  </div>
                  <div className="font-display text-xl text-ink-900">
                    Sélectionnez un paquet
                  </div>
                </div>
              </div> :
            opened ?
            <div className="p-6 space-y-4">
                <div>
                  <h3 className="font-display text-2xl text-ink-900 leading-tight">
                    {opened.subject}
                  </h3>
                  <div className="mt-1 text-[12px] text-ink-600 flex flex-wrap gap-x-3">
                    <span className="inline-flex items-center gap-1">
                      <User2 className="h-3 w-3" /> {opened.sender}
                    </span>
                    <span className="text-ink-400">·</span>
                    <span className="font-mono">{fmtFull(opened.sent_at)}</span>
                  </div>
                </div>
                <div className="rounded-md border border-ink-200 bg-paper p-4">
                  <div className="prose prose-sm max-w-none text-ink-800 whitespace-pre-wrap break-words leading-relaxed">
                    {autoLinkify(opened.body || '(message vide)')}
                  </div>
                </div>
                {opened.attachments.length > 0 &&
              <div>
                    <div className="label-base flex items-center gap-1.5">
                      <Paperclip className="h-3.5 w-3.5" /> Pièces jointes (
                      {opened.attachments.length})
                    </div>
                    <div className="space-y-2 mt-1">
                      {opened.attachments.map((att, i) =>
                  <button
                    key={i}
                    onClick={() => downloadAttachment(att)}
                    className="flex items-center gap-2 w-full text-left p-2 rounded-md hover:bg-white border border-ink-200 hover:border-accent-300 transition-colors">
                    
                          <Paperclip className="h-4 w-4 text-ink-400 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-ink-900 truncate font-medium">
                              {att.filename}
                            </p>
                            <p className="text-[11px] text-ink-500">
                              {(att.size_bytes / 1024).toFixed(0)} Ko ·{' '}
                              {att.mime_type}
                            </p>
                          </div>
                          <Download className="h-4 w-4 text-accent-600 shrink-0" />
                        </button>
                  )}
                    </div>
                  </div>
              }
                {opened.warning &&
              <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-ink-800">{opened.warning}</p>
                  </div>
              }
                <div className="text-[11px] text-ink-500">
                  Ouvertures restantes :{' '}
                  <span className="font-bold tabular-nums">
                    {opened.downloads_remaining}
                  </span>
                </div>
              </div> :

            <div className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div
                  className="h-12 w-12 rounded-md flex items-center justify-center text-white shrink-0 shadow-flat"
                  style={{
                    background:
                    'linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)'
                  }}>
                  
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl text-ink-900 leading-tight truncate">
                      {selected.subject_hint || '(sans objet)'}
                    </h3>
                    <div className="mt-1 text-[12px] text-ink-600">
                      <div className="flex items-center gap-1.5">
                        <User2 className="h-3 w-3" /> De :{' '}
                        <span className="font-semibold">{selected.sender}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <AtSign className="h-3 w-3" /> À :{' '}
                        <span className="font-mono">{selected.recipient}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-ink-500">
                        Envoyé le {fmtFull(selected.sent_at)}
                        {selected.expires_at &&
                      <> · Expire le {fmtFull(selected.expires_at)}</>
                      }
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">Ouvertures</div>
                    <div className="font-bold text-ink-900 tabular-nums">
                      {selected.downloads_remaining}/{selected.max_downloads}
                    </div>
                  </div>
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">Statut</div>
                    <div
                    className={`inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusTone(selected.status)}`}>
                    
                      {selected.status}
                    </div>
                  </div>
                  <div className="rounded-md border border-ink-200 p-2">
                    <div className="label-micro">Tentatives</div>
                    <div className="font-bold text-ink-900 tabular-nums">
                      {selected.failed_attempts}
                    </div>
                  </div>
                </div>

                {tab === 'received' &&
              !selected.is_revoked &&
              !selected.is_expired &&
              selected.downloads_remaining > 0 ?
              <div className="rounded-xl border border-ink-300 bg-ink-50/40 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-ink-700" />
                      <span className="text-sm font-semibold text-ink-900">
                        Code de déchiffrement requis
                      </span>
                    </div>
                    <input
                  className="input-base font-mono uppercase tracking-widest text-center text-base"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  maxLength={19} />
                
                    <p className="text-[11px] text-ink-500">
                      <AlertTriangle className="inline h-3 w-3 text-amber-600 mr-1" />
                      5 tentatives maximum avant verrouillage automatique.
                    </p>
                    <button
                  onClick={handleOpen}
                  disabled={opening || !validateDecryptCode(code)}
                  className="btn-accent w-full !bg-ink-900 !text-white hover:!bg-ink-800">
                  
                      {opening ?
                  <Loader2 className="h-4 w-4 animate-spin" /> :

                  <Unlock className="h-4 w-4" />
                  }
                      Déchiffrer et ouvrir
                    </button>
                  </div> :
              tab === 'sent' &&
              !selected.is_revoked &&
              !selected.is_expired ?
              <button
                onClick={() => handleRevoke(selected.id)}
                className="btn-outline w-full text-danger border-red-200 hover:bg-red-50">
                
                    <Ban className="h-4 w-4" /> Révoquer ce paquet
                  </button> :

              <div className="rounded-md border border-ink-200 bg-ink-50/40 p-3 text-[12px] text-ink-600 text-center">
                    Ce paquet n'est plus accessible.
                  </div>
              }
              </div>
            }
          </div>
        </div>
      </div>
    </div>);

}