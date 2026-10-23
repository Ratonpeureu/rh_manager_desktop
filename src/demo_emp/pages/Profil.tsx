import React, { useEffect, useMemo, useState } from 'react';
import {
  Key,
  Loader2,
  Lock,
  User,
  Briefcase,
  Phone,
  Wallet,
  FileText,
  Clock,
  TrendingUp,
  Calendar,
  CreditCard,
  Smartphone,
  Building2,
  BadgeCheck,
  Mail,
  MapPin,
  ChevronRight,
  Receipt } from
'lucide-react';
import {
  useApi,
  currentPeriode,
  fmtFcfa,
  type MoyenPaiement,
  type RegimePaie,
  type SuiviTemps,
  type BulletinResume } from
'../lib/api';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { Skeleton } from '../components/Skeleton';
import { Badge } from '../components/Badge';
export function Profil() {
  const api = useApi();
  const toast = useToast();
  const [profil, setProfil] = useState<any | null>(null);
  const [moyen, setMoyen] = useState<MoyenPaiement | null>(null);
  const [regime, setRegime] = useState<RegimePaie | null>(null);
  const [suivi, setSuivi] = useState<SuiviTemps | null>(null);
  const [bulletins, setBulletins] = useState<BulletinResume[] | null>(null);
  const [changing, setChanging] = useState(false);
  const periode = currentPeriode();
  useEffect(() => {
    api('/profil').
    then(setProfil).
    catch(() => setProfil(null));
    api('/moyen-paiement').
    then(setMoyen).
    catch(() => setMoyen(null));
    api('/regime-paie').
    then(setRegime).
    catch(() => setRegime(null));
    api(`/suivi-temps?periode=${periode}`).
    then(setSuivi).
    catch(() => setSuivi(null));
    api('/bulletins').
    then((b) => setBulletins(Array.isArray(b) ? b : [])).
    catch(() => setBulletins([]));
  }, [api, periode]);
  if (!profil) {
    return (
      <div>
        <PageHeader title="Profil" />
        <div className="space-y-4">
          <Skeleton height="h-32" />
          <Skeleton height="h-48" />
        </div>
      </div>);

  }
  const initiales = `${(profil.prenom?.[0] || '').toUpperCase()}${(profil.nom?.[0] || '').toUpperCase()}`;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Profil"
        subtitle="Vos informations et accès rapides à la paie" />
      

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-raise animate-fade-in">
        <div
          className="pointer-events-none absolute -top-24 -right-16 w-[360px] h-[360px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, rgba(245,197,24,0.45) 0%, transparent 60%)'
          }} />
        
        <div className="pointer-events-none absolute inset-0 bg-dotted opacity-30" />
        <div className="relative p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
          {profil.photo_b64 ?
          <img
            src={`data:image/jpeg;base64,${profil.photo_b64}`}
            alt={`${profil.prenom} ${profil.nom}`}
            className="w-24 h-24 rounded-2xl object-cover shadow-raise border-2 border-white shrink-0" /> :


          <div
            className="w-24 h-24 rounded-2xl flex items-center justify-center text-ink-900 text-3xl font-black shadow-raise border-2 border-white shrink-0"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
            }}>
            
              {initiales}
            </div>
          }

          <div className="flex-1 min-w-0">
            <h1 className="font-display text-3xl text-ink-900 leading-tight">
              {profil.prenom} {profil.nom}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="text-sm font-semibold text-ink-700">
                {profil.poste || '—'}
              </span>
              {profil.departement &&
              <>
                  <span className="text-ink-300">·</span>
                  <span className="text-sm text-ink-600">
                    {profil.departement}
                  </span>
                </>
              }
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <Badge label={profil.type_contrat || 'CDI'} tone="accent" />
              {profil.date_embauche &&
              <span className="text-[11px] text-ink-500 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Depuis {profil.date_embauche}
                </span>
              }
              <span className="text-[11px] text-ink-500 font-mono">
                Mat.{' '}
                <span className="font-bold text-ink-700">
                  {profil.id.slice(0, 8).toUpperCase()}
                </span>
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0">
            {profil.email_interne &&
            <a
              href={`mailto:${profil.email_interne}`}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-ink-50 hover:bg-ink-100 text-ink-700 text-xs font-mono transition border border-ink-200">
              
                <Mail className="w-3.5 h-3.5" /> {profil.email_interne}
              </a>
            }
            {profil.telephone &&
            <a
              href={`tel:${profil.telephone}`}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-ink-50 hover:bg-ink-100 text-ink-700 text-xs font-mono transition border border-ink-200">
              
                <Phone className="w-3.5 h-3.5" /> {profil.telephone}
              </a>
            }
          </div>
        </div>
      </div>

      {/* ── CARTES PAIE ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SuiviTempsCard
          suivi={suivi}
          loading={suivi === null}
          periode={periode} />
        
        <RegimeCard regime={regime} loading={regime === null} />
        <MoyenPaiementCard moyen={moyen} loading={moyen === null} />
      </div>

      {/* ── 2 COLONNES : Identité/Contrat + Bulletins/Sécurité ───── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <Section title="Identité" icon={<User className="w-4 h-4" />}>
            <Row label="Email interne" value={profil.email_interne} mono />
            <Row label="Email personnel" value={profil.email} mono />
            <Row label="Téléphone" value={profil.telephone} mono />
            <Row label="Adresse" value={profil.adresse} />
            <Row label="Date de naissance" value={profil.date_naissance} />
            <Row label="Lieu de naissance" value={profil.lieu_naissance} />
            <Row label="Nationalité" value={profil.nationalite} />
          </Section>

          <Section
            title="Contact d'urgence"
            icon={<Phone className="w-4 h-4" />}>
            
            <Row label="Nom" value={profil.contact_urgence_nom} />
            <Row label="Téléphone" value={profil.contact_urgence_tel} mono />
            <Row label="Lien" value={profil.contact_urgence_lien} />
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Contrat" icon={<Briefcase className="w-4 h-4" />}>
            <Row label="Date d'embauche" value={profil.date_embauche} />
            <Row label="Type de contrat" value={profil.type_contrat} />
            <Row label="Horaire" value={profil.horaire} />
            <Row label="Jours off" value={profil.jours_off} />
            <Row label="Droit congé" value={profil.droit_conge} />
            <Row
              label="Arrivée prévue"
              value={profil.heure_arrivee_prevue}
              mono />
            
            <Row label="Pause prévue" value={profil.heure_pause_prevue} mono />
            <Row
              label="Durée pause"
              value={
              profil.duree_pause_min ? `${profil.duree_pause_min} min` : null
              } />
            
            <Row label="Départ prévu" value={profil.heure_depart_prevue} mono />
          </Section>

          <BulletinsList bulletins={bulletins} />

          <Section title="Sécurité" icon={<Lock className="w-4 h-4" />}>
            {changing ?
            <ChangePasswordForm
              onCancel={() => setChanging(false)}
              onSuccess={() => {
                toast.push('Mot de passe modifié', 'success');
                setChanging(false);
              }} /> :


            <button onClick={() => setChanging(true)} className="btn-outline">
                <Key className="w-4 h-4" /> Changer le mot de passe
              </button>
            }
          </Section>
        </div>
      </div>
    </div>);

}
/* ─── Carte Suivi temps ────────────────────────────────────────────── */
function SuiviTempsCard({
  suivi,
  loading,
  periode




}: {suivi: SuiviTemps | null;loading: boolean;periode: string;}) {
  if (loading) return <Skeleton height="h-44" />;
  const t = suivi?.total_heures_travaillees ?? 0;
  const hs = suivi?.total_heures_sup ?? 0;
  const jt = suivi?.jours_travailles ?? 0;
  const ja = suivi?.jours_absence ?? 0;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 shadow-raise">
      <div
        className="absolute left-0 right-0 bottom-0 h-1"
        style={{
          background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)'
        }} />
      
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            Suivi du mois
          </p>
          <p className="text-xs text-ink-400 mt-0.5 font-mono">{periode}</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)'
          }}>
          
          <TrendingUp className="w-5 h-5" strokeWidth={2.4} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <div className="rounded-lg bg-ink-50/60 border border-ink-150 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
            Travaillées
          </div>
          <div className="text-xl font-black tabular-nums text-ink-900">
            {t.toFixed(1)}
            <span className="text-sm text-ink-500 font-bold">h</span>
          </div>
        </div>
        <div className="rounded-lg bg-purple-50/60 border border-purple-200 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-purple-700 font-semibold">
            Heures sup
          </div>
          <div className="text-xl font-black tabular-nums text-purple-900">
            {hs.toFixed(1)}
            <span className="text-sm text-purple-500 font-bold">h</span>
          </div>
        </div>
        <div className="rounded-lg bg-ink-50/60 border border-ink-150 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
            Jours présents
          </div>
          <div className="text-xl font-black tabular-nums text-ink-900">
            {jt}
          </div>
        </div>
        <div className="rounded-lg bg-ink-50/60 border border-ink-150 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
            Absences
          </div>
          <div className="text-xl font-black tabular-nums text-ink-900">
            {ja}
          </div>
        </div>
      </div>
    </div>);

}
/* ─── Carte Régime de paie ─────────────────────────────────────────── */
function RegimeCard({
  regime,
  loading



}: {regime: RegimePaie | null;loading: boolean;}) {
  if (loading) return <Skeleton height="h-44" />;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 shadow-raise">
      <div
        className="absolute left-0 right-0 bottom-0 h-1"
        style={{
          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
        }} />
      
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            Régime de paie
          </p>
          <p className="text-xs text-ink-400 mt-0.5">Actif</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-ink-900 shadow-raise"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
          }}>
          
          <Receipt className="w-5 h-5" strokeWidth={2.4} />
        </div>
      </div>

      {!regime?.regime_id ?
      <div className="rounded-lg bg-ink-50/60 border border-ink-150 p-3 text-sm text-ink-500">
          Aucun régime configuré
        </div> :

      <div className="space-y-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
              Libellé
            </div>
            <div className="text-sm font-bold text-ink-900">
              {regime.libelle || '—'}
            </div>
            {regime.code &&
          <div className="text-[11px] text-ink-500 font-mono mt-0.5">
                {regime.code}
              </div>
          }
          </div>
          {regime.date_debut &&
        <div className="text-[11px] text-ink-500">
              Depuis le{' '}
              <span className="font-mono font-semibold text-ink-700">
                {regime.date_debut}
              </span>
              {regime.date_fin &&
          <>
                  {' '}
                  · Jusqu'au{' '}
                  <span className="font-mono font-semibold text-ink-700">
                    {regime.date_fin}
                  </span>
                </>
          }
            </div>
        }
        </div>
      }
    </div>);

}
/* ─── Carte Moyen de paiement ──────────────────────────────────────── */
function MoyenPaiementCard({
  moyen,
  loading



}: {moyen: MoyenPaiement | null;loading: boolean;}) {
  if (loading) return <Skeleton height="h-44" />;
  const modeMeta = useMemo(() => {
    switch (moyen?.mode_principal) {
      case 'virement_bancaire':
        return {
          label: 'Virement bancaire',
          Icon: Building2,
          gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)'
        };
      case 'mobile_money':
        return {
          label: 'Mobile Money',
          Icon: Smartphone,
          gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
        };
      case 'especes':
        return {
          label: 'Espèces',
          Icon: Wallet,
          gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)'
        };
      case 'cheque':
        return {
          label: 'Chèque',
          Icon: FileText,
          gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)'
        };
      default:
        return {
          label: 'Non configuré',
          Icon: CreditCard,
          gradient: 'linear-gradient(135deg, #E5E7EB 0%, #9CA3AF 100%)'
        };
    }
  }, [moyen?.mode_principal]);
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 shadow-raise">
      <div
        className="absolute left-0 right-0 bottom-0 h-1"
        style={{
          background: modeMeta.gradient
        }} />
      
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            Moyen de paiement
          </p>
          <p className="text-xs text-ink-400 mt-0.5">{modeMeta.label}</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: modeMeta.gradient
          }}>
          
          <modeMeta.Icon className="w-5 h-5" strokeWidth={2.4} />
        </div>
      </div>

      {!moyen?.mode_principal ?
      <div className="rounded-lg bg-ink-50/60 border border-ink-150 p-3 text-sm text-ink-500">
          Aucun moyen de paiement configuré. Contactez le service RH.
        </div> :

      <div className="space-y-2">
          {moyen.mode_principal === 'virement_bancaire' &&
        <>
              <Row label="Banque" value={moyen.banque_nom} />
              <Row label="N° compte" value={moyen.numero_compte} mono />
            </>
        }
          {moyen.mode_principal === 'mobile_money' &&
        <>
              <Row label="Opérateur" value={moyen.operateur_mobile} />
              <Row label="Numéro" value={moyen.numero_mobile_money} mono />
            </>
        }
          <div className="flex items-center gap-1.5 mt-2">
            {moyen.valide ?
          <>
                <BadgeCheck className="w-3.5 h-3.5 text-success" />
                <span className="text-[11px] font-semibold text-success">
                  Validé par les RH
                </span>
              </> :

          <span className="text-[11px] font-semibold text-warn">
                En attente de validation
              </span>
          }
          </div>
        </div>
      }
    </div>);

}
/* ─── Liste des bulletins ──────────────────────────────────────────── */
function BulletinsList({ bulletins }: {bulletins: BulletinResume[] | null;}) {
  if (bulletins === null) return <Skeleton height="h-48" />;
  return (
    <Section title="Bulletins de paie" icon={<Receipt className="w-4 h-4" />}>
      {bulletins.length === 0 ?
      <div className="col-span-2 text-sm text-ink-500 py-4">
          Aucun bulletin disponible pour l'instant.
        </div> :

      <div className="col-span-2 space-y-2">
          {bulletins.slice(0, 6).map((b) =>
        <div
          key={b.id}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-ink-150 hover:bg-ink-50 transition-colors">
          
              <div
            className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-white shadow-flat"
            style={{
              background:
              'linear-gradient(135deg, #34D399 0%, #059669 100%)'
            }}>
            
                <Receipt className="w-4 h-4" strokeWidth={2.4} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-ink-900 font-mono">
                    {b.periode}
                  </span>
                  <Badge
                label={b.statut}
                tone={
                b.statut === 'paye' ?
                'success' :
                b.statut === 'valide' ?
                'accent' :
                'warn'
                } />
              
                </div>
                <div className="text-[11px] text-ink-500 mt-0.5">
                  Brut{' '}
                  <span className="font-semibold text-ink-700 tabular-nums">
                    {fmtFcfa(b.salaire_brut)}
                  </span>{' '}
                  · Cotis.{' '}
                  <span className="font-semibold text-ink-700 tabular-nums">
                    {fmtFcfa(b.total_cotis_sal)}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
                  Net à payer
                </div>
                <div className="text-base font-black tabular-nums text-ink-900">
                  {fmtFcfa(b.net_a_payer)}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-ink-400 shrink-0" />
            </div>
        )}
        </div>
      }
    </Section>);

}
/* ─── Change Password ──────────────────────────────────────────────── */
function ChangePasswordForm({
  onCancel,
  onSuccess



}: {onCancel: () => void;onSuccess: () => void;}) {
  const api = useApi();
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const tooShort = newPass.length > 0 && newPass.length < 8;
  const mismatch = confirm.length > 0 && confirm !== newPass;
  const canSubmit =
  oldPass && newPass.length >= 8 && newPass === confirm && !loading;
  const submit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      await api('/change-password', {
        method: 'POST',
        body: JSON.stringify({
          old_password: oldPass,
          new_password: newPass
        })
      });
      onSuccess();
    } catch {
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="col-span-2 max-w-md space-y-4">
      <div>
        <label className="label-base">Ancien mot de passe</label>
        <input
          type="password"
          value={oldPass}
          onChange={(e) => setOldPass(e.target.value)}
          className="input-base" />
        
      </div>
      <div>
        <label className="label-base">Nouveau mot de passe</label>
        <input
          type="password"
          value={newPass}
          onChange={(e) => setNewPass(e.target.value)}
          className="input-base" />
        
        {tooShort &&
        <p className="text-[11px] text-danger mt-1.5">Minimum 8 caractères</p>
        }
      </div>
      <div>
        <label className="label-base">Confirmation</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="input-base" />
        
        {mismatch &&
        <p className="text-[11px] text-danger mt-1.5">
            Les mots de passe ne correspondent pas
          </p>
        }
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={submit} disabled={!canSubmit} className="btn-accent">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {loading ? 'Envoi…' : 'Mettre à jour'}
        </button>
        <button onClick={onCancel} className="btn-outline">
          Annuler
        </button>
      </div>
    </div>);

}
/* ─── Section ──────────────────────────────────────────────────────── */
function Section({
  title,
  icon,
  children




}: {title: string;icon?: React.ReactNode;children: React.ReactNode;}) {
  return (
    <section className="panel p-6">
      <div className="flex items-center gap-2 mb-5">
        {icon && <span className="text-ink-500">{icon}</span>}
        <div className="label-micro">{title}</div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
        {children}
      </div>
    </section>);

}
function Row({
  label,
  value,
  mono




}: {label: string;value?: string | null;mono?: boolean;}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-[11px] text-ink-500 uppercase tracking-wider font-semibold">
        {label}
      </div>
      <div
        className={`text-sm text-ink-900 ${mono ? 'font-mono tabular-nums' : ''}`}>
        
        {value || '—'}
      </div>
    </div>);

}