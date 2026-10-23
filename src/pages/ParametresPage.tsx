import { useEffect, useState, useRef, lazy, Suspense } from 'react';
import toast from 'react-hot-toast';
import {
  Upload, Search, Building2, FileSpreadsheet, CheckCircle2, AlertTriangle,
  User, Settings, Sparkles, Calendar,
  Clock, Coffee, X, FileUp, MapPin, Globe, Wifi, Shield, Plus, Trash2,Monitor,
  Loader2,Database, ArrowRight,QrCode, Download, Smartphone, RefreshCw,
} from 'lucide-react';

import {
  authGetProfile,
} from '@/lib/api';
import {
  authUpdateProfile,
}from '@/lib/api_routes/params_api'
import {
  paramsScheduleInfo,
  paramsLoadSchedule,
  paramsSearchSchedule,
} from '@/lib/api_routes/planning_badge_api'

import {
  paramsApkQrUrl,
  paramsApkVersions,
  paramsDesktopVersions,
  downloadCollaboDesktop,
} from '@/lib/api_routes/params_api'

import logoDesktopCollabo from '@/assets/logo_app_desktop_collabo/logo.png';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { LoadingBlock } from '@/components/ui/Spinner';
import { Link } from 'react-router-dom';

// Import dynamique de la carte (identique à RegisterPage)
const MapComponent = lazy(() => import('@/components/register_map'));

type Profile = {
  nom?: string;
  secteur?: string;
  telephone?: string;
  adresse?: string;
  site_web?: string;
  description?: string;
  siege_lat?: number | null;
  siege_lon?: number | null;
};

type ScheduleInfo = {
  file_name?: string | null;
  uploaded_at?: string | null;
  employees_loaded?: number;
  recognized?: number;
  unknown?: number;
};

type WeekRow = {
  jour: string;
  debut?: string | null;
  fin?: string | null;
  pause?: string | null;
};

type SearchResult = {
  matricule: string;
  nom?: string;
  prenom?: string;
  poste?: string;
  semaine: WeekRow[];
};



const JOURS_ORDRE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOURS_COURTS: Record<string, string> = {
  lundi: 'LUN', mardi: 'MAR', mercredi: 'MER', jeudi: 'JEU',
  vendredi: 'VEN', samedi: 'SAM', dimanche: 'DIM',
};

