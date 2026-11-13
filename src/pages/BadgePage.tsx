import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download, Upload, RefreshCw, IdCard, ImageIcon, Search, Check,
  Palette, Layout, Type, SlidersHorizontal, RotateCcw,
  QrCode, ZoomIn, ZoomOut, Loader2, Settings2, Save, CloudOff, CloudCheck,
  Sparkles, Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { EmptyState } from '@/components/ui/Panel';
import { LoadingBlock } from '@/components/ui/Spinner';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import {
  badgePreview, badgeGenerate, badgeUploadLogo,
  badgeGetConfig, badgeSaveConfig, badgeResetConfig,
} from '@/lib/api_routes/planning_badge_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   TYPES & CONSTANTES
   ════════════════════════════════════════════════════════════════════════ */

type Template = 'Corporate' | 'Modern' | 'Minimal';

type BadgeConfig = {
  template: Template;
  size: string;
  bg_color: string;
  accent: string;
  text_color: string;
  sec_color: string;
  font_family: string;
  font_size: number;
  corner_r: number;
  bg_opacity: number;
  show_name: boolean;
  show_title: boolean;
  show_company: boolean;
  show_dept: boolean;
  show_email: boolean;
  show_phone: boolean;
  show_id: boolean;
  show_qr: boolean;
  logo_b64?: string | null;
  bg_img_b64?: string | null;
};

const TEMPLATES: Record<Template, { desc: string; accent: string; bg: string; text: string; sec: string }> = {
  Corporate: { desc: tt("Header band · Pro"),  accent: '#1B3A6B', bg: '#FFFFFF', text: '#1a1a2e', sec: '#5c6e91' },
  Modern:    { desc: tt("Sidebar · Diagonal"), accent: '#0A7075', bg: '#FAFAFA', text: '#0D1B2A', sec: '#5c7a7a' },
  Minimal:   { desc: tt("Ligne fine · Épuré"), accent: '#2D2D2D', bg: '#FFFFFF', text: '#1a1a1a', sec: '#888888' },
};

const SIZES = [
  'Standard 85x54 mm',
  'Grand 105x74 mm',
  'Carre 80x80 mm',
  'Portrait 54x85 mm',
];

const FONTS = ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Courier New', 'Calibri'];

const PRESETS: { name: string; bg: string; accent: string; text: string; sec: string }[] = [
  { name: 'Bleu nuit',  bg: '#FFFFFF', accent: '#1B3A6B', text: '#1a1a2e', sec: '#5c6e91' },
  { name: 'Émeraude',   bg: '#FAFAFA', accent: '#0A7075', text: '#0D1B2A', sec: '#5c7a7a' },
  { name: 'Graphite',   bg: '#FFFFFF', accent: '#2D2D2D', text: '#1a1a1a', sec: '#888888' },
  { name: 'Bordeaux',   bg: '#FFFFFF', accent: '#7A1F2B', text: '#1f1416', sec: '#8c6f73' },
  { name: 'Or pâle',    bg: '#FFFCF5', accent: '#B88800', text: '#2a230f', sec: '#8a7c5c' },
  { name: 'Olive',      bg: '#FAFAF7', accent: '#3F5A2B', text: '#1c2114', sec: '#6c7560' },
];

const DEFAULT_CONFIG: BadgeConfig = {
  template: 'Corporate',
  size: 'Standard 85x54 mm',
  bg_color: '#FFFFFF',
  accent: '#1B3A6B',
  text_color: '#1a1a2e',
  sec_color: '#5c6e91',
  font_family: 'Arial',
  font_size: 13,
  corner_r: 0,
  bg_opacity: 25,
  show_name: true,
  show_title: true,
  show_company: true,
  show_dept: true,
  show_email: true,
  show_phone: true,
  show_id: true,
  show_qr: false,
  logo_b64: null,
  bg_img_b64: null,
};

/* ════════════════════════════════════════════════════════════════════════
   UTILS
   ════════════════════════════════════════════════════════════════════════ */

function extractB64(r: any): string | null {
  if (!r) return null;
  if (typeof r === 'string') return r;
  if (r.image_b64) return r.image_b64;
  if (r.badge_b64) return r.badge_b64;
  if (r.logo_b64) return r.logo_b64;
  if (r.preview_b64) return r.preview_b64;
  if (r.b64) return r.b64;
  if (r.data) return typeof r.data === 'string' ? r.data : extractB64(r.data);
  if (r.result) return extractB64(r.result);
  return null;
}

