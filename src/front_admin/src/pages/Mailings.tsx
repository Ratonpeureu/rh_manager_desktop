import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, apiFetchForm } from '../lib/api';
import {
  Loader2, Mail, Send, CalendarClock, Ban, RefreshCw, Plus, X,
  Paperclip, Search, CheckCircle2, AlertCircle, FileText, Users, Eye, RotateCcw,
} from 'lucide-react';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* ═══════════════════════════════════════════════════════════════════
   Types (alignés sur _dump() backend)
═══════════════════════════════════════════════════════════════════ */
type CampaignStatus =
  | 'draft' | 'scheduled' | 'sending' | 'sent' | 'partial' | 'failed' | 'cancelled';

interface Campaign {
  id: string;
  subject: string;
  target_mode: 'all' | 'selected';
  target_entreprise_ids: string[] | null;
  status: CampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  total: number;
  sent_count: number;
  failed_count: number;
  created_at: string | null;
}

interface Recipient {
  entreprise_id: string;
  email: string | null;
  status: string;
  error: string | null;
  sent_at: string | null;
}

interface Attachment {
  id: string;
  filename: string;
  size_bytes: number;
  mime_type: string;
}

interface CampaignDetail extends Campaign {
  body: string;
  attachments: Attachment[];
  recipients: Recipient[];
}

interface EntrepriseOption {
  id: string;
  nom: string;
  slug: string;
  rh_email: string;
  has_rh_email: boolean;
}

