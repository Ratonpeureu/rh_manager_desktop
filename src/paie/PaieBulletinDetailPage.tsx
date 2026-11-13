import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, XCircle, Banknote, FileCheck2,
  Receipt, Calendar, User, X, MessageSquare, Sparkles, Download, Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom';
import {
  getBulletin,
  validerRhBulletin,
  rejeterBulletin,
  validerComptaBulletin,
  marquerBulletinPaye,
  downloadBulletinExcel,
  envoyerBulletins,
  downloadBulletinPdf,
} from '@/lib/api_routes/pai_api';
import {
  triggerBlobDownload,
} from '@/lib/api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F';
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */
export default function PaieBulletinDetailPage({ id: idProp }: { id?: string } = {}) {
  const params = useParams();
  const id = idProp ?? params.id;
  const navigate = useNavigate();

  const [loading, setLoading]   = useState(true);
  const [b, setB]               = useState<any>(null);
  const [busy, setBusy]         = useState<string | null>(null);

  const [showReject, setShowReject] = useState(false);
  const [showPay, setShowPay]       = useState(false);
  const [showSend, setShowSend]     = useState(false);

  const refresh = useCallback(async () => {
    try {
      const bull = await getBulletin(id);
      setB(bull);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Bulletin introuvable"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleValiderRh = async () => {
    setBusy('valide-rh');
    try { await validerRhBulletin(id); toast.success(tt("Validé RH")); await refresh(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setBusy(null); }
  };

  const handleValiderCompta = async () => {
    setBusy('valide-compta');
    try { await validerComptaBulletin(id); toast.success(tt("Validé comptabilité")); await refresh(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setBusy(null); }
  };

  const handleDownloadExcel = async () => {
    setBusy('download-excel');
    try {
      const { blob, filename } = await downloadBulletinExcel(id);
      triggerBlobDownload(blob, filename);
    } catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setBusy(null); }
  };
  const handleDownloadPdf = async () => {
    setBusy('download-pdf');
    try {
      const { blob, filename } = await downloadBulletinPdf(id);
      triggerBlobDownload(blob, filename);
    } catch (e: any) { toast.error(e?.message ?? tt("Erreur PDF")); }
    finally { setBusy(null); }
  };

  if (loading) return <LoadingBlock label={tt("Chargement du bulletin…")} />;

  if (!b) return (
    <div className="space-y-6 pb-16 animate-fade-in">
      <div className="panel py-20 text-center">
        <div className="text-sm text-ink-600">{tt("Bulletin introuvable")}</div>
      </div>
    </div>
  );

  const statutLow = (b.statut || '').toLowerCase();
  const isBrouillon = statutLow === 'brouillon' || statutLow.includes('attente_rh');
  const isValideRh  = statutLow.includes('valide_rh') && !statutLow.includes('compta');
  const isValideCompta = statutLow.includes('valide_compta') || statutLow.includes('attente_paiement');
  const isPaye      = statutLow.includes('paye') || statutLow.includes('payé');
  const isRejete    = statutLow.includes('rejet');

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.45) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Receipt className="h-3 w-3 text-accent-600" />{tt("Bulletin · {{periode}}", { periode: b.periode })}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              {b.employe_nom ?? tt("Employé {{substring}}", { substring: b.employe_id.substring(0, 8) })}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatutTag statut={b.statut} />
              {b.valide_par_rh && (<span className="tag"><CheckCircle2 className="h-3 w-3" />{tt("RH validé")}</span>)}
              {b.valide_par_compta && (<span className="tag"><CheckCircle2 className="h-3 w-3" />{tt("Compta validée")}</span>)}
              {b.date_paiement && (<span className="tag-success"><Banknote className="h-3 w-3" />{tt("Payé le {{date_paiement}}", { date_paiement: b.date_paiement })}</span>)}
            </div>
          </div>

          <div className="flex flex-col items-end gap-3">
            <div className="flex items-center gap-2">
              <Button onClick={() => setShowSend(true)} className="btn-outline">
                <Mail className="h-4 w-4" strokeWidth={2.6} />{tt("Envoyer à l'employé")}</Button>
              <Button onClick={handleDownloadPdf} disabled={busy === 'download-pdf'} className="btn-accent">
                {busy === 'download-pdf' ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" strokeWidth={2.6} />}{tt("Télécharger (PDF)")}</Button>
              <Button onClick={handleDownloadExcel} disabled={busy === 'download-excel'} className="btn-outline">
                {busy === 'download-excel' ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" strokeWidth={2.6} />}{tt("Excel")}</Button>
            </div>
            <div className="flex flex-col items-end gap-1 rounded-md border border-ink-200 bg-white px-5 py-3 shadow-raise">
              <div className="label-micro">{tt("Net à payer")}</div>
              <div className="kpi-value-accent text-[40px]">{formatFcfa(b.net_a_payer)}</div>
            </div>
          </div>
        </div>
      </header>

      {/* ═══════ COMMENTAIRE DE REJET (si rejeté) ═══════ */}
      {isRejete && (
        <section
          className="relative panel overflow-hidden animate-slide-up"
          style={{ background: 'linear-gradient(135deg, #FEF2F2 0%, #FFFFFF 100%)', borderColor: '#FECACA' }}
        >
          <div className="absolute inset-y-0 start-0 w-1 bg-gradient-to-b from-red-400 to-red-600" />
          <div className="relative flex items-start gap-3 p-5 ps-6">
            <XCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="label-micro mb-1" style={{ color: '#991B1B' }}>{tt("Bulletin rejeté")}</div>
              <p className="text-sm text-ink-800">{b.commentaire_rejet || '—'}</p>
            </div>
          </div>
        </section>
      )}

      {/* ═══════ WORKFLOW ACTIONS ═══════ */}
      <section className="panel p-5 animate-slide-up">
        <div className="label-micro mb-3">{tt("Workflow de validation")}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <WorkflowStep n="1" label={tt("Validation RH")}
            done={!!b.valide_par_rh} current={isBrouillon}
            onAction={isBrouillon ? handleValiderRh : undefined}
            actionLabel="Valider RH" actionBusy={busy === 'valide-rh'}
            gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)" />
          <WorkflowStep n="2" label={tt("Validation Compta")}
            done={!!b.valide_par_compta} current={isValideRh}
            onAction={isValideRh ? handleValiderCompta : undefined}
            actionLabel="Valider Compta" actionBusy={busy === 'valide-compta'}
            gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)" />
          <WorkflowStep n="3" label={tt("Paiement effectif")}
            done={!!b.date_paiement} current={isValideCompta && !isPaye}
            onAction={isValideCompta && !isPaye ? () => setShowPay(true) : undefined}
            actionLabel="Marquer payé" actionBusy={busy === 'marquer-paye'}
            gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)" />
          <WorkflowStep n="✕" label={tt("Rejet possible")}
            done={isRejete} current={!isPaye && !isRejete}
            onAction={!isPaye && !isRejete ? () => setShowReject(true) : undefined}
            actionLabel="Rejeter" actionBusy={busy === 'rejeter'}
            gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)" isDanger />
        </div>
      </section>

      {/* ═══════ DÉTAIL DU BULLETIN ═══════ */}
      <Section number="A" title={tt("Temps de travail")} tone="ink">
        <div className="panel p-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KV label={tt("Jours ouvrés théoriques")} value={b.jours_ouvres_theoriques} />
          <KV label={tt("Jours travaillés")} value={b.jours_travailles} />
          <KV label={tt("Jours d'absence")} value={b.jours_absence} />
          <KV label={tt("Jours de congé")} value={b.jours_conge_pris} />
          <KV label={tt("Taux de présence")} value={b.taux_presence_pct != null ? `${b.taux_presence_pct} %` : '—'} />
          <KV label={tt("Heures normales")} value={b.heures_normales} />
          <KV label={tt("Heures sup. 25%")} value={b.heures_sup_25} />
          <KV label={tt("Heures sup. 50%")} value={b.heures_sup_50} />
          <KV label={tt("Total retards (min)")} value={b.total_retards_min} />
          <KV label={tt("Retenue retards")} value={formatFcfa(b.retenue_retards)} />
          <KV label={tt("Prix de l'heure")} value={formatFcfa(b.prix_heure)} />
        </div>
      </Section>

      <Section number="B" title={tt("Composantes du brut")} tone="emerald">
        <div className="panel p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <KV label={tt("Salaire de base")}          value={formatFcfa(b.salaire_base)}            big />
          <KV label={tt("Prime HS 25%")}             value={formatFcfa(b.prime_hs_25)} />
          <KV label={tt("Prime HS 50%")}             value={formatFcfa(b.prime_hs_50)} />
          <KV label={tt("Total primes imposables")}  value={formatFcfa(b.total_primes_imposables)} />
          <KV label={tt("Indemnités exonérées")}     value={formatFcfa(b.total_indemnites_exo)} />
          <KV label={tt("Salaire BRUT")}             value={formatFcfa(b.salaire_brut)}            big highlight />
        </div>

        {Array.isArray(b.regles_appliquees) && b.regles_appliquees.length > 0 && (
          <div className="panel mt-3 overflow-hidden">
            <div className="px-4 py-3 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
              <span className="label-micro">{tt("Règles appliquées ({{length}})", { length: b.regles_appliquees.length })}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>{tt("Code")}</th><th>{tt("Libellé")}</th><th>{tt("Montant")}</th><th>{tt("Nature")}</th></tr></thead>
                <tbody>
                  {b.regles_appliquees.map((r: any, i: number) => (
                    <tr key={i}>
                      <td className="font-mono text-[11px] font-bold text-ink-500">{r.code || '—'}</td>
                      <td className="font-medium">{r.libelle || '—'}</td>
                      <td className="num font-mono font-semibold">{formatFcfa(r.montant)}</td>
                      <td>
                        {r.est_deduction
                          ? <span className="tag-danger">{tt("Retenue")}</span>
                          : r.imposable
                            ? <span className="tag-accent">{tt("Imposable")}</span>
                            : <span className="tag-success">{tt("Exonérée")}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {Array.isArray(b.regles_rejetees) && b.regles_rejetees.length > 0 && (
          <div className="panel mt-3 overflow-hidden" style={{ borderColor: '#FECACA' }}>
            <div className="px-4 py-3 border-b-2 border-red-200 bg-gradient-to-b from-red-50/40 to-transparent">
              <span className="label-micro" style={{ color: '#991B1B' }}>{tt("Règles rejetées ({{length}})", { length: b.regles_rejetees.length })}</span>
            </div>
            <ul className="divide-y divide-ink-200">
              {b.regles_rejetees.map((r: any, i: number) => (
                <li key={i} className="px-4 py-3 flex items-center gap-3">
                  <span className="font-mono text-[11px] font-bold text-ink-500">{r.code || '—'}</span>
                  <span className="text-sm text-ink-800">{r.libelle}</span>
                  {r.raison && <span className="ms-auto text-[12px] text-danger italic">{r.raison}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section number="C" title={tt("Cotisations")} tone="amber">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="panel p-5">
            <div className="label-micro mb-3">{tt("Salariales")}</div>
            <div className="space-y-2">
              <KVRow label={tt("IPRES A")} value={formatFcfa(b.cotis_ipres_a_sal)} />
              <KVRow label={tt("IPRES B")} value={formatFcfa(b.cotis_ipres_b_sal)} />
              <KVRow label={tt("CSS")}     value={formatFcfa(b.cotis_css_sal)} />
              <KVRow label={tt("TRIMF")}   value={formatFcfa(b.trimf)} />
              <KVRow label={tt("IR")}      value={formatFcfa(b.ir)} />
              <div className="rule-y my-2" />
              <KVRow label={tt("Total salarial")} value={formatFcfa(b.total_cotis_sal)} bold />
            </div>
          </div>
          <div className="panel p-5">
            <div className="label-micro mb-3">{tt("Patronales")}</div>
            <div className="space-y-2">
              <KVRow label={tt("IPRES A")}     value={formatFcfa(b.cotis_ipres_a_pat)} />
              <KVRow label={tt("IPRES B")}     value={formatFcfa(b.cotis_ipres_b_pat)} />
              <KVRow label={tt("CSS maladie")} value={formatFcfa(b.cotis_css_pat)} />
              <KVRow label={tt("CSS AT/PF")}   value={formatFcfa(b.cotis_css_at_pat)} />
              <div className="rule-y my-2" />
              <KVRow label={tt("Total patronal")} value={formatFcfa(b.total_cotis_pat)} bold />
            </div>
          </div>
        </div>
      </Section>

      {((b.elements_manuels_detail && b.elements_manuels_detail.length) || b.avances_deduites || b.autres_retenues) && (
        <Section number="D" title={tt("Éléments manuels")} tone="rose">
          <div className="panel p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <KV label={tt("Avances déduites")} value={formatFcfa(b.avances_deduites)} />
              <KV label={tt("Autres retenues")}  value={formatFcfa(b.autres_retenues)} />
            </div>
            {Array.isArray(b.elements_manuels_detail) && b.elements_manuels_detail.length > 0 && (
              <div className="overflow-x-auto rounded-md border border-ink-200">
                <table className="table-base">
                  <thead><tr><th>{tt("Type")}</th><th>{tt("Libellé")}</th><th>{tt("Montant")}</th></tr></thead>
                  <tbody>
                    {b.elements_manuels_detail.map((el: any, i: number) => (
                      <tr key={i}>
                        <td><span className="tag">{el.type_element}</span></td>
                        <td>{el.libelle}</td>
                        <td className="num font-mono font-semibold">{formatFcfa(el.montant)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Section>
      )}

      <Section number="E" title={tt("Net à payer")} tone="indigo">
        <div className="panel overflow-hidden" style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)', borderColor: '#F5C518' }}>
          <div className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="label-micro mb-1">{tt("Salaire imposable")}</div>
              <div className="font-display text-2xl font-bold text-ink-700">{formatFcfa(b.salaire_imposable)}</div>
            </div>
            <Sparkles className="h-8 w-8 text-accent-500 hidden sm:block" />
            <div className="text-end">
              <div className="label-micro mb-1">{tt("Net à payer")}</div>
              <div className="kpi-value-accent text-[52px]">{formatFcfa(b.net_a_payer)}</div>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════ MODAL REJET ═══════ */}
      {showReject && (
        <RejectModal
          onClose={() => setShowReject(false)}
          onConfirm={async (commentaire) => {
            setBusy('rejeter');
            try { await rejeterBulletin(id, commentaire); setShowReject(false); await refresh(); }
            catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
            finally { setBusy(null); }
          }}
        />
      )}

      {/* ═══════ MODAL PAIEMENT ═══════ */}
      {showPay && (
        <PayModal
          onClose={() => setShowPay(false)}
          onConfirm={async (date) => {
            setBusy('marquer-paye');
            try { await marquerBulletinPaye(id, date); toast.success(tt("Marqué comme payé")); setShowPay(false); await refresh(); }
            catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
            finally { setBusy(null); }
          }}
        />
      )}

      {/* ═══════ MODAL ENVOI À L'EMPLOYÉ ═══════ */}
      {showSend && (
        <SendOneModal
          employeNom={b.employe_nom}
          onClose={() => setShowSend(false)}
          onConfirm={async (messageRh) => {
            setBusy('envoyer');
            try {
              const res = await envoyerBulletins({ bulletin_ids: [id], message_rh: messageRh || undefined });
              toast.success(`Bulletin envoyé · ${res?.envoyes ?? 0}/${res?.total ?? 0}`);
              setShowSend(false);
              await refresh();
            } catch (e: any) { toast.error(e?.message ?? tt("Erreur envoi")); }
            finally { setBusy(null); }
          }}
        />
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   WORKFLOW STEP
   ════════════════════════════════════════════════════════════════════════ */
function WorkflowStep({
  n, label, done, current, onAction, actionLabel, actionBusy, gradient, isDanger = false,
}: {
  n: string; label: string; done: boolean; current?: boolean;
  onAction?: () => void; actionLabel: string; actionBusy?: boolean; gradient: string; isDanger?: boolean;
}) {
  return (
    <div className="relative rounded-lg border-2 p-4 transition-all"
      style={{
        borderColor: done ? '#059669' : current ? '#F5C518' : '#D9D6C6',
        background: done ? 'linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 100%)' : current ? 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 100%)' : '#FFFFFF',
      }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 rounded-md flex items-center justify-center text-white font-bold font-display text-sm shadow-raise" style={{ background: gradient }}>
          {n}
        </div>
        <div className="label-micro">{label}</div>
        {done && <CheckCircle2 className="h-4 w-4 text-emerald-600 ms-auto" strokeWidth={2.4} />}
      </div>
      {onAction ? (
        <Button onClick={onAction} disabled={actionBusy} className={isDanger ? 'btn-danger w-full' : 'btn-primary w-full'}>
          {actionBusy ? <Spinner className="h-4 w-4" /> : null}
          {actionLabel}
        </Button>
      ) : (
        <div className="text-[11px] text-ink-500 italic">{done ? tt("Terminé") : tt("En attente")}</div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   REJET MODAL
   ════════════════════════════════════════════════════════════════════════ */
function RejectModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (commentaire: string) => Promise<void> | void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md panel overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-ink-200 flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)' }}>
            <XCircle className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <div className="label-micro">{tt("Rejet")}</div>
            <div className="font-display text-xl text-ink-900">{tt("Rejeter ce bulletin")}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <label className="label-base">{tt("Motif du rejet *")}</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} className="input-base min-h-[110px] py-2" placeholder={tt("Explique brièvement la raison du rejet…")} />
        </div>
        <div className="px-5 py-4 border-t border-ink-200 flex justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={async () => {
            if (!text.trim()) { toast.error(tt("Motif obligatoire")); return; }
            setBusy(true);
            try { await onConfirm(text.trim()); } finally { setBusy(false); }
          }} disabled={busy} className="btn-danger">
            {busy ? <Spinner className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" strokeWidth={2.6} />}{tt("Confirmer le rejet")}</Button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAY MODAL
   ════════════════════════════════════════════════════════════════════════ */
function PayModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (date: string) => Promise<void> | void }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md panel overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-ink-200 flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise" style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
            <Banknote className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <div className="label-micro">{tt("Paiement")}</div>
            <div className="font-display text-xl text-ink-900">{tt("Marquer comme payé")}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <label className="label-base">{tt("Date de paiement *")}</label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="px-5 py-4 border-t border-ink-200 flex justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={async () => {
            if (!date) { toast.error(tt("Date obligatoire")); return; }
            setBusy(true);
            try { await onConfirm(date); } finally { setBusy(false); }
          }} disabled={busy} className="btn-accent">
            {busy ? <Spinner className="h-4 w-4" /> : <FileCheck2 className="h-4 w-4" strokeWidth={2.6} />}{tt("Confirmer")}</Button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ENVOI À L'EMPLOYÉ (envoyerBulletins — bulletin unique)
   ════════════════════════════════════════════════════════════════════════ */
function SendOneModal({ employeNom, onClose, onConfirm }: { employeNom?: string; onClose: () => void; onConfirm: (messageRh: string) => Promise<void> | void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md panel overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-ink-200 flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)' }}>
            <Mail className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <div className="label-micro">{tt("Envoi du bulletin")}</div>
            <div className="font-display text-xl text-ink-900">{tt("Envoyer à")}{" "}{employeNom || tt("l'employé")}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <label className="label-base">{tt("Message RH (optionnel)")}</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} className="input-base min-h-[100px] py-2" placeholder={tt("Note jointe à l'envoi du bulletin…")} />
          <p className="text-[11px] text-ink-500">{tt("Le bulletin est envoyé par messagerie interne à l'employé concerné.")}</p>
        </div>
        <div className="px-5 py-4 border-t border-ink-200 flex justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={async () => { setBusy(true); try { await onConfirm(text.trim()); } finally { setBusy(false); } }} disabled={busy} className="btn-primary">
            {busy ? <Spinner className="h-4 w-4" /> : <Mail className="h-4 w-4" strokeWidth={2.6} />}{tt("Envoyer")}</Button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PRIMITIVES — sections / KV
   ════════════════════════════════════════════════════════════════════════ */
function Section({
  number, title, tone, children,
}: { number: string; title: string; tone: 'ink' | 'emerald' | 'amber' | 'rose' | 'indigo'; children: React.ReactNode }) {
  const grad = {
    ink:     'linear-gradient(135deg, #494638 0%, #2F2D24 100%)',
    emerald: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    amber:   'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    rose:    'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    indigo:  'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
  }[tone];
  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise" style={{ background: grad }}>
          {number}
        </div>
        <div>
          <div className="label-micro">{tt("Bloc {{number}}", { number })}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function KV({ label, value, big = false, highlight = false }: { label: string; value: any; big?: boolean; highlight?: boolean }) {
  return (
    <div className={highlight ? 'p-3 rounded-md bg-accent-50 border border-accent-300' : ''}>
      <div className="label-micro">{label}</div>
      <div className={`font-mono tabular-nums ${big ? 'text-2xl font-bold' : 'text-base font-semibold'} ${highlight ? 'text-accent-700' : 'text-ink-900'}`}>
        {value === null || value === undefined || value === '' ? '—' : value}
      </div>
    </div>
  );
}

function KVRow({ label, value, bold = false }: { label: string; value: any; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${bold ? 'font-bold text-ink-900' : 'text-ink-600'}`}>{label}</span>
      <span className={`font-mono tabular-nums ${bold ? 'text-base font-bold text-ink-900' : 'text-sm font-semibold text-ink-800'}`}>{value}</span>
    </div>
  );
}

function StatutTag({ statut }: { statut: string }) {
  const lower = (statut || '').toLowerCase();
  let cls = 'tag';
  if (lower.includes('paye') || lower.includes('payé') || lower.includes('valide_compta')) cls = 'tag-success';
  else if (lower.includes('rejet') || lower.includes('annul')) cls = 'tag-danger';
  else if (lower.includes('valide') || lower.includes('attente')) cls = 'tag-accent';
  return <span className={cls}>{statut || '—'}</span>;
}

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 group">
      <span className="h-8 w-8 rounded-md bg-white border border-ink-200 shadow-flat flex items-center justify-center transition-all group-hover:border-ink-300 group-hover:-translate-x-0.5">
        <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
      </span>
      {label}
    </Link>
  );
}