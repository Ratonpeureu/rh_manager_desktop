import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Send,
  Loader2,
  Check,
  Paperclip,
  Search,
  UserCheck,
  Users } from
'lucide-react';
import { Document } from '@/tools_rh/lib/store';
import { Button } from '@/tools_rh/components/ui/custom-button';
import {
  Input,
  Field,
  Textarea,
  Label } from
'@/tools_rh/components/ui/form-elements';
import {
  rhEmailsContacts,
  RhContact,
  rhEmailsSendWithFiles,
} from
'@/lib/api_routes/email_api';
import {
  downloadDocument 

} from '@/lib/manage_docs'
import { TYPE_META, formatSize } from './constants';
import { cn } from '@/tools_rh/lib/utils';
interface SendDocumentModalProps {
  doc: Document;
  onClose: () => void;
}
interface SendResultItem {
  email: string;
  ok: boolean;
  message?: string;
}
export function SendDocumentModal({ doc, onClose }: SendDocumentModalProps) {
  const meta = TYPE_META[doc.type] || TYPE_META.document;
  const [contacts, setContacts] = useState<RhContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [subject, setSubject] = useState(`${meta.label} : ${doc.name}`);
  const [body, setBody] = useState(
    `Bonjour,\n\nVeuillez trouver ci-joint le document « ${doc.name} ».\n\nCordialement,\nL'équipe RH`
  );
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [results, setResults] = useState<SendResultItem[] | null>(null);
  useEffect(() => {
    let cancel = false;
    setLoadingContacts(true);
    rhEmailsContacts('').
    then((list) => {
      if (!cancel) setContacts(Array.isArray(list) ? list : []);
    }).
    catch(() => {
      if (!cancel) setContacts([]);
    }).
    finally(() => {
      if (!cancel) setLoadingContacts(false);
    });
    return () => {
      cancel = true;
    };
  }, []);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) =>
    (
    c.prenom +
    ' ' +
    c.nom +
    ' ' +
    c.email_interne +
    ' ' + (
    c.poste || '') +
    ' ' + (
    c.departement || '')).

    toLowerCase().
    includes(q)
    );
  }, [contacts, search]);
  const allFilteredSelected =
  filtered.length > 0 && filtered.every((c) => selected.has(c.email_interne));
  const toggleOne = (email: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);else
      next.add(email);
      return next;
    });
  };
  const toggleAllFiltered = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected)
      filtered.forEach((c) => next.delete(c.email_interne));else
      filtered.forEach((c) => next.add(c.email_interne));
      return next;
    });
  };
  const selectAllContacts = () =>
  setSelected(new Set(contacts.map((c) => c.email_interne)));
  const clearSelection = () => setSelected(new Set());
  const handleSend = async () => {
    if (selected.size === 0 || !subject.trim()) return;
    setSending(true);
    setResults(null);
    let file: File;
    try {
      const { blob, filename } = await downloadDocument(doc.id);
      file = new File([blob], filename || doc.name, {
        type: blob.type || 'application/octet-stream'
      });
    } catch (e: any) {
      setResults([
      {
        email: '—',
        ok: false,
        message: e?.message || 'Impossible de récupérer le fichier'
      }]
      );
      setSending(false);
      return;
    }
    const emails = Array.from(selected);
    setProgress({
      done: 0,
      total: emails.length
    });
    const out: SendResultItem[] = [];
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];
      try {
        await rhEmailsSendWithFiles(email, subject.trim(), body, [file]);
        out.push({
          email,
          ok: true
        });
      } catch (err: any) {
        out.push({
          email,
          ok: false,
          message: err?.message || 'Erreur'
        });
      }
      setProgress({
        done: i + 1,
        total: emails.length
      });
    }
    setResults(out);
    setSending(false);
  };
  const okCount = results?.filter((r) => r.ok).length ?? 0;
  const koCount = results?.filter((r) => !r.ok).length ?? 0;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose} />
      
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="border-b border-ink-200 px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-flat shrink-0"
              style={{
                background: meta.gradient
              }}>
              
              <meta.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl text-ink-900 leading-tight">
                Envoyer par email
              </h2>
              <p className="text-xs text-ink-500 truncate font-mono">
                {doc.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 shrink-0">
            
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center gap-2 p-3 bg-ink-50 border border-ink-200 rounded-md">
            <Paperclip className="h-4 w-4 text-ink-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink-900 truncate">
                {doc.name}
              </p>
              <p className="text-[11px] text-ink-500">
                {meta.label} · {formatSize(doc.size)} — joint automatiquement
              </p>
            </div>
          </div>
          {results ?
          <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="tag-success">
                  <Check className="h-3 w-3 inline" /> {okCount} envoyé(s)
                </span>
                {koCount > 0 &&
              <span className="px-2 py-0.5 text-[10px] font-medium bg-red-100 text-red-700 rounded">
                    {koCount} échec(s)
                  </span>
              }
              </div>
              <div className="border border-ink-200 rounded-lg divide-y divide-ink-100 max-h-[300px] overflow-y-auto">
                {results.map((r, i) =>
              <div
                key={i}
                className="px-3 py-2 flex items-center gap-2 text-sm">
                
                    {r.ok ?
                <Check className="h-4 w-4 text-success shrink-0" /> :

                <X className="h-4 w-4 text-danger shrink-0" />
                }
                    <span className="font-mono text-xs text-ink-700 truncate flex-1">
                      {r.email}
                    </span>
                    {!r.ok && r.message &&
                <span className="text-[11px] text-danger truncate max-w-[180px]">
                        {r.message}
                      </span>
                }
                  </div>
              )}
              </div>
            </div> :

          <>
              <Field label="Sujet" required>
                <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required />
              
              </Field>
              <Field label="Message">
                <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="min-h-[120px]" />
              
              </Field>
              <div className="space-y-2">
                <Label>Destinataires</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
                  <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un employé (nom, email, poste…)"
                  className="pl-9" />
                
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                  type="button"
                  onClick={toggleAllFiltered}
                  className="tag hover:bg-ink-50">
                  
                    <UserCheck className="h-3 w-3" />
                    {allFilteredSelected ?
                  'Tout désélectionner' :
                  'Tout sélectionner'}
                    {search && filtered.length !== contacts.length &&
                  <span className="text-ink-500 ml-1">
                        ({filtered.length})
                      </span>
                  }
                  </button>
                  {contacts.length > 0 && selected.size < contacts.length &&
                <button
                  type="button"
                  onClick={selectAllContacts}
                  className="tag hover:bg-ink-50">
                  
                      <Users className="h-3 w-3" />
                      Tous les employés ({contacts.length})
                    </button>
                }
                  {selected.size > 0 &&
                <>
                      <span className="tag-accent">
                        {selected.size} sélectionné
                        {selected.size > 1 ? 's' : ''}
                      </span>
                      <button
                    type="button"
                    onClick={clearSelection}
                    className="text-xs text-ink-500 hover:text-ink-900 underline">
                    
                        Effacer
                      </button>
                    </>
                }
                </div>
              </div>
              <div className="border border-ink-200 rounded-lg max-h-[280px] overflow-y-auto">
                {loadingContacts ?
              <div className="flex items-center justify-center py-10 text-ink-500">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Chargement des employés…
                  </div> :
              filtered.length === 0 ?
              <div className="py-10 text-center text-sm text-ink-500">
                    Aucun employé{' '}
                    {search ? 'pour cette recherche' : 'disponible'}.
                  </div> :

              <div className="divide-y divide-ink-100">
                    {filtered.map((c) => {
                  const checked = selected.has(c.email_interne);
                  return (
                    <label
                      key={c.id}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors',
                        checked ? 'bg-accent-50/60' : 'hover:bg-ink-50'
                      )}>
                      
                          <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(c.email_interne)}
                        className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400" />
                      
                          <div
                        className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                        style={{
                          background:
                          'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
                        }}>
                        
                            {(c.prenom?.[0] || '') + (c.nom?.[0] || '')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-ink-900 truncate">
                              {c.prenom} {c.nom}
                            </div>
                            <div className="text-[11px] text-ink-500 truncate font-mono">
                              {c.email_interne}
                            </div>
                          </div>
                          {c.poste &&
                      <span className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold shrink-0">
                              {c.poste}
                            </span>
                      }
                        </label>);

                })}
                  </div>
              }
              </div>
              {sending && progress &&
            <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-600">
                    <span>Envoi en cours…</span>
                    <span className="tabular-nums">
                      {progress.done} / {progress.total}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-ink-100 rounded-full overflow-hidden">
                    <div
                  className="h-full bg-accent-500 transition-all"
                  style={{
                    width: `${progress.done / progress.total * 100}%`
                  }} />
                
                  </div>
                </div>
            }
            </>
          }
        </div>
        <div className="border-t border-ink-200 px-6 py-4 flex justify-end gap-3">
          {results ?
          <Button type="button" variant="accent" onClick={onClose}>
              <Check className="h-4 w-4" /> Terminé
            </Button> :

          <>
              <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={sending}>
              
                Fermer
              </Button>
              <Button
              type="button"
              variant="accent"
              onClick={handleSend}
              disabled={sending || selected.size === 0 || !subject.trim()}>
              
                {sending ?
              <Loader2 className="h-4 w-4 animate-spin" /> :

              <Send className="h-4 w-4" />
              }
                Envoyer{selected.size > 0 ? ` (${selected.size})` : ''}
              </Button>
            </>
          }
        </div>
      </div>
    </div>,
    document.body
  );
}