export default function ParametresPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile>({});

  const [info, setInfo] = useState<ScheduleInfo | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [matricule, setMatricule] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  // ── Localisation ────────────────────────────────────────
  const [savingLocation, setSavingLocation] = useState(false);
    // ── Application mobile / QR code ────────────────────────
  const [qrData, setQrData] = useState<{
    target_url: string;
    qr_url: string;
    label: string;
  } | null>(null);
  const [apkInfo, setApkInfo] = useState<{
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
    download_url: string;
  } | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrImgFailed, setQrImgFailed] = useState(false);

    // ── Application desktop Collabo ─────────────────────────
  const [desktopInfo, setDesktopInfo] = useState<{
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
  } | null>(null);
  const [desktopLoading, setDesktopLoading] = useState(false);
  const [desktopDownloading, setDesktopDownloading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, i] = await Promise.all([
          authGetProfile(),
          paramsScheduleInfo(),
        ]);
        setProfile(p || {});
        setInfo(i || null);
      } catch (e: any) {
        toast.error(e?.message || 'Erreur de chargement');
      } finally {
        setLoading(false);
      }
    })();

    // Chargement indépendant du QR + version APK (ne bloque pas le reste)
        // Chargement indépendant du QR + version APK + desktop (ne bloque pas le reste)
    (async () => {
      setQrLoading(true);
      setDesktopLoading(true);
      try {
        const [qr, versions, desktop] = await Promise.allSettled([
          paramsApkQrUrl(),
          paramsApkVersions(),
          paramsDesktopVersions(),
        ]);
        if (qr.status === 'fulfilled') setQrData(qr.value);
        if (versions.status === 'fulfilled' && versions.value.latest) {
          setApkInfo(versions.value.latest);
        }
        if (desktop.status === 'fulfilled' && desktop.value.latest) {
          setDesktopInfo(desktop.value.latest);
        }
      } finally {
        setQrLoading(false);
        setDesktopLoading(false);
      }
    })();
  }, []);

  // ── Sauvegarde du profil (nécessite phrase secrète) ──
  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    
    setSaving(true);
    try {
      await authUpdateProfile(profile);
      toast.success('Profil mis à jour');
    } catch (err: any) {
      toast.error(err?.message || 'Échec de la mise à jour');
    } finally {
      setSaving(false);
    }
  }

  // ── Upload du planning ─────────────────────────────────
  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const res = await paramsLoadSchedule(f);
      toast.success('Planning chargé');
      setInfo({
        file_name: f.name,
        uploaded_at: new Date().toISOString(),
        employees_loaded: res?.employees_loaded ?? res?.total ?? 0,
        recognized: res?.recognized ?? 0,
        unknown: res?.unknown ?? 0,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Échec du chargement');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  // ── Recherche matricule ─────────────────────────────────
  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!matricule.trim()) return;
    setSearching(true);
    setNotFound(false);
    setResult(null);
    try {
      const r = await paramsSearchSchedule(matricule.trim());
      if (!r || !r.matricule) {
        setNotFound(true);
      } else {
        const semaine = JOURS_ORDRE.map((j) => {
          const row = (r.semaine || []).find((w: WeekRow) => w.jour?.toLowerCase() === j);
          return row || { jour: j };
        });
        setResult({ ...r, semaine });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erreur de recherche');
    } finally {
      setSearching(false);
    }
  }

  

  // ── Localisation : mise à jour depuis la carte ─────────
  const handleMapClick = (lat: number, lng: number) => {
    setProfile(prev => ({ ...prev, siege_lat: lat, siege_lon: lng }));
  };

  async function saveLocation() {
    
    setSavingLocation(true);
    try {
      await authUpdateProfile({
        siege_lat: profile.siege_lat,
        siege_lon: profile.siege_lon,
      });
      toast.success('Localisation enregistrée');
    } catch (err: any) {
      toast.error(err?.message || 'Échec de l’enregistrement');
    } finally {
      setSavingLocation(false);
    }
  }

  if (loading) return <LoadingBlock />;

  const total = info?.employees_loaded ?? 0;
  const reconnus = info?.recognized ?? 0;
  const inconnus = info?.unknown ?? 0;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HERO ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div
          className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative px-6 lg:px-8 py-6">
          <div className="label-micro mb-3 flex items-center gap-2">
            <Sparkles className="h-3 w-3 text-accent-600" />
            Configuration · Administration
          </div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
            Paramètres de{' '}
            <em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">l'entreprise</span>
              <span
                className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
              />
            </em>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">
            Profil, planning hebdomadaire, localisation, sécurité IP.
          </p>
        </div>
      </header>

      {/* ═══════ SECTION 1 : PROFIL ═══════ */}
      <Section step="1" eyebrow="Identité" title="Profil entreprise" icon={Building2}>
        

        <form onSubmit={onSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <Field label="Nom de l'entreprise" required>
            <Input
              value={profile.nom || ''}
              onChange={(e) => setProfile({ ...profile, nom: e.target.value })}
              placeholder="Ex. EmploiDakar SARL"
            />
          </Field>

          <Field label="Secteur d'activité">
            <Input
              value={profile.secteur || ''}
              onChange={(e) => setProfile({ ...profile, secteur: e.target.value })}
              placeholder="Ex. Services"
            />
          </Field>

          <Field label="Téléphone">
            <Input
              value={profile.telephone || ''}
              onChange={(e) => setProfile({ ...profile, telephone: e.target.value })}
              placeholder="+221 ..."
            />
          </Field>

          <Field label="Site web">
            <Input
              value={profile.site_web || ''}
              onChange={(e) => setProfile({ ...profile, site_web: e.target.value })}
              placeholder="https://..."
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Adresse">
              <Input
                value={profile.adresse || ''}
                onChange={(e) => setProfile({ ...profile, adresse: e.target.value })}
                placeholder="Adresse complète"
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Description" hint="Brève présentation de l'entreprise">
              <Textarea
                rows={3}
                value={profile.description || ''}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              />
            </Field>
          </div>

          <div className="md:col-span-2 flex justify-end pt-2">
            <Button type="submit" variant="accent" loading={saving}>
              <Settings className="h-3.5 w-3.5" />
              Enregistrer le profil
            </Button>
          </div>
        </form>
      </Section>

      {/* ═══════ SECTION 2 : LOCALISATION DU SIÈGE ═══════ */}
      <Section step="2" eyebrow="Géographie" title="Localisation du siège" icon={MapPin}>
        <div className="space-y-4">
          <div className="panel-accent p-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-ink-800">Référence du pointage</p>
                <p className="text-xs text-ink-600 mt-1">
                  La position du siège sert de point de référence pour le pointage géolocalisé
                  de vos employés.
                </p>
              </div>
            </div>
          </div>

          <Suspense fallback={<div className="h-[300px] bg-ink-100 rounded-lg flex items-center justify-center"><Loader2 className="animate-spin" /></div>}>
            <MapComponent
              lat={profile.siege_lat ?? null}
              lng={profile.siege_lon ?? null}
              onMapClick={handleMapClick}
            />
          </Suspense>

          {(profile.siege_lat && profile.siege_lon) && (
            <div className="panel p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-100 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-accent-600" />
                </div>
                <div>
                  <p className="text-xs text-ink-500">Coordonnées sélectionnées</p>
                  <p className="text-sm font-mono font-medium text-ink-800">
                    {profile.siege_lat.toFixed(6)}, {profile.siege_lon.toFixed(6)}
                  </p>
                </div>
                <button
                  onClick={() => setProfile({ ...profile, siege_lat: null, siege_lon: null })}
                  className="ml-auto btn-ghost h-8 px-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={saveLocation} variant="accent" loading={savingLocation} disabled={!profile.siege_lat}>
              <MapPin className="h-3.5 w-3.5" />
              Enregistrer la position
            </Button>
          </div>
          <p className="text-xs text-ink-400">
            Cliquez sur la carte pour définir l'emplacement exact de votre siège social.
          </p>
        </div>
      </Section>

      {/* ═══════ SECTION 3 : APPLICATION MOBILE & QR CODE ═══════ */}
      <Section step="3" eyebrow="Distribution" title="Application mobile employé" icon={Smartphone}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Colonne gauche : QR code ── */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center">
            <div
              className="relative rounded-2xl p-5 bg-white shadow-raise"
              style={{ border: '1.5px solid #F5C518' }}
            >
              {qrLoading && (
                <div className="w-[220px] h-[220px] flex items-center justify-center">
                  <Loader2 className="h-8 w-8 text-ink-400 animate-spin" />
                </div>
              )}

              {!qrLoading && qrData && !qrImgFailed && (
                <img
                  src={qrData.qr_url}
                  alt="QR code de téléchargement de l'application employé"
                  className="w-[220px] h-[220px] rounded-lg block"
                  loading="lazy"
                  onError={() => setQrImgFailed(true)}
                />
              )}

              {!qrLoading && (qrImgFailed || !qrData) && (
                <div className="w-[220px] h-[220px] flex flex-col items-center justify-center text-center gap-2">
                  <QrCode className="h-12 w-12 text-ink-300" />
                  <p className="text-xs text-ink-500 px-3">
                    QR indisponible. Vérifiez que l'API mobile est déployée.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      setQrImgFailed(false);
                      setQrLoading(true);
                      try {
                        const [qr, versions] = await Promise.allSettled([
                          paramsApkQrUrl(),
                          paramsApkVersions(),
                        ]);
                        if (qr.status === 'fulfilled') setQrData(qr.value);
                        if (versions.status === 'fulfilled' && versions.value.latest) {
                          setApkInfo(versions.value.latest);
                        }
                      } finally {
                        setQrLoading(false);
                      }
                    }}
                    className="mt-1 text-xs font-semibold text-accent-700 underline"
                  >
                    Réessayer
                  </button>
                </div>
              )}
            </div>

            <p className="mt-3 text-xs text-ink-500 text-center max-w-[220px]">
              Scannez avec l'appareil photo de votre téléphone
            </p>
          </div>

          {/* ── Colonne droite : infos + actions ── */}
          <div className="lg:col-span-2 space-y-4">
            <div
              className="relative overflow-hidden rounded-lg p-5"
              style={{
                background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)',
                border: '1.5px solid #F5C518',
                boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(245,197,24,0.25)',
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="h-11 w-11 shrink-0 rounded-md flex items-center justify-center shadow-raise"
                  style={{
                    background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                  }}
                >
                  <Download className="h-5 w-5 text-ink-900" strokeWidth={2.4} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="label-micro mb-1">Version disponible</div>
                  <div className="font-display text-xl text-ink-900 leading-tight truncate">
                    {apkInfo ? apkInfo.filename : 'Aucune version publiée'}
                  </div>
                  {apkInfo && (
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-600 font-mono tabular-nums">
                      <span>{apkInfo.size_mb} Mo</span>
                      <span>·</span>
                      <span>{new Date(apkInfo.modified_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}
                </div>
              </div>

              {!apkInfo && !qrLoading && (
                <div
                  className="mt-4 flex items-start gap-2 rounded-md p-3"
                  style={{ background: '#FFFBEB', border: '1px solid #FCD34D' }}
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Placez un fichier <code className="font-mono">sirh-employe-latest.apk</code>{' '}
                    dans <code className="font-mono">/app/data/apks/</code> pour activer la distribution.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {qrData && (
                <a
                  href={qrData.qr_url}
                  download="qr-app-employe.png"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-md font-semibold text-sm text-ink-900 transition-all hover:-translate-y-0.5"
                  style={{
                    background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                  }}
                >
                  <QrCode className="h-4 w-4" />
                  Télécharger le QR
                </a>
              )}

              <a
                href={qrData?.target_url ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-md font-semibold text-sm transition-all hover:-translate-y-0.5"
                style={{
                  background: '#FFFFFF',
                  border: '1.5px solid #D9D6C6',
                  color: '#2F2D24',
                  opacity: qrData ? 1 : 0.4,
                  pointerEvents: qrData ? 'auto' : 'none',
                }}
              >
                <Download className="h-4 w-4" />
                Télécharger l'APK
              </a>

              <button
                type="button"
                onClick={async () => {
                  setQrImgFailed(false);
                  setQrLoading(true);
                  try {
                    const [qr, versions] = await Promise.allSettled([
                      paramsApkQrUrl(),
                      paramsApkVersions(),
                    ]);
                    if (qr.status === 'fulfilled') setQrData(qr.value);
                    if (versions.status === 'fulfilled' && versions.value.latest) {
                      setApkInfo(versions.value.latest);
                    }
                    toast.success('QR code rafraîchi');
                  } finally {
                    setQrLoading(false);
                  }
                }}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-md font-semibold text-sm text-ink-700 transition-colors hover:bg-ink-900/5"
              >
                <RefreshCw className="h-4 w-4" />
                Rafraîchir
              </button>
            </div>

            <div
              className="rounded-lg p-4 text-xs text-ink-600 leading-relaxed"
              style={{ background: '#F6F5EE' }}
            >
              <p className="font-semibold text-ink-800 mb-1">Comment ça marche</p>
              <p>
                Le QR code encode le lien{' '}
                <code className="font-mono text-ink-900">
                  {qrData?.target_url ?? '…/api/app-mobile/latest'}
                </code>
                . Scanné avec un téléphone Android, il ouvre directement le
                téléchargement de l'APK. Partagez ce QR ou imprimez-le sur un affichage interne.
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════ SECTION 4 : APPLICATION DESKTOP ═══════ */}
      <Section step="4" eyebrow="Distribution" title="Application desktop Collabo" icon={Monitor}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Colonne gauche : logo dans un cadre ── */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center">
            <div
              className="relative rounded-2xl p-6 bg-white shadow-raise"
              style={{ border: '1.5px solid #F5C518' }}
            >
              <img
                src={logoDesktopCollabo}
                alt="Collabo Desktop"
                className="w-[200px] h-[200px] object-contain"
                loading="lazy"
              />
            </div>
            <p className="mt-3 text-xs text-ink-500 text-center max-w-[220px]">
              Application native pour Windows 10 et 11
            </p>
          </div>

          {/* ── Colonne droite : infos + action ── */}
          <div className="lg:col-span-2 space-y-4">
            <div
              className="relative overflow-hidden rounded-lg p-5"
              style={{
                background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)',
                border: '1.5px solid #F5C518',
                boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(245,197,24,0.25)',
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="h-11 w-11 shrink-0 rounded-md flex items-center justify-center shadow-raise"
                  style={{
                    background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                  }}
                >
                  <Monitor className="h-5 w-5 text-ink-900" strokeWidth={2.4} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="label-micro mb-1">Version disponible</div>
                  <div className="font-display text-xl text-ink-900 leading-tight truncate">
                    {desktopInfo ? desktopInfo.filename : 'Aucune version publiée'}
                  </div>
                  {desktopInfo && (
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-600 font-mono tabular-nums">
                      <span>{desktopInfo.size_mb} Mo</span>
                      <span>·</span>
                      <span>{new Date(desktopInfo.modified_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}
                </div>
              </div>

              {!desktopInfo && !desktopLoading && (
                <div
                  className="mt-4 flex items-start gap-2 rounded-md p-3"
                  style={{ background: '#FFFBEB', border: '1px solid #FCD34D' }}
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Placez un fichier{' '}
                    <code className="font-mono">Collabo_1.0.0_x64-setup.exe</code>{' '}
                    dans <code className="font-mono">/app/data/app_desktop_collabo/</code>{' '}
                    pour activer la distribution.
                  </p>
                </div>
              )}
            </div>

            {/* Action — bouton de téléchargement */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!desktopInfo || desktopDownloading}
                onClick={async () => {
                  if (!desktopInfo) return;
                  setDesktopDownloading(true);
                  try {
                    const { blob, filename } = await downloadCollaboDesktop();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    toast.success('Téléchargement lancé');
                  } catch (err: any) {
                    toast.error(err?.message || 'Téléchargement impossible');
                  } finally {
                    setDesktopDownloading(false);
                  }
                }}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-md font-semibold text-sm text-ink-900 transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: desktopInfo
                    ? 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
                    : '#F4F2E6',
                  boxShadow: desktopInfo
                    ? '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)'
                    : 'none',
                }}
              >
                {desktopDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Téléchargement…
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Télécharger pour Windows
                  </>
                )}
              </button>
            </div>

            <div
              className="rounded-lg p-4 text-xs text-ink-600 leading-relaxed"
              style={{ background: '#F6F5EE' }}
            >
              <p className="font-semibold text-ink-800 mb-1">À propos</p>
              <p>
                Collabo Desktop est l'application native pour Windows de votre espace
                de travail collaboratif. Elle offre les mêmes fonctionnalités que la
                version web, avec un accès plus rapide et un mode hors-ligne partiel.
                Compatible Windows 10 et 11 (64 bits).
              </p>
            </div>
          </div>
        </div>
      </Section>

      
      {/* ═══════ SECTION 5 : PLANNING ═══════ */}
      <Section step="5" eyebrow="Données" title="Planning hebdomadaire" icon={FileSpreadsheet}>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* ── Upload ── */}
          <div className="lg:col-span-2">
            <div
              className="relative overflow-hidden rounded-lg p-5 h-full"
              style={{
                background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)',
                border: '1.5px solid #F5C518',
                boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(245,197,24,0.25)',
              }}
            >
              <div
                className="absolute -top-12 -right-12 h-32 w-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.3) 0%, transparent 70%)' }}
              />
              <div className="relative">
                <div className="flex items-center gap-2.5 mb-4">
                  <div
                    className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
                    style={{
                      background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                      boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                    }}
                  >
                    <FileUp className="h-4 w-4 text-ink-900" strokeWidth={2.4} />
                  </div>
                  <div>
                    <div className="label-micro">Fichier actuel</div>
                    <div className="font-display text-lg text-ink-900 leading-tight">Source de données</div>
                  </div>
                </div>

                {info?.file_name ? (
                  <div className="bg-white rounded-md border border-ink-200 p-3 shadow-flat mb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" strokeWidth={2.6} />
                      <span className="label-micro text-success normal-case tracking-normal">Chargé</span>
                    </div>
                    <div className="text-sm font-semibold text-ink-900 truncate">{info.file_name}</div>
                    {info.uploaded_at && (
                      <div className="text-[11px] font-mono tabular-nums text-ink-500 mt-1">
                        {new Date(info.uploaded_at).toLocaleString('fr-FR')}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-md border-2 border-dashed border-ink-300 p-5 text-center mb-4">
                    <FileSpreadsheet className="h-7 w-7 text-ink-400 mx-auto mb-2" strokeWidth={1.5} />
                    <div className="text-sm font-semibold text-ink-700">Aucun fichier chargé</div>
                    <div className="text-[11px] text-ink-500 mt-0.5">Téléversez un planning pour commencer</div>
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={onUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="accent"
                  loading={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="w-full"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {info?.file_name ? 'Remplacer le fichier' : 'Charger un fichier'}
                </Button>
                <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="tag font-mono">.xlsx</span>
                  <span className="tag font-mono">.xls</span>
                  <span className="tag font-mono">.csv</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Stats reconnaissance ── */}
          <div className="lg:col-span-3">
            <div className="space-y-3 h-full">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard
                  icon={User}
                  label="Total fichier"
                  value={total}
                  tone="ink"
                />
                <KpiCardBar
                  label="Reconnus"
                  value={reconnus}
                  total={total}
                  tone="emerald"
                  icon={CheckCircle2}
                />
                <KpiCardBar
                  label="Inconnus"
                  value={inconnus}
                  total={total}
                  tone="rose"
                  icon={AlertTriangle}
                />
              </div>

              {total > 0 && inconnus > 0 && (
                <div
                  className="relative overflow-hidden rounded-lg p-4 flex items-start gap-3"
                  style={{
                    background: 'linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)',
                    border: '1.5px solid #FCD34D',
                    boxShadow: '0 2px 6px -1px rgba(245,158,11,0.25)',
                  }}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise"
                    style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}
                  >
                    <AlertTriangle className="h-4 w-4" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-amber-900 mb-0.5">
                      {inconnus} matricule{inconnus > 1 ? 's' : ''} non reconnu{inconnus > 1 ? 's' : ''}
                    </div>
                    <div className="text-[12px] text-amber-800/80 leading-relaxed">
                      Vérifiez la cohérence du fichier avec votre base employés. Les matricules
                      doivent correspondre exactement.
                    </div>
                  </div>
                </div>
              )}

              {total > 0 && inconnus === 0 && (
                <div
                  className="relative overflow-hidden rounded-lg p-4 flex items-start gap-3"
                  style={{
                    background: 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)',
                    border: '1.5px solid #86EFAC',
                    boxShadow: '0 2px 6px -1px rgba(16,185,129,0.25)',
                  }}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise"
                    style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-emerald-900 mb-0.5">
                      Tous les matricules ont été reconnus
                    </div>
                    <div className="text-[12px] text-emerald-800/80 leading-relaxed">
                      Le fichier est parfaitement aligné avec votre base employés.
                    </div>
                  </div>
                </div>
              )}

              {total === 0 && (
                <div className="panel py-12 text-center">
                  <div
                    className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3"
                  >
                    <FileSpreadsheet className="h-6 w-6 text-ink-400" />
                  </div>
                  <div className="font-display text-lg text-ink-900">Aucune donnée à analyser</div>
                  <p className="mt-1 text-xs text-ink-500 px-4">
                    Chargez un fichier pour voir les statistiques de reconnaissance.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════ SECTION 4 : RECHERCHE ═══════ */}
      <Section step="6" eyebrow="Consultation" title="Recherche par matricule" icon={Search}>
        <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mb-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={matricule}
              onChange={(e) => setMatricule(e.target.value)}
              placeholder="Saisir un matricule (ex : EMP-001)"
              className="pl-9 pr-9 font-mono h-11"
            />
            {matricule && (
              <button
                type="button"
                onClick={() => { setMatricule(''); setResult(null); setNotFound(false); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" variant="accent" loading={searching} disabled={!matricule.trim()}>
            <Search className="h-3.5 w-3.5" />
            Rechercher
          </Button>
        </form>

        {notFound && (
          <div className="panel py-14 text-center animate-fade-in">
            <div
              className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3"
            >
              <Search className="h-6 w-6 text-ink-400" />
            </div>
            <div className="font-display text-lg text-ink-900 mb-1">Aucun résultat</div>
            <p className="text-xs text-ink-500">
              Aucun planning trouvé pour le matricule{' '}
              <span className="font-mono font-semibold text-ink-900 bg-ink-100 px-1.5 py-0.5 rounded">
                {matricule}
              </span>
            </p>
          </div>
        )}

        {result && (
          <div className="animate-fade-in space-y-5">
            {/* Identité employé */}
            <div
              className="relative panel overflow-hidden p-5"
              style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)' }}
            >
              <div
                className="absolute -top-12 -right-12 h-32 w-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.25) 0%, transparent 70%)' }}
              />
              <div className="relative flex items-center gap-4">
                <div
                  className="h-16 w-16 shrink-0 bg-white rounded-lg flex items-center justify-center
                             font-display text-2xl font-bold text-ink-900 shadow-raise"
                  style={{ border: '2px solid #F5C518' }}
                >
                  {((result.prenom?.[0] || '') + (result.nom?.[0] || '')).toUpperCase() || '?'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-2xl text-ink-900 leading-tight">
                    {result.prenom || ''}{' '}
                    <em className="not-italic text-gradient-y">{result.nom || ''}</em>
                  </div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-semibold text-ink-700 bg-white border border-ink-200 rounded px-2 py-0.5 shadow-flat">
                      {result.matricule}
                    </span>
                    {result.poste && <span className="tag-accent">{result.poste}</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* Semaine — table */}
            <div className="panel overflow-hidden">
              <div className="px-5 py-3 border-b-2 border-ink-200 bg-ink-100/70 flex items-center gap-2.5">
                <div
                  className="h-7 w-7 rounded-md flex items-center justify-center text-ink-900 shadow-flat"
                  style={{
                    background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                  }}
                >
                  <Calendar className="h-3.5 w-3.5" strokeWidth={2.4} />
                </div>
                <div className="font-display text-base text-ink-900 leading-tight">Semaine type</div>
                <span className="ml-auto tag-accent">
                  {result.semaine.filter((r) => r.debut || r.fin).length} jour{result.semaine.filter((r) => r.debut || r.fin).length > 1 ? 's' : ''} travaillé{result.semaine.filter((r) => r.debut || r.fin).length > 1 ? 's' : ''}
                </span>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-ink-200 bg-ink-100/40">
                    <th className="text-left px-4 py-2.5 label-micro">Jour</th>
                    <th className="text-left px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" /> Début
                      </span>
                    </th>
                    <th className="text-left px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" /> Fin
                      </span>
                    </th>
                    <th className="text-left px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Coffee className="h-3 w-3" /> Pause
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.semaine.map((row, i) => {
                    const off = !row.debut && !row.fin;
                    return (
                      <tr
                        key={row.jour}
                        className={[
                          'border-b border-ink-150 last:border-0 transition-colors animate-fade-in',
                          off ? 'bg-ink-50/60' : 'hover:bg-accent-50/60',
                        ].join(' ')}
                        style={{ animationDelay: `${i * 30}ms` }}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={[
                                'h-7 w-7 rounded-md flex items-center justify-center font-mono text-[10px] font-bold shadow-flat',
                                off ? 'bg-ink-100 text-ink-400 border border-ink-200' : 'text-ink-900',
                              ].join(' ')}
                              style={
                                !off
                                  ? {
                                      background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                                      boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                                    }
                                  : undefined
                              }
                            >
                              {JOURS_COURTS[row.jour] || '—'}
                            </span>
                            <span
                              className={[
                                'capitalize font-semibold',
                                off ? 'text-ink-400' : 'text-ink-900',
                              ].join(' ')}
                            >
                              {row.jour}
                            </span>
                            {off && (
                              <span className="tag" style={{ background: '#F4F2E6', color: '#6A6657' }}>
                                Repos
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {row.debut ? (
                            <span className="font-bold text-ink-900">{row.debut}</span>
                          ) : (
                            <span className="text-ink-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {row.fin ? (
                            <span className="font-bold text-ink-900">{row.fin}</span>
                          ) : (
                            <span className="text-ink-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-ink-700">
                          {row.pause || <span className="text-ink-300">—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>


      {/* ═══════ CARTE REDIRECTION IMPORT DB ═══════ */}
      <Link 
        to="/app/import"
        className="panel p-6 lg:p-7 animate-slide-up block cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
        style={{ border: '1.5px solid #D9D6C6' }}
      >
        <div className="flex items-center gap-4">
          <div 
            className="h-12 w-12 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)' }}
          >
            <Database className="h-5 w-5 text-ink-900" strokeWidth={2.2} />
          </div>
          <div className="flex-1">
            <div className="label-micro mb-1">Import avancé</div>
            <h3 className="font-display text-xl text-ink-900">Base de données externe</h3>
            <p className="text-sm text-ink-600 mt-1">
              Connectez MySQL, PostgreSQL, MongoDB ou importez via SSH.
            </p>
          </div>
          <div className="h-10 w-10 rounded-full bg-ink-100 flex items-center justify-center">
            <ArrowRight className="h-4 w-4 text-ink-500" />
          </div>
        </div>
      </Link>

    </div>
  );
}

/* ════════ SUB-COMPONENTS ════════ */

function Section({
  step, eyebrow, title, icon: Icon, children,
}: {
  step: string;
  eyebrow: string;
  title: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-6 lg:p-7 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-raise relative"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.4)',
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.4} />
          <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
            {step}
          </span>
        </div>
        <div className="flex-1 section-rule mb-0 pb-3">
          <div className="label-micro mb-1">{eyebrow}</div>
          <h2 className="section-title text-2xl">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function StatCard({
  icon: Icon, label, value, tone,
}: { icon: any; label: string; value: number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink:     { border: '#D9D6C6', text: '#2F2D24', accent: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', glow: 'rgba(74, 70, 56, 0.2)' },
    emerald: { border: '#A7F3D0', text: '#065F46', accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.3)' },
    amber:   { border: '#FDE68A', text: '#92400E', accent: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.3)' },
    rose:    { border: '#FECACA', text: '#991B1B', accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.3)' },
  }[tone];

  return (
    <div
      className="relative overflow-hidden rounded-lg px-4 py-3.5 bg-white transition-all hover:-translate-y-0.5"
      style={{
        border: `1.5px solid ${tones.border}`,
        boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}`,
      }}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
          style={{ background: tones.accent }}
        >
          <Icon className="h-4 w-4 text-white" strokeWidth={2.4} />
        </div>
        <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
      </div>
      <div
        className="font-display text-[36px] leading-none tracking-tight num"
        style={{ fontWeight: 400, color: tones.text, letterSpacing: '-0.035em' }}
      >
        {value}
      </div>
    </div>
  );
}

function KpiCardBar({
  icon: Icon, label, value, total, tone,
}: {
  icon: any;
  label: string;
  value: number;
  total: number;
  tone: 'emerald' | 'rose';
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const tones = {
    emerald: { border: '#A7F3D0', text: '#065F46', accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', bar: 'linear-gradient(90deg, #34D399 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.3)', bg: 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)' },
    rose:    { border: '#FECACA', text: '#991B1B', accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', bar: 'linear-gradient(90deg, #F87171 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.3)', bg: 'linear-gradient(180deg, #FFF5F5 0%, #FFFFFF 100%)' },
  }[tone];

  return (
    <div
      className="relative overflow-hidden rounded-lg px-4 py-3.5 transition-all hover:-translate-y-0.5"
      style={{
        background: tones.bg,
        border: `1.5px solid ${tones.border}`,
        boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
            style={{ background: tones.accent }}
          >
            <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
        </div>
        <span
          className="text-[11px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded bg-white/80 border"
          style={{ color: tones.text, borderColor: tones.border }}
        >
          {pct}%
        </span>
      </div>
      <div className="flex items-baseline gap-1.5 mb-2">
        <div
          className="font-display text-[36px] leading-none tracking-tight num"
          style={{ fontWeight: 400, color: tones.text, letterSpacing: '-0.035em' }}
        >
          {value}
        </div>
        <span className="text-xs font-mono text-ink-500 tabular-nums">/ {total}</span>
      </div>
      <div className="h-[5px] bg-white rounded-full overflow-hidden border border-ink-100">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${Math.max(2, pct)}%`, background: tones.bar }}
        />
      </div>
    </div>
  );
}