function fileToB64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const s = String(fr.result || '');
      const i = s.indexOf('base64,');
      resolve(i >= 0 ? s.slice(i + 7) : s);
    };
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

function sig(empId: string | null, cfg: BadgeConfig): string {
  if (!empId) return '';
  return JSON.stringify({ empId, ...cfg });
}

function serializeConfigForDB(c: BadgeConfig): Record<string, any> {
  return {
    template: c.template,
    size: c.size,
    bg_color: c.bg_color,
    accent: c.accent,
    text_color: c.text_color,
    sec_color: c.sec_color,
    font_family: c.font_family,
    font_size: c.font_size,
    corner_r: c.corner_r,
    bg_opacity: c.bg_opacity,
    show_name: c.show_name,
    show_title: c.show_title,
    show_company: c.show_company,
    show_dept: c.show_dept,
    show_email: c.show_email,
    show_phone: c.show_phone,
    show_id: c.show_id,
    show_qr: c.show_qr,
    logo_b64: c.logo_b64 || null,
    bg_img_b64: c.bg_img_b64 || null,
  };
}

function serializeConfigForRender(c: BadgeConfig): Record<string, any> {
  const o = serializeConfigForDB(c);
  delete o.logo_b64;
  return o;
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function BadgePage() {
  const [searchParams] = useSearchParams();
  const empParam = searchParams.get('emp');

  const [list, setList] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [loadingEmps, setLoadingEmps] = useState(true);
  const [loadingCfg, setLoadingCfg] = useState(true);

  const [cfg, setCfg] = useState<BadgeConfig>(DEFAULT_CONFIG);

  const [savedSig, setSavedSig] = useState<string>(JSON.stringify(serializeConfigForDB(DEFAULT_CONFIG)));
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [preview, setPreview] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [zoom, setZoom] = useState(100);

  const currentSig = useMemo(() => JSON.stringify(serializeConfigForDB(cfg)), [cfg]);
  const dirty = currentSig !== savedSig;

  const cacheRef = useRef<Map<string, string>>(new Map());
  const reqRef = useRef(0);

  /* ── Chargement initial ──────────────────────────────────────────── */
  useEffect(() => {
    (async () => {
      try {
        const r = await getEmployes(true);
        const arr = Array.isArray(r) ? r : [];
        setList(arr);
        const target = empParam ? arr.find((x: any) => x.id === empParam) : arr[0];
        if (target) setSelected(target);
      } catch (e: any) {
        toast.error(e?.message || tt("Erreur chargement employés"));
      } finally {
        setLoadingEmps(false);
      }
    })();
  }, [empParam]);

  useEffect(() => {
    (async () => {
      try {
        const r = await badgeGetConfig();
        const remote = (r && typeof r === 'object' && r.config) ? r.config : r;
        if (remote && typeof remote === 'object') {
          const merged: BadgeConfig = { ...DEFAULT_CONFIG, ...remote } as BadgeConfig;
          setCfg(merged);
          setSavedSig(JSON.stringify(serializeConfigForDB(merged)));
        }
      } catch (e: any) {
        console.warn('[badge] config DB load failed:', e?.message);
      } finally {
        setLoadingCfg(false);
      }
    })();
  }, []);

  const applyTemplate = useCallback((t: Template) => {
    setCfg((c) => ({
      ...c,
      template: t,
      accent: TEMPLATES[t].accent,
      bg_color: TEMPLATES[t].bg,
      text_color: TEMPLATES[t].text,
      sec_color: TEMPLATES[t].sec,
    }));
  }, []);

  const applyPreset = useCallback((p: typeof PRESETS[number]) => {
    setCfg((c) => ({ ...c, bg_color: p.bg, accent: p.accent, text_color: p.text, sec_color: p.sec }));
  }, []);

  useEffect(() => {
    if (!selected) { setPreview(null); return; }
    if (loadingCfg) return;

    const key = sig(selected.id, cfg);
    const cached = cacheRef.current.get(key);
    if (cached) { setPreview(cached); setRendering(false); return; }

    const myReq = ++reqRef.current;
    setRendering(true);

    const t = setTimeout(async () => {
      try {
        const r = await badgePreview(
          selected.id,
          cfg.logo_b64 || undefined,
          serializeConfigForRender(cfg),
        );
        const b64 = extractB64(r);
        if (myReq !== reqRef.current) return;
        if (b64) {
          cacheRef.current.set(key, b64);
          if (cacheRef.current.size > 30) {
            const first = cacheRef.current.keys().next().value;
            if (first) cacheRef.current.delete(first);
          }
          setPreview(b64);
        }
      } catch (e: any) {
        if (myReq === reqRef.current) toast.error(e?.message || tt("Erreur preview"));
      } finally {
        if (myReq === reqRef.current) setRendering(false);
      }
    }, 350);

    return () => clearTimeout(t);
  }, [selected, cfg, loadingCfg]);

  const downloadHD = async () => {
    if (!selected) return;
    setDownloading(true);
    try {
      const r = await badgeGenerate(
        selected.id,
        cfg.logo_b64 || undefined,
        serializeConfigForRender(cfg),
      );
      const b64 = extractB64(r);
      if (!b64) throw new Error(tt("Aucune image reçue"));
      const a = document.createElement('a');
      a.href = `data:image/png;base64,${b64}`;
      a.download = `badge_${selected.prenom || 'emp'}_${selected.nom || selected.id}.png`;
      a.click();
      toast.success(tt("Badge HD téléchargé"));
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur téléchargement HD"));
    } finally {
      setDownloading(false);
    }
  };

  const saveConfigDB = useCallback(async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const payload = serializeConfigForDB(cfg);
      const r = await badgeSaveConfig(payload);
      const remote = (r && typeof r === 'object' && r.config) ? r.config : r;
      if (remote && typeof remote === 'object') {
        const merged: BadgeConfig = { ...DEFAULT_CONFIG, ...remote } as BadgeConfig;
        setCfg(merged);
        setSavedSig(JSON.stringify(serializeConfigForDB(merged)));
      } else {
        setSavedSig(currentSig);
      }
      toast.success(tt("Config sauvegardée"));
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur sauvegarde"));
    } finally {
      setSaving(false);
    }
  }, [cfg, currentSig, dirty, saving]);

  const resetConfigDB = useCallback(async () => {
    if (resetting) return;
    setResetting(true);
    try {
      const r = await badgeResetConfig();
      const remote = (r && typeof r === 'object' && r.config) ? r.config : (r || DEFAULT_CONFIG);
      const merged: BadgeConfig = { ...DEFAULT_CONFIG, ...remote } as BadgeConfig;
      setCfg(merged);
      setSavedSig(JSON.stringify(serializeConfigForDB(merged)));
      cacheRef.current.clear();
      toast.success(tt("Config réinitialisée"));
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur reset"));
    } finally {
      setResetting(false);
    }
  }, [resetting]);

  const uploadLogo = async (file?: File | null) => {
    if (!file) return;
    try {
      const r = await badgeUploadLogo(file);
      const b64 = extractB64(r) || (await fileToB64(file));
      setCfg((c) => ({ ...c, logo_b64: b64 }));
      cacheRef.current.clear();
      toast.success(tt("Logo intégré"));
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur logo"));
    }
  };
  const uploadBg = async (file?: File | null) => {
    if (!file) return;
    try {
      const b64 = await fileToB64(file);
      setCfg((c) => ({ ...c, bg_img_b64: b64 }));
      cacheRef.current.clear();
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur image de fond"));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveConfigDB();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveConfigDB]);

  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [dirty]);

  const filtered = useMemo(() => {
    const ql = q.toLowerCase().trim();
    if (!ql) return list;
    return list.filter((e) =>
      `${e.prenom || ''} ${e.nom || ''} ${e.id || ''} ${e.poste || ''}`.toLowerCase().includes(ql)
    );
  }, [list, q]);

  if (loadingEmps || loadingCfg) return <LoadingBlock label={tt("Chargement du designer…")} />;

  return (
    <div className="max-w-[1500px] mx-auto px-4 lg:px-6 py-6 lg:py-8 animate-fade-in">
      {/* ═══════ HEADER : bandeau papier avec accent jaune ═══════ */}
      <header
        className="relative mb-8 panel overflow-hidden animate-slide-up"
        style={{
          background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)',
        }}
      >
        {/* trame de pointillés en arrière-plan */}
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        {/* halo jaune diffus à droite */}
        <div
          className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
        />
        {/* bande jaune en bas */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between flex-wrap gap-4 px-6 lg:px-8 py-6 lg:py-7">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2.5">
              <Sparkles className="h-3 w-3 text-accent-600" />
              <span>{tt("Outils · Générateur")}</span>
              <span className="h-3 w-px bg-ink-300" />
              <SyncBadge dirty={dirty} saving={saving} />
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Designer de")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">badges</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                />
              </em>
            </h1>
            <p className="mt-3 text-sm text-ink-600 max-w-2xl leading-relaxed">{tt("Personnalisez le badge à la volée.C'est exactement ce qui sera imprimé.")}<kbd className="ms-2 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-ink-200 rounded shadow-flat text-ink-700">
                Ctrl+S
              </kbd>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={resetConfigDB} loading={resetting} disabled={resetting}>
              <RotateCcw className="h-3.5 w-3.5" />{" "}{tt("Réinitialiser")}</Button>
            <Button
              variant={dirty ? 'accent' : 'outline'}
              size="sm"
              onClick={saveConfigDB}
              disabled={!dirty || saving}
              loading={saving}
              title={dirty ? tt("Sauvegarder la configuration") : tt("Aucun changement")}
            >
              <Save className="h-3.5 w-3.5" /> {dirty ? tt("Sauvegarder") : tt("Sauvegardé")}
            </Button>
            <Button variant="accent" size="sm" onClick={downloadHD} disabled={!selected || downloading} loading={downloading}>
              <Download className="h-3.5 w-3.5" />{" "}{tt("Télécharger HD")}</Button>
          </div>
        </div>
      </header>

      {/* ═══════ GRID 3 COLONNES ═══════ */}
      <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr_360px] gap-5">

        {/* ─────────── COL 1 : EMPLOYÉS ─────────── */}
        <aside className="panel flex flex-col min-h-[680px] animate-slide-in-l overflow-hidden">
          <div className="p-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="flex items-center justify-between mb-2.5">
              <span className="label-micro">{tt("Employés")}</span>
              <span className="tag-accent">{filtered.length}</span>
            </div>
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-400 pointer-events-none" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={tt("Rechercher…")}
                className="ps-9"
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1 max-h-[640px]">
            {filtered.length === 0 ? (
              <div className="py-12 text-center label-micro">{tt("Aucun résultat")}</div>
            ) : (
              filtered.map((e, i) => {
                const isSel = selected?.id === e.id;
                return (
                  <button
                    key={e.id}
                    onClick={() => setSelected(e)}
                    style={{ animationDelay: `${Math.min(i * 20, 300)}ms` }}
                    className={[
                      'w-full flex items-center gap-3 px-4 py-3 text-start relative',
                      'border-b border-ink-100 last:border-b-0 transition-all duration-150 animate-fade-in',
                      isSel
                        ? 'bg-gradient-to-r from-accent-50 to-transparent'
                        : 'hover:bg-ink-50',
                    ].join(' ')}
                  >
                    {isSel && (
                      <span
                        className="absolute start-0 top-2 bottom-2 w-[3px] rounded-e-sm"
                        style={{ background: 'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)' }}
                      />
                    )}
                    <Avatar emp={e} active={isSel} />
                    <div className="min-w-0 flex-1">
                      <div className={[
                        'text-[13px] truncate',
                        isSel ? 'text-ink-900 font-semibold' : 'text-ink-800 font-medium',
                      ].join(' ')}>
                        {e.prenom} {e.nom}
                      </div>
                      <div className="text-[11px] text-ink-500 truncate">{e.poste || '—'}</div>
                    </div>
                    {isSel && (
                      <div className="h-5 w-5 rounded-full bg-accent-400 border border-accent-600 flex items-center justify-center shadow-flat shrink-0">
                        <Check className="h-3 w-3 text-ink-900" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ─────────── COL 2 : APERÇU WYSIWYG ─────────── */}
        <section className="panel flex flex-col animate-slide-up overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="min-w-0">
              <div className="label-micro flex items-center gap-1.5">
                <span className="marker-dot !m-0 !h-2 !w-2" />{tt("Aperçu")}</div>
              <div className="font-display text-xl text-ink-900 truncate mt-0.5">
                {selected ? `${selected.prenom || ''} ${selected.nom || ''}`.trim() : tt("Aucun employé")}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <ZoomButton icon={ZoomOut} onClick={() => setZoom((z) => Math.max(50, z - 25))} />
              <div className="px-2.5 py-1 rounded border border-ink-200 bg-white shadow-flat min-w-[3.5rem] text-center">
                <span className="text-[11px] font-mono font-semibold tabular-nums text-ink-800">{zoom}%</span>
              </div>
              <ZoomButton icon={ZoomIn} onClick={() => setZoom((z) => Math.min(200, z + 25))} />
              <span className="mx-2 h-6 w-px bg-ink-200" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  cacheRef.current.delete(sig(selected?.id || null, cfg));
                  setSelected((s: any) => s ? { ...s } : s);
                }}
                disabled={!selected || rendering}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rendering ? 'animate-spin' : ''}`} />{" "}{tt("Re-rendre")}</Button>
            </div>
          </div>

          {/* Canvas */}
          <div className="relative flex-1 min-h-[600px] overflow-auto">
            {/* Fond papier crème + grille */}
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, #FBFAF3 0%, #F4F2E6 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(15,14,10,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(15,14,10,0.06) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
            {/* halos jaunes coins */}
            <div
              className="absolute top-0 start-0 h-64 w-64 pointer-events-none"
              style={{ background: 'radial-gradient(circle at top left, rgba(245,197,24,0.15) 0%, transparent 60%)' }}
            />
            <div
              className="absolute bottom-0 end-0 h-64 w-64 pointer-events-none"
              style={{ background: 'radial-gradient(circle at bottom right, rgba(245,197,24,0.10) 0%, transparent 60%)' }}
            />

            <div className="relative z-10 min-h-full flex items-center justify-center p-8">
              {!selected ? (
                <EmptyState
                  icon={IdCard}
                  title={tt("Sélectionnez un employé")}
                  description={tt("Choisissez un employé à gauche pour démarrer la personnalisation.")}
                />
              ) : !preview ? (
                <LoadingBlock label={tt("Préparation du rendu…")} />
              ) : (
                <div
                  className="relative transition-transform duration-200 ease-out animate-fade-in"
                  style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center center' }}
                >
                  {/* socle ombre projetée */}
                  <div
                    className="absolute -inset-2 rounded-md pointer-events-none -z-10 blur-xl"
                    style={{ background: 'rgba(15,14,10,0.12)' }}
                  />
                  <img
                    src={`data:image/png;base64,${preview}`}
                    alt={tt("Aperçu badge")}
                    className="block max-w-none rounded-sm border border-ink-300 bg-white"
                    style={{
                      boxShadow:
                        '0 1px 0 0 rgba(255,255,255,0.8) inset, 0 2px 4px -1px rgba(15,14,10,0.1), 0 12px 32px -6px rgba(15,14,10,0.18)',
                    }}
                    draggable={false}
                  />
                  {/* marqueur jaune sous le badge */}
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-[3px] w-20 rounded-full"
                    style={{ background: 'linear-gradient(90deg, transparent 0%, #F5C518 50%, transparent 100%)' }}
                  />

                  {rendering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[2px] rounded-sm animate-fade-in">
                      <span className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-accent-300 rounded-full text-[11px] font-semibold text-ink-800 shadow-raise">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-600" />{tt("Rendu en cours…")}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 py-2.5 border-t border-ink-200 flex items-center justify-between text-[11px] text-ink-600 bg-ink-50/60">
            <span className="font-medium">
              <span className="text-accent-700 font-semibold">{cfg.template}</span> · {cfg.size} ·{' '}
              <span className="font-mono">{cfg.font_family} {cfg.font_size}px</span>
            </span>
            <span className="font-mono font-semibold text-ink-500">{tt("PNG · PIL · HD ×2")}</span>
          </div>
        </section>

        {/* ─────────── COL 3 : PERSONNALISATION ─────────── */}
        <aside className="panel flex flex-col min-h-[680px] max-h-[860px] overflow-hidden animate-slide-up">
          <div className="px-5 py-4 border-b border-ink-200 sticky top-0 bg-gradient-to-b from-white to-ink-50/40 z-10 backdrop-blur">
            <div className="label-micro flex items-center justify-between mb-1">
              <span>{tt("Personnalisation")}</span>
              <SyncBadge dirty={dirty} saving={saving} compact />
            </div>
            <div className="font-display text-xl text-ink-900 flex items-center gap-2">
              <div className="h-7 w-7 rounded-md flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                  boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.6), 0 1px 0 0 rgba(184,136,0,0.4)',
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-ink-900" strokeWidth={2.4} />
              </div>{tt("Designer")}</div>
          </div>

          <div className="overflow-y-auto flex-1">
            <Section icon={Layout} title={tt("Template")}>
              <div className="grid grid-cols-3 gap-2">
                {(['Corporate', 'Modern', 'Minimal'] as Template[]).map((t) => {
                  const active = cfg.template === t;
                  return (
                    <button
                      key={t}
                      onClick={() => applyTemplate(t)}
                      className={[
                        'group relative flex flex-col items-start gap-1.5 p-2.5 rounded-md border text-start transition-all duration-150',
                        active
                          ? 'border-accent-500 shadow-glow-y'
                          : 'border-ink-200 bg-white hover:border-ink-300 hover:-translate-y-0.5 hover:shadow-flat',
                      ].join(' ')}
                      style={active ? { background: 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' } : undefined}
                    >
                      <span
                        className="block h-3 w-full rounded-sm shadow-flat"
                        style={{ background: `linear-gradient(90deg, ${TEMPLATES[t].accent} 0%, ${TEMPLATES[t].accent}cc 100%)` }}
                      />
                      <span className="text-[12px] font-semibold text-ink-900">{t}</span>
                      <span className="text-[10px] text-ink-500 leading-tight">{TEMPLATES[t].desc}</span>
                      {active && (
                        <Check className="absolute top-1.5 end-1.5 h-3 w-3 text-accent-700" strokeWidth={3} />
                      )}
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section icon={Layout} title={tt("Format")}>
              <select
                className="input-base"
                value={cfg.size}
                onChange={(e) => setCfg((c) => ({ ...c, size: e.target.value }))}
              >
                {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="mt-3">
                <FieldRow label={tt("Coins arrondis")} value={`${cfg.corner_r}px`}>
                  <Slider min={0} max={32} value={cfg.corner_r} onChange={(v) => setCfg((c) => ({ ...c, corner_r: v }))} />
                </FieldRow>
              </div>
            </Section>

            <Section icon={Palette} title={tt("Palettes")}>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => applyPreset(p)}
                    className="group flex flex-col items-start gap-1.5 p-2 rounded-md border border-ink-200 hover:border-accent-400 bg-white hover:shadow-flat hover:-translate-y-0.5 transition-all duration-150 text-start"
                  >
                    <div className="flex gap-1">
                      <Swatch c={p.accent} />
                      <Swatch c={p.text} />
                      <Swatch c={p.sec} />
                    </div>
                    <span className="text-[10px] text-ink-800 font-semibold leading-none">{p.name}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section icon={Palette} title={tt("Couleurs")}>
              <ColorRow label={tt("Accent")}      value={cfg.accent}     onChange={(v) => setCfg((c) => ({ ...c, accent: v }))} />
              <ColorRow label={tt("Fond")}        value={cfg.bg_color}   onChange={(v) => setCfg((c) => ({ ...c, bg_color: v }))} />
              <ColorRow label={tt("Texte")}       value={cfg.text_color} onChange={(v) => setCfg((c) => ({ ...c, text_color: v }))} />
              <ColorRow label={tt("Secondaire")}  value={cfg.sec_color}  onChange={(v) => setCfg((c) => ({ ...c, sec_color: v }))} />
            </Section>

            <Section icon={Type} title={tt("Typographie")}>
              <FieldRow label={tt("Famille")}>
                <select
                  className="input-base"
                  value={cfg.font_family}
                  onChange={(e) => setCfg((c) => ({ ...c, font_family: e.target.value }))}
                >
                  {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </FieldRow>
              <FieldRow label={tt("Taille")} value={`${cfg.font_size}px`}>
                <Slider min={9} max={24} value={cfg.font_size} onChange={(v) => setCfg((c) => ({ ...c, font_size: v }))} />
              </FieldRow>
            </Section>

            <Section icon={Settings2} title={tt("Contenu affiché")}>
              <Toggle label={tt("Nom")}          value={cfg.show_name}    onChange={(v) => setCfg((c) => ({ ...c, show_name: v }))} />
              <Toggle label={tt("Poste")}        value={cfg.show_title}   onChange={(v) => setCfg((c) => ({ ...c, show_title: v }))} />
              <Toggle label={tt("Entreprise")}   value={cfg.show_company} onChange={(v) => setCfg((c) => ({ ...c, show_company: v }))} />
              <Toggle label={tt("Département")}  value={cfg.show_dept}    onChange={(v) => setCfg((c) => ({ ...c, show_dept: v }))} />
              <Toggle label={tt("Email")}        value={cfg.show_email}   onChange={(v) => setCfg((c) => ({ ...c, show_email: v }))} />
              <Toggle label={tt("Téléphone")}    value={cfg.show_phone}   onChange={(v) => setCfg((c) => ({ ...c, show_phone: v }))} />
              <Toggle label={tt("Matricule")}    value={cfg.show_id}      onChange={(v) => setCfg((c) => ({ ...c, show_id: v }))} />
              <Toggle label={tt("QR Code")}      value={cfg.show_qr}      onChange={(v) => setCfg((c) => ({ ...c, show_qr: v }))} icon={QrCode} />
            </Section>

            <Section icon={ImageIcon} title={tt("Médias")}>
              <UploadRow
                label={tt("Logo entreprise")}
                currentB64={cfg.logo_b64 || undefined}
                onUpload={uploadLogo}
                onClear={() => setCfg((c) => ({ ...c, logo_b64: null }))}
              />
              <UploadRow
                label={tt("Image de fond")}
                currentB64={cfg.bg_img_b64 || undefined}
                onUpload={uploadBg}
                onClear={() => setCfg((c) => ({ ...c, bg_img_b64: null }))}
              />
              {cfg.bg_img_b64 && (
                <FieldRow label={tt("Opacité fond")} value={`${cfg.bg_opacity}%`}>
                  <Slider min={0} max={100} value={cfg.bg_opacity} onChange={(v) => setCfg((c) => ({ ...c, bg_opacity: v }))} />
                </FieldRow>
              )}
            </Section>
          </div>

          <div className="p-4 border-t border-ink-200 bg-gradient-to-b from-ink-50/40 to-ink-100/60 space-y-2 shrink-0">
            <Button
              variant={dirty ? 'accent' : 'outline'}
              className="w-full"
              onClick={saveConfigDB}
              disabled={!dirty || saving}
              loading={saving}
            >
              <Save className="h-3.5 w-3.5" />
              {dirty ? tt("Sauvegarder la config") : tt("À jour")}
            </Button>
            <Button
              variant="primary"
              className="w-full"
              onClick={downloadHD}
              disabled={!selected || downloading}
              loading={downloading}
            >
              <Download className="h-3.5 w-3.5" />{" "}{tt("Exporter le PNG HD")}</Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ════════════════════════════════════════════════════════════════════════ */

function SyncBadge({ dirty, saving, compact = false }: { dirty: boolean; saving: boolean; compact?: boolean }) {
  if (saving) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent-50 border border-accent-300 text-accent-700 normal-case tracking-normal">
        <Loader2 className="h-3 w-3 animate-spin" />
        {compact ? '' : tt("Sauvegarde…")}
      </span>
    );
  }
  if (dirty) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 border border-red-200 text-red-700 normal-case tracking-normal">
        <CloudOff className="h-3 w-3" />
        {compact ? '' : tt("Modifié")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 normal-case tracking-normal">
      <CloudCheck className="h-3 w-3" />
      {compact ? '' : tt("Synchro")}
    </span>
  );
}

function Section({
  icon: Icon, title, children,
}: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-4 border-b border-ink-100 last:border-b-0">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-5 w-5 rounded flex items-center justify-center bg-accent-50 border border-accent-200">
          <Icon className="h-3 w-3 text-accent-700" strokeWidth={2.4} />
        </div>
        <span className="label-micro">{title}</span>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function FieldRow({
  label, value, children,
}: { label: string; value?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] text-ink-700 font-semibold">{label}</span>
        {value && (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold text-accent-700 bg-accent-50 border border-accent-200 rounded tabular-nums">
            {value}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function ColorRow({
  label, value, onChange,
}: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-md border border-ink-200 bg-white hover:border-ink-300 transition-colors">
      <label className="relative cursor-pointer shrink-0">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        />
        <span
          className="block h-8 w-8 rounded border border-ink-300"
          style={{
            background: value,
            boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.3), 0 1px 0 0 rgba(15,14,10,0.15)',
          }}
        />
      </label>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] text-ink-800 font-semibold">{label}</div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-[11px] font-mono text-ink-600 outline-none uppercase tracking-wider"
          spellCheck={false}
        />
      </div>
    </div>
  );
}

function Slider({
  min, max, value, onChange, step = 1,
}: { min: number; max: number; value: number; onChange: (v: number) => void; step?: number }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="relative h-5 flex items-center">
      <div
        className="absolute inset-x-0 h-1.5 rounded-full bg-ink-150 shadow-press"
      />
      <div
        className="absolute h-1.5 rounded-full pointer-events-none"
        style={{
          width: `${pct}%`,
          background: 'linear-gradient(90deg, #FFD43B 0%, #E0AE00 100%)',
          boxShadow: '0 0 0 1px rgba(184,136,0,0.3)',
        }}
      />
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="relative w-full appearance-none bg-transparent cursor-pointer
                   [&::-webkit-slider-thumb]:appearance-none
                   [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4
                   [&::-webkit-slider-thumb]:rounded-full
                   [&::-webkit-slider-thumb]:bg-white
                   [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-accent-600
                   [&::-webkit-slider-thumb]:shadow-raise
                   [&::-webkit-slider-thumb]:transition-transform
                   [&::-webkit-slider-thumb]:hover:scale-110
                   [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4
                   [&::-moz-range-thumb]:rounded-full
                   [&::-moz-range-thumb]:bg-white
                   [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-accent-600
                   [&::-moz-range-thumb]:cursor-pointer"
      />
    </div>
  );
}

function Toggle({
  label, value, onChange, icon: Icon,
}: { label: string; value: boolean; onChange: (v: boolean) => void; icon?: any }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="w-full flex items-center justify-between py-1.5 px-2 -mx-2 rounded hover:bg-ink-50 group transition-colors"
    >
      <span className="inline-flex items-center gap-2 text-[12px] text-ink-800 font-medium">
        {Icon ? <Icon className="h-3.5 w-3.5 text-ink-500 group-hover:text-accent-700 transition-colors" /> : null}
        {label}
      </span>
      <span
        className={[
          'relative inline-block h-[20px] w-9 rounded-full transition-all duration-200',
          value
            ? 'shadow-[inset_0_1px_2px_rgba(184,136,0,0.4),0_0_0_1px_#B88800]'
            : 'shadow-press',
        ].join(' ')}
        style={
          value
            ? { background: 'linear-gradient(180deg, #FFD43B 0%, #E0AE00 100%)' }
            : { background: '#D9D6C6' }
        }
      >
        <span
          className={[
            'absolute top-[2px] h-[16px] w-[16px] rounded-full bg-white transition-all duration-200',
            value ? 'start-[20px]' : 'start-[2px]',
          ].join(' ')}
          style={{ boxShadow: '0 1px 2px rgba(15,14,10,0.3), inset 0 1px 0 rgba(255,255,255,0.8)' }}
        />
      </span>
    </button>
  );
}

function UploadRow({
  label, currentB64, onUpload, onClear,
}: {
  label: string;
  currentB64?: string;
  onUpload: (f?: File | null) => void;
  onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <div className="text-[11px] text-ink-800 font-semibold mb-1.5">{label}</div>
      <div className="flex items-center gap-2">
        <div className={[
          'h-14 w-14 shrink-0 rounded-md flex items-center justify-center overflow-hidden border transition-all',
          currentB64 ? 'bg-white border-accent-300 shadow-flat' : 'bg-ink-100/60 border-ink-200 border-dashed',
        ].join(' ')}>
          {currentB64 ? (
            <img src={`data:image/png;base64,${currentB64}`} className="max-h-full max-w-full object-contain" />
          ) : (
            <ImageIcon className="h-4 w-4 text-ink-400" />
          )}
        </div>
        <div className="flex-1 flex flex-col gap-1.5">
          <input
            ref={ref}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { onUpload(e.target.files?.[0]); if (ref.current) ref.current.value = ''; }}
          />
          <Button variant="outline" size="sm" onClick={() => ref.current?.click()} className="w-full">
            <Upload className="h-3 w-3" />
            {currentB64 ? tt("Remplacer") : tt("Téléverser")}
          </Button>
          {currentB64 && (
            <button
              onClick={onClear}
              className="inline-flex items-center gap-1 text-[10px] text-ink-500 hover:text-danger font-medium transition-colors"
            >
              <Trash2 className="h-3 w-3" />{tt("Retirer")}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function Swatch({ c }: { c: string }) {
  return (
    <span
      className="block h-3.5 w-3.5 rounded-sm"
      style={{
        background: c,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 0 0 1px rgba(15,14,10,0.15)',
      }}
    />
  );
}

function ZoomButton({ icon: Icon, onClick }: { icon: any; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-ink-300 bg-white hover:bg-accent-50 hover:border-accent-400 text-ink-700 hover:text-accent-700 shadow-flat hover:shadow-raise transition-all duration-150 active:translate-y-px"
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
    </button>
  );
}

function Avatar({ emp, active = false }: { emp: any; active?: boolean }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className={[
          'h-10 w-10 object-cover rounded-md border transition-all',
          active ? 'border-accent-500 shadow-glow-y' : 'border-ink-200 shadow-flat',
        ].join(' ')}
      />
    );
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase();
  return (
    <div
      className={[
        'h-10 w-10 rounded-md flex items-center justify-center text-[12px] font-mono font-bold transition-all',
        active ? 'text-ink-900 shadow-glow-y' : 'text-ink-700 shadow-flat',
      ].join(' ')}
      style={
        active
          ? { background: 'linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)', border: '1px solid #F5C518' }
          : { background: '#EEEDE3', border: '1px solid #D9D6C6' }
      }
    >
      {init}
    </div>
  );
}