/* ═══════════════════════════════════════════════════════════════════
   Page principale
═══════════════════════════════════════════════════════════════════ */
export function Mailings() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/admin/campaigns?limit=100');
      setCampaigns(Array.isArray(data) ? data : []);
      setError('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const act = async (
    id: string,
    action: 'send-now' | 'cancel' | 'retry-failed',
  ) => {
    setBusy(id + ':' + action);
    try {
      await apiFetch(`/admin/campaigns/${id}/${action}`, { method: 'POST' });
      await load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  const schedule = async (id: string) => {
    const value = window.prompt("Nouvelle date (AAAA-MM-JJTHH:MM) :");
    if (!value) return;
    setBusy(id + ':schedule');
    try {
      const fd = new FormData();
      fd.append('scheduled_at', value);
      await apiFetchForm(`/admin/campaigns/${id}/schedule`, fd, 'PATCH');
      await load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{tt("Campagnes mailing")}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{tt("Emails internes aux entreprises clientes — envoi immédiat, planifié ou brouillon.")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-md border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw size={14} />{" "}{tt("Rafraîchir")}</button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          >
            {showForm ? <X size={14} /> : <Plus size={14} />}
            {showForm ? tt("Fermer") : tt("Nouvelle campagne")}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-md">
          {error}
        </div>
      )}

      {/* Formulaire de création */}
      {showForm && (
        <CreateCampaignForm
          onCreated={() => { setShowForm(false); load(); }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Liste */}
      {campaigns.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center text-gray-500">{tt("Aucune campagne. Créez-en une nouvelle.")}</div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Sujet', 'Cible', 'Statut', 'Planifiée', 'Envois', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 max-w-[260px]">
                      <button
                        onClick={() => setDetailId(c.id)}
                        className="inline-flex items-center gap-1.5 hover:text-blue-700 truncate"
                        title={tt("Voir le détail")}
                      >
                        <Eye size={14} className="shrink-0 text-gray-400" />
                        <span className="truncate">{c.subject}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                      {c.target_mode === 'all'
                        ? <span className="inline-flex items-center gap-1"><Users size={13}/>{" "}{tt("Toutes")}</span>
                        : <span>{(c.target_entreprise_ids || []).length}{" "}{tt("entreprise(s)")}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge s={c.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                      {c.scheduled_at ? new Date(c.scheduled_at).toLocaleString(appLocale()) : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap tabular-nums">
                      {c.sent_count}/{c.total} envoyés
                      {c.failed_count > 0 && (
                        <span className="text-red-600 ms-1">{tt("({{failed_count}} échec)", { failed_count: c.failed_count })}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        {(c.status === 'draft' || c.status === 'scheduled') && (
                          <>
                            <ActionBtn
                              title={tt("Envoyer maintenant")}
                              onClick={() => act(c.id, 'send-now')}
                              busy={busy === c.id + ':send-now'}
                              icon={Send}
                              tone="blue"
                            />
                            <ActionBtn
                              title={tt("Replanifier")}
                              onClick={() => schedule(c.id)}
                              busy={busy === c.id + ':schedule'}
                              icon={CalendarClock}
                              tone="gray"
                            />
                            <ActionBtn
                              title={tt("Annuler")}
                              onClick={() => act(c.id, 'cancel')}
                              busy={busy === c.id + ':cancel'}
                              icon={Ban}
                              tone="red"
                            />
                          </>
                        )}
                        {(c.status === 'failed' || c.status === 'partial') && (
                          <ActionBtn
                            title={tt("Relancer les échecs")}
                            onClick={() => act(c.id, 'retry-failed')}
                            busy={busy === c.id + ':retry-failed'}
                            icon={RotateCcw}
                            tone="amber"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal détail */}
      {detailId && (
        <CampaignDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Formulaire de création
═══════════════════════════════════════════════════════════════════ */
function CreateCampaignForm({
  onCreated, onCancel,
}: { onCreated: () => void; onCancel: () => void }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [targetMode, setTargetMode] = useState<'all' | 'selected'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [scheduledAt, setScheduledAt] = useState('');
  const [sendNow, setSendNow] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [entreprises, setEntreprises] = useState<EntrepriseOption[]>([]);
  const [search, setSearch] = useState('');
  const [loadingEnts, setLoadingEnts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Charge la liste des entreprises
  useEffect(() => {
    let alive = true;
    setLoadingEnts(true);
    apiFetch('/admin/entreprises')
      .then((rows) => { if (alive) setEntreprises(Array.isArray(rows) ? rows : []); })
      .catch((e) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoadingEnts(false); });
    return () => { alive = false; };
  }, []);

  const filteredEnts = useMemo(() => {
    const s = search.toLowerCase().trim();
    if (!s) return entreprises;
    return entreprises.filter((e) =>
      e.nom.toLowerCase().includes(s) || e.slug.toLowerCase().includes(s),
    );
  }, [entreprises, search]);

  const toggleEnt = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!subject.trim() || !body.trim()) {
      setError(tt("Sujet et message obligatoires."));
      return;
    }
    if (targetMode === 'selected' && selected.size === 0) {
      setError(tt("Sélectionnez au moins une entreprise."));
      return;
    }
    if (!sendNow && !scheduledAt) {
      setError(tt("Choisissez une date d'envoi ou cochez « envoyer maintenant »."));
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('subject', subject.trim());
      fd.append('body', body);
      fd.append('target_mode', targetMode);
      fd.append('entreprise_ids', JSON.stringify(Array.from(selected)));
      if (scheduledAt && !sendNow) {
        // datetime-local "2025-01-15T14:30" → envoi tel quel (backend accepte ISO 8601 sans tz)
        fd.append('scheduled_at', scheduledAt);
      }
      fd.append('send_now', sendNow ? 'true' : 'false');
      files.forEach((f) => fd.append('files', f));

      await apiFetchForm('/admin/campaigns', fd, 'POST');
      onCreated();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white border border-gray-200 rounded-lg shadow-sm p-5 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <Mail size={16} className="text-blue-600" />{tt("Nouvelle campagne mailing")}</div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded">
          {error}
        </div>
      )}

      {/* Sujet */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tt("Sujet *")}</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          placeholder={tt("Ex : Nouveautés RH Manager — janvier 2025")}
          className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-[11px] text-gray-500 mt-1">{tt("Variables supportées :")}{" "}<code>{'{{entreprise_nom}}'}</code>, <code>{'{{entreprise_slug}}'}</code>
        </p>
      </div>

      {/* Corps */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tt("Message *")}</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={6}
          placeholder={tt("Bonjour {{entreprise_nom}}, ...")}
          className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Cible */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tt("Destinataires")}</label>
        <div className="inline-flex rounded-md border border-gray-200 bg-gray-50 p-0.5">
          {(['all', 'selected'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTargetMode(m)}
              className={
                'px-3 py-1.5 text-xs font-semibold rounded transition-colors ' +
                (targetMode === m
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900')
              }
            >
              {m === 'all' ? tt("Toutes les entreprises") : tt("Sélection")}
            </button>
          ))}
        </div>
      </div>

      {targetMode === 'selected' && (
        <div className="border border-gray-200 rounded-md overflow-hidden">
          <div className="p-2 border-b border-gray-200 bg-gray-50">
            <div className="relative">
              <Search size={14} className="absolute start-2 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tt("Rechercher une entreprise…")}
                className="w-full ps-7 pe-3 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto">
            {loadingEnts ? (
              <div className="p-4 text-center text-sm text-gray-500">
                <Loader2 className="animate-spin h-4 w-4 inline me-2" />{tt("Chargement…")}</div>
            ) : filteredEnts.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">{tt("Aucune entreprise")}</div>
            ) : (
              filteredEnts.map((ent) => (
                <label
                  key={ent.id}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(ent.id)}
                    onChange={() => toggleEnt(ent.id)}
                    className="rounded border-gray-300"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-gray-900 truncate">{ent.nom}</div>
                    <div className="text-[11px] text-gray-500 truncate">
                      {ent.rh_email || <span className="text-amber-600">{tt("⚠ Aucun email RH configuré")}</span>}
                    </div>
                  </div>
                </label>
              ))
            )}
          </div>
          {selected.size > 0 && (
            <div className="px-3 py-2 text-xs text-gray-600 bg-gray-50 border-t border-gray-200">{tt("{{size}} entreprise(s) sélectionnée(s)", { size: selected.size })}</div>
          )}
        </div>
      )}

      {/* Envoi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tt("Envoi programmé")}</label>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            disabled={sendNow}
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
          />
        </div>
        <div className="flex items-end">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={sendNow}
              onChange={(e) => setSendNow(e.target.checked)}
              className="rounded border-gray-300"
            />{tt("Envoyer immédiatement")}</label>
        </div>
      </div>

      {/* Pièces jointes — SNAPSHOT AVANT RESET (fix) */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">{tt("Pièces jointes")}</label>
        <input
          type="file"
          multiple
          onChange={(e) => {
            // 1. Snapshot IMMÉDIAT — avant tout reset
            const picked = e.target.files;
            const arr: File[] = picked ? Array.from(picked) : [];

            // 2. Reset l'input pour permettre la re-sélection du même fichier
            e.target.value = '';

            // 3. Push en state une fois le tableau figé
            if (arr.length > 0) {
              setFiles((prev) => [...prev, ...arr]);
            }
          }}
          className="block w-full text-sm text-gray-600 file:me-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
        {files.length > 0 && (
          <ul className="mt-2 space-y-1">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}-${f.size}`}
                className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded px-2 py-1"
              >
                <Paperclip size={12} className="text-gray-400 shrink-0" />
                <span className="truncate flex-1">{f.name}</span>
                <span className="text-gray-400 tabular-nums shrink-0">{tt("{{toFixed}} Ko", { toFixed: (f.size / 1024).toFixed(0) })}</span>
                <button
                  type="button"
                  onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  className="text-gray-400 hover:text-red-600 shrink-0"
                  aria-label={tt("Retirer {{name}}", { name: f.name })}
                >
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-gray-500 mt-1">
          {files.length > 0
            ? tt("{{length}} fichier(s) · 50 Mo / fichier · 100 Mo total", { length: files.length })
            : tt("50 Mo / fichier · 100 Mo total")}
        </p>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-semibold rounded-md text-gray-600 hover:bg-gray-100"
        >{tt("Annuler")}</button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
        >
          {saving ? <Loader2 className="animate-spin h-4 w-4" /> : <Send size={14} />}
          {sendNow ? tt("Envoyer maintenant") : scheduledAt ? tt("Planifier") : tt("Créer le brouillon")}
        </button>
      </div>
    </form>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Modal détail d'une campagne
═══════════════════════════════════════════════════════════════════ */
function CampaignDetailModal({
  id, onClose, onChanged,
}: { id: string; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const d = await apiFetch(`/admin/campaigns/${id}`);
      setDetail(d);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [id]);

  const act = async (action: string) => {
    setBusy(action);
    try {
      await apiFetch(`/admin/campaigns/${id}/${action}`, { method: 'POST' });
      await load();
      onChanged();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{tt("Détail de la campagne")}</div>
            <div className="text-lg font-bold text-gray-900 truncate">
              {detail?.subject ?? '…'}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading || !detail ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin h-6 w-6 text-blue-600" />
            </div>
          ) : (
            <>
              {/* Meta */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetaTile label={tt("Statut")} value={<StatusBadge s={detail.status} />} />
                <MetaTile label={tt("Cible")} value={detail.target_mode === 'all' ? 'Toutes' : `${(detail.target_entreprise_ids || []).length} sel.`} />
                <MetaTile label={tt("Envoyés")} value={`${detail.sent_count}/${detail.total}`} />
                <MetaTile label={tt("Échecs")} value={String(detail.failed_count)} />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {(detail.status === 'draft' || detail.status === 'scheduled') && (
                  <>
                    <button
                      onClick={() => act('send-now')}
                      disabled={!!busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                    >
                      {busy === 'send-now' ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <Send size={13} />}{tt("Envoyer maintenant")}</button>
                    <button
                      onClick={() => act('cancel')}
                      disabled={!!busy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Ban size={13} />{" "}{tt("Annuler")}</button>
                  </>
                )}
                {(detail.status === 'failed' || detail.status === 'partial') && (
                  <button
                    onClick={() => act('retry-failed')}
                    disabled={!!busy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border border-amber-200 text-amber-700 hover:bg-amber-50 disabled:opacity-60"
                  >
                    {busy === 'retry-failed' ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <RotateCcw size={13} />}{tt("Relancer les échecs")}</button>
                )}
              </div>

              {/* Corps */}
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{tt("Message")}</div>
                <pre className="bg-gray-50 border border-gray-200 rounded p-3 text-xs whitespace-pre-wrap font-mono text-gray-800">
                  {detail.body}
                </pre>
              </div>

              {/* Pièces jointes */}
              {detail.attachments.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{tt("Pièces jointes ({{length}})", { length: detail.attachments.length })}</div>
                  <ul className="space-y-1">
                    {detail.attachments.map((a) => (
                      <li key={a.id} className="flex items-center gap-2 text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded px-2.5 py-1.5">
                        <FileText size={12} className="text-gray-400" />
                        <span className="flex-1 truncate">{a.filename}</span>
                        <span className="text-gray-400 tabular-nums">{tt("{{toFixed}} Ko", { toFixed: (a.size_bytes / 1024).toFixed(0) })}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Destinataires */}
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{tt("Destinataires ({{length}})", { length: detail.recipients.length })}</div>
                {detail.recipients.length === 0 ? (
                  <div className="text-sm text-gray-500 italic">{tt("En attente — la liste est matérialisée au moment de l'envoi.")}</div>
                ) : (
                  <div className="border border-gray-200 rounded overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-100 text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-start font-semibold text-gray-600">{tt("Email")}</th>
                          <th className="px-3 py-2 text-start font-semibold text-gray-600">{tt("Statut")}</th>
                          <th className="px-3 py-2 text-start font-semibold text-gray-600">{tt("Détail")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {detail.recipients.map((r, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-mono text-gray-800">
                              {r.email || <span className="text-gray-400 italic">{tt("(aucun email)")}</span>}
                            </td>
                            <td className="px-3 py-2">
                              <RecipientStatus s={r.status} />
                            </td>
                            <td className="px-3 py-2 text-gray-500 truncate max-w-[280px]">
                              {r.error || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Petits composants UI
═══════════════════════════════════════════════════════════════════ */
function StatusBadge({ s }: { s: CampaignStatus }) {
  const map: Record<CampaignStatus, string> = {
    draft: 'bg-gray-100 text-gray-700 border-gray-200',
    scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    sending: 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse',
    sent: 'bg-green-50 text-green-700 border-green-200',
    partial: 'bg-orange-50 text-orange-700 border-orange-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
  };
  const label: Record<CampaignStatus, string> = {
    draft: 'Brouillon',
    scheduled: 'Planifiée',
    sending: 'Envoi…',
    sent: 'Envoyée',
    partial: 'Partielle',
    failed: 'Échec',
    cancelled: 'Annulée',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${map[s]}`}>
      {label[s]}
    </span>
  );
}

function RecipientStatus({ s }: { s: string }) {
  if (s === 'sent') return <span className="inline-flex items-center gap-1 text-green-700 text-[11px] font-semibold"><CheckCircle2 size={11}/>{" "}{tt("Envoyé")}</span>;
  if (s === 'failed') return <span className="inline-flex items-center gap-1 text-red-700 text-[11px] font-semibold"><AlertCircle size={11}/>{" "}{tt("Échec")}</span>;
  return <span className="text-gray-500 text-[11px]">{tt("En attente")}</span>;
}

function ActionBtn({
  title, onClick, busy, icon: Icon, tone,
}: {
  title: string; onClick: () => void; busy: boolean;
  icon: any; tone: 'blue' | 'gray' | 'red' | 'amber';
}) {
  const tones = {
    blue: 'text-blue-600 hover:bg-blue-50 border-blue-200',
    gray: 'text-gray-600 hover:bg-gray-100 border-gray-200',
    red: 'text-red-600 hover:bg-red-50 border-red-200',
    amber: 'text-amber-600 hover:bg-amber-50 border-amber-200',
  }[tone];
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={busy}
      className={`h-7 w-7 inline-flex items-center justify-center rounded-md border ${tones} disabled:opacity-50`}
    >
      {busy ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <Icon size={13} />}
    </button>
  );
}

function MetaTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border border-gray-200 rounded-md p-3">
      <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{label}</div>
      <div className="text-sm font-semibold text-gray-900 mt-0.5">{value}</div>
    </div>
  );
}