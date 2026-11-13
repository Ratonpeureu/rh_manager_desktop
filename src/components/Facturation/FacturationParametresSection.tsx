import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { motion } from 'framer-motion';
import { Settings2, Palette, Image as ImageIcon, Upload, Trash2, Type as TypeIcon, ListChecks, QrCode, FileText, Sparkles, Hash, Plus, X, Save, RotateCcw, CheckCircle2, ToggleLeft, ToggleRight, BadgeInfo, SlidersHorizontal, ZoomIn, ZoomOut, RefreshCw, Printer, CloudOff, CloudCheck, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { facturationGetConfig, facturationUpdateConfig, facturationResetConfig, facturationConfigOptions, ConfigFacturation, ConfigFacturationOptions, ChampEnteteCustom, QrChamp } from '@/lib/api_routes/facturation_api';
import { Button } from '@/components/ui/Button';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════════════
   CLASSES CHAMPS — identiques au reste du module Facturation
   ════════════════════════════════════════════════════════════════════════ */
const inputCls = 'w-full h-9 rounded-md border border-ink-200 bg-white px-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400';
/* Libellés d'affichage des champs QR (présentation pure des valeurs backend). */
const QR_LABELS: Record<string, string> = {
  numero: 'Numéro',
  date: 'Date',
  ttc: 'Montant TTC',
  ht: 'Montant HT',
  tva: 'TVA',
  ninea: 'NINEA',
  hash: "Hash d'intégrité",
  statut: 'Statut'
};
/* ────────────────────────────────────────────────────────────────────────
   APERÇU — DONNÉES DE DÉMONSTRATION (présentation uniquement)
   Ces valeurs ne sont JAMAIS envoyées au backend : elles servent seulement
   à alimenter le template d'aperçu, exactement comme un employé sélectionné
   alimente l'aperçu du badge. La forme reproduit ce que renvoie get_facture
   / le profil entreprise côté backend.
   ──────────────────────────────────────────────────────────────────────── */
const APERCU_ENTREPRISE = {
  nom: 'Votre Entreprise SARL',
  adresse: '12 Avenue Léopold Sédar Senghor, Dakar',
  telephone: '+221 33 800 00 00',
  email_contact: 'contact@entreprise.sn',
  site_web: 'www.entreprise.sn',
  rh_email: 'SN-001234567'
};
const APERCU_FACTURE = {
  type_document: 'FAC',
  numero: 'FAC-2026-06-001',
  date_emission: '2026-06-13',
  date_echeance: '2026-07-13',
  statut: 'validee',
  date_validation: '2026-06-13 10:42',
  hash_integrite: '9f2c4a7b8e1d6035af92c4d1e8b7a609f2c4a7b8e1d6035af92c4d1e8b7a6090',
  qr_data_b64: null as string | null,
  type_document_ohada_libelle: 'Facture de vente',
  notes: '',
  tiers: {
    nom: 'Client Démo SA',
    raison_sociale: 'Client Démonstration Société Anonyme',
    adresse: '45 Rue de la Corniche, Dakar',
    ninea: 'SN-007654321',
    compte_tiers: '4110001'
  },
  total_ht: 1000000,
  total_tva: 180000,
  total_ttc: 1180000,
  conditions_paiement: '' as string | null,
  sens: 'vente' as 'vente' | 'achat',
  numero_fournisseur: '' as string,
  montant_paye: 0,
  lignes: [{
    description: tt("Prestation de conseil — phase 1"),
    quantite: 1,
    prix_unitaire_ht: 600000,
    taux_tva: 18,
    montant_ht: 600000,
    montant_ttc: 708000
  }, {
    description: tt("Développement applicatif (forfait)"),
    quantite: 1,
    prix_unitaire_ht: 400000,
    taux_tva: 18,
    montant_ht: 400000,
    montant_ttc: 472000
  }]
};
/* ── Helpers de formatage : miroirs exacts des f-strings Python du backend ── */
function fmtThousands(n: number): string {
  // équivalent Python {:,.0f}
  return Math.round(n).toLocaleString('en-US', {
    maximumFractionDigits: 0
  });
}
function fmtQte(n: number): string {
  // équivalent Python {:.2f}
  return n.toFixed(2);
}
function fmtTva(n: number): string {
  // équivalent Python {:.0f}
  return String(Math.round(n));
}
function esc(s: any): string {
  return String(s ?? '');
}
/* ────────────────────────────────────────────────────────────────────────
   genererHtmlFacture — REPRODUCTION FIDÈLE de generer_html_facture (backend).
   Même structure, mêmes conditions, mêmes styles, mêmes formats.
   Pilotée par la config en cours d'édition pour l'aperçu temps réel + HD.
   ──────────────────────────────────────────────────────────────────────── */
function logoSrc(b64: string | null): string | null {
  if (!b64) return null;
  if (b64.startsWith('http') || b64.startsWith('data:')) return b64;
  return `data:image/*;base64,${b64}`;
}


function genererHtmlFacture(
  facture: typeof APERCU_FACTURE,
  entreprise: typeof APERCU_ENTREPRISE,
  config: EditableConfig
): string {
  const couleur_primaire = config.couleur_primaire || '#1B3A6B';
  const couleur_secondaire = config.couleur_secondaire || '#2E5FA3';
  const police = config.police || 'Arial';
  const afficher_logo = config.afficher_logo;
  const logo_b64 = config.logo_b64;

  let lignes_html = '';
  for (const l of facture.lignes) {
    lignes_html += `
        <tr>
            <td>${esc(l.description)}</td>
            <td class="num">${fmtQte(l.quantite)}</td>
            <td class="num">${fmtThousands(l.prix_unitaire_ht)}</td>
            <td class="num">${fmtTva(l.taux_tva)}%</td>
            <td class="num">${fmtThousands(l.montant_ht)}</td>
            <td class="num">${fmtThousands(l.montant_ttc)}</td>
        </tr>`;
  }

  const tiers = facture.tiers || ({} as typeof APERCU_FACTURE.tiers);
  const achat = (facture as any).sens === 'achat';
  const avoir = facture.type_document === 'AVO' || facture.type_document === 'AVF';
  const type_label = achat ? (avoir ? 'AVOIR SUR ACHAT' : "FACTURE D'ACHAT") : avoir ? 'AVOIR' : 'FACTURE';
  const paye = Number((facture as any).montant_paye || 0);
  const lignes_reglement = paye > 0
    ? `<tr><td>${achat ? 'Déjà réglé' : 'Déjà encaissé'}</td><td class="num">${fmtThousands(paye)} FCFA</td></tr>
       <tr><td><b>Reste à payer</b></td><td class="num"><b>${fmtThousands(facture.total_ttc - paye)} FCFA</b></td></tr>` : '';

  const qrLogo = logoSrc(facture.qr_data_b64);
  const qr_img = facture.qr_data_b64
    ? `<img src="${facture.qr_data_b64.startsWith('data:') ? facture.qr_data_b64 : `data:image/png;base64,${facture.qr_data_b64}`}" class="qr"/>`
    : '';
  const logoResolved = logoSrc(logo_b64 ?? null);
  const logo_img =
    afficher_logo && logoResolved ? `<img src="${logoResolved}" class="logo"/>` : '';

  // Bloc en-tête entreprise
  let bloc_entreprise = `<strong>${esc(entreprise.nom)}</strong><br>`;
  if (config.afficher_adresse_entreprise) bloc_entreprise += `${esc(entreprise.adresse)}<br>`;
  if (config.afficher_telephone_entreprise) bloc_entreprise += `${esc(entreprise.telephone)}<br>`;
  if (config.afficher_email_entreprise) bloc_entreprise += `${esc(entreprise.email_contact)}<br>`;
  if (config.afficher_site_web && entreprise.site_web) bloc_entreprise += `${esc(entreprise.site_web)}<br>`;
  for (const champ of config.champs_entete_personnalises || []) {
    const label = champ.label || '';
    const valeur = champ.valeur || '';
    if (label && valeur) bloc_entreprise += `${esc(label)} : ${esc(valeur)}<br>`;
  }

  // Pied de page
  let pied_html = '';
  if (config.mentions_legales) pied_html += `<p class="mentions">${esc(config.mentions_legales)}</p>`;
  if (config.pied_de_page_libre) pied_html += `<p class="mentions">${esc(config.pied_de_page_libre)}</p>`;

  const type_ohada = facture.type_document_ohada_libelle;
  const sous_titre_ohada = type_ohada ? `<div class="sous-titre">${esc(type_ohada)}</div>` : '';

  return `
  <html>
    <head><meta charset="utf-8"><style>
      body {
        font-family: ${police}, sans-serif;
        font-size: 10pt;
        color: #1a1a1a;
        margin: 2cm;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 3px solid ${couleur_primaire};
        padding-bottom: 16px;
      }
      .titre {
        font-size: 22pt;
        font-weight: bold;
        color: ${couleur_primaire};
        letter-spacing: 2px;
      }
      .sous-titre {
        font-size: 10pt;
        color: ${couleur_secondaire};
        font-weight: bold;
        margin-top: 2px;
      }
      .num-facture { font-size: 12pt; color: #555; margin-top: 4px; }
      .logo { max-height: 60px; max-width: 180px; margin-bottom: 8px; }
      .infos { display: flex; justify-content: space-between; margin: 24px 0; }
      .bloc { width: 45%; }
      .bloc h4 { color: ${couleur_primaire}; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th { background: ${couleur_primaire}; color: white; padding: 8px; font-size: 9pt; text-align: left; }
      td { padding: 6px 8px; border-bottom: 1px solid #eee; font-size: 9pt; }
      .num { text-align: right; }
      .totaux { margin-top: 16px; width: 300px; margin-left: auto; }
      .totaux td { padding: 4px 8px; }
      .totaux .ttc {
        font-weight: bold;
        font-size: 12pt;
        background: ${couleur_primaire};
        color: white;
      }
      .footer { margin-top: 40px; display: flex; justify-content: space-between; align-items: flex-end; }
      .qr { width: 90px; height: 90px; }
      .hash { font-size: 7pt; color: #999; font-family: monospace; }
      .mentions { font-size: 7.5pt; color: #777; margin-top: 4px; }
    </style></head>
    <body>
      <div class="header">
        <div>
          ${logo_img}
          <div class="titre">${type_label}</div>
          ${sous_titre_ohada}
          <div class="num-facture">N° ${esc(facture.numero) || 'BROUILLON'}</div>
        </div>
        <div style="text-align:right">
          ${bloc_entreprise}
        </div>
      </div>
      <div class="infos">
        <div class="bloc">
          <h4>${achat ? 'Fournisseur' : 'Facturé à'}</h4>
          <strong>${esc(tiers.nom)}</strong><br>
          ${esc(tiers.raison_sociale)}<br>
          ${esc(tiers.adresse)}<br>
          NINEA: ${esc(tiers.ninea) || '-'}<br>
          Compte: ${esc(tiers.compte_tiers)}
        </div>
        <div class="bloc" style="text-align:right">
          <h4>Détails</h4>
          ${achat ? `Réf. fournisseur : ${esc((facture as any).numero_fournisseur) || '-'}<br>` : ''}
          Date d’émission : ${esc(facture.date_emission)}<br>
          Date d’échéance : ${esc(facture.date_echeance) || '-'}<br>
          Statut : ${esc(facture.statut).toUpperCase()}<br>
          ${facture.conditions_paiement ? `Conditions : ${esc(facture.conditions_paiement)}` : ''}
        </div>
      </div>
      <table>
        <tr><th>Description</th><th>Qté</th><th>PU HT</th><th>TVA</th><th>Total HT</th><th>Total TTC</th></tr>
        ${lignes_html}
      </table>
      <table class="totaux">
        <tr><td>Total HT</td><td class="num">${fmtThousands(facture.total_ht)} FCFA</td></tr>
        <tr><td>Total TVA</td><td class="num">${fmtThousands(facture.total_tva)} FCFA</td></tr>
        <tr class="ttc"><td>TOTAL TTC</td><td class="num">${fmtThousands(facture.total_ttc)} FCFA</td></tr>
      </table>
      ${facture.notes ? `<p>${esc(facture.notes)}</p>` : ''}
      <div class="footer">
        <div class="hash">
          Hash d’intégrité : ${esc(facture.hash_integrite).slice(0, 32)}...<br>
          Document généré le ${esc(facture.date_validation)}
        </div>
        ${qr_img}
      </div>
      ${pied_html}
    </body>
  </html>
  `;
}

/* Lecture d'un fichier image → base64 (encodage pour alimenter logo_b64). */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error(tt("Lecture échouée")));
    reader.readAsDataURL(file);
  });
}
/* Sous-ensemble éditable de la configuration (sans entreprise_id / existe / updated_at). */
type EditableConfig = Omit<ConfigFacturation, 'entreprise_id' | 'existe' | 'updated_at'>;
function toEditable(c: ConfigFacturation): EditableConfig {
  const {
    entreprise_id,
    existe,
    updated_at,
    ...rest
  } = c;
  return rest;
}
/* ════════════════════════════════════════════════════════════════════════
   SECTION
   ════════════════════════════════════════════════════════════════════════ */
export function FacturationParametresSection() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [config, setConfig] = useState<EditableConfig | null>(null);
  const [savedSig, setSavedSig] = useState<string>('');
  const [existe, setExiste] = useState<boolean>(false);
  const [options, setOptions] = useState<ConfigFacturationOptions | null>(null);
  const [zoom, setZoom] = useState(85);
  const currentSig = useMemo(() => config ? JSON.stringify(config) : '', [config]);
  const dirty = !!config && currentSig !== savedSig;
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, opts] = await Promise.allSettled([facturationGetConfig(), facturationConfigOptions()]);
      if (cfg.status === 'fulfilled') {
        const editable = toEditable(cfg.value);
        setConfig(editable);
        setSavedSig(JSON.stringify(editable));
        setExiste(cfg.value.existe);
      } else {
        toast.error(tt("Erreur de chargement de la configuration"));
        setConfig(null);
      }
      setOptions(opts.status === 'fulfilled' ? opts.value : null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const patch = (p: Partial<EditableConfig>) => setConfig(prev => prev ? {
    ...prev,
    ...p
  } : prev);
  /* ── Champs d'en-tête personnalisés ──────────────────────────────── */
  const addChamp = () => setConfig(prev => prev ? {
    ...prev,
    champs_entete_personnalises: [...prev.champs_entete_personnalises, {
      label: '',
      valeur: ''
    }]
  } : prev);
  const updateChamp = (i: number, p: Partial<ChampEnteteCustom>) => setConfig(prev => prev ? {
    ...prev,
    champs_entete_personnalises: prev.champs_entete_personnalises.map((c, idx) => idx === i ? {
      ...c,
      ...p
    } : c)
  } : prev);
  const removeChamp = (i: number) => setConfig(prev => prev ? {
    ...prev,
    champs_entete_personnalises: prev.champs_entete_personnalises.filter((_, idx) => idx !== i)
  } : prev);
  /* ── Champs QR ───────────────────────────────────────────────────── */
  const toggleQrChamp = (champ: QrChamp) => setConfig(prev => {
    if (!prev) return prev;
    const has = prev.qr_champs.includes(champ);
    return {
      ...prev,
      qr_champs: has ? prev.qr_champs.filter(c => c !== champ) : [...prev.qr_champs, champ]
    };
  });
  /* ── Logo ────────────────────────────────────────────────────────── */
  const onPickLogo = async (file: File | null) => {
    if (!file) return;
    setLogoBusy(true);
    try {
      const b64 = await fileToBase64(file);
      patch({
        logo_b64: b64
      });
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de lecture de l'image"));
    } finally {
      setLogoBusy(false);
    }
  };
  const removeLogo = () => patch({
    logo_b64: null
  });
  /* ── Enregistrer / Réinitialiser ─────────────────────────────────── */
  const handleSave = useCallback(async () => {
    if (!config || saving) return;
    setSaving(true);
    try {
      const updated = await facturationUpdateConfig(config);
      const editable = toEditable(updated);
      setConfig(editable);
      setSavedSig(JSON.stringify(editable));
      setExiste(updated.existe);
      toast.success(tt("Configuration enregistrée"));
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur enregistrement"));
    } finally {
      setSaving(false);
    }
  }, [config, saving]);
  const handleReset = async () => {
    if (!confirm(tt("Réinitialiser la configuration aux valeurs par défaut ?"))) return;
    setResetting(true);
    try {
      const reset = await facturationResetConfig();
      const editable = toEditable(reset);
      setConfig(editable);
      setSavedSig(JSON.stringify(editable));
      setExiste(reset.existe);
      toast.success(tt("Configuration réinitialisée"));
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur réinitialisation"));
    } finally {
      setResetting(false);
    }
  };
  /* ── Aperçu : HTML reproduit (identique au template backend) ─────── */
  

  const [sensApercu, setSensApercu] = useState<'vente' | 'achat'>('vente');
  const apercuFacture = useMemo(() => {
    const base = { ...APERCU_FACTURE, conditions_paiement: config?.conditions_paiement_defaut || '' };
    return sensApercu === 'achat'
      ? { ...base, sens: 'achat' as const, type_document: 'FAF', numero: 'FAF-2026-06-001', numero_fournisseur: 'FA-2026-0412', montant_paye: 300000, qr_data_b64: null, statut: 'partiellement_payee' }
      : base;
  }, [config, sensApercu]);

  const apercuHtml = useMemo(() => config ? genererHtmlFacture(apercuFacture, APERCU_ENTREPRISE, config) : '', [apercuFacture, config]);
  /* ── Export HD : ouvre le MÊME HTML et déclenche l'impression PDF ── */
  const exporterApercuHD = useCallback(() => {
    if (!config) return;
    const html = genererHtmlFacture(apercuFacture, APERCU_ENTREPRISE, config);
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (!w) {
      toast.error(tt("Impossible d'ouvrir l'aperçu (popups bloqués)"));
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => {
      try {
        w.print();
      } catch {
        /* l'utilisateur peut imprimer manuellement */
      }
    }, 300);
  }, [apercuFacture, config]);
  /* ── Ctrl+S + garde-fou départ avec modifications ────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty) handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dirty, handleSave]);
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
  if (loading) return <LoadingBlock label={tt("Chargement de la configuration…")} />;
  if (!config) {
    return <div className="panel flex flex-col items-center justify-center gap-3 py-16 text-ink-500">
        <Settings2 className="h-10 w-10 text-ink-300" />
        <p className="text-sm">{tt("Configuration indisponible.")}</p>
        <Button onClick={load} className="btn-outline">
          <RotateCcw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
      </div>;
  }
  const logo = logoSrc(config.logo_b64);
  const qrDisponibles = options?.qr_champs_disponibles ?? [];
  return <div className="space-y-6 animate-fade-in">
      {/* ═══════ HEADER ═══════ */}
      <header className="relative panel overflow-hidden animate-slide-up" style={{
      background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)'
    }}>
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{
        backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
        backgroundSize: '14px 14px'
      }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{
        background: 'radial-gradient(circle, rgba(245,197,24,0.45) 0%, transparent 70%)'
      }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2.5">
              <Settings2 className="h-3 w-3 text-accent-600" />
              <span>{tt("Personnalisation des factures")}</span>
              <span className="h-3 w-px bg-ink-300" />
              <SyncBadge dirty={dirty} saving={saving} />
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Éditeur de")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">style</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{
                background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)'
              }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Style PDF, mentions affichées, QR code et classification OHADA. L'aperçu reproduit exactement le rendu de la facture.")}<kbd className="ms-2 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-ink-200 rounded shadow-flat text-ink-700">
                Ctrl+S
              </kbd>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className={existe ? 'tag-accent' : 'tag'}>
              {existe ? tt("Configuration personnalisée") : tt("Valeurs par défaut")}
            </span>
          </div>
        </div>
      </header>

      {/* ═══════ GRID : CONTRÔLES + APERÇU ═══════ */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_minmax(420px,560px)] gap-6 items-start">
        {/* ─────────── COLONNE GAUCHE : CONTRÔLES ─────────── */}
        <div className="space-y-6">
          {/* ═══════ STYLE PDF ═══════ */}
          <SectionCard icon={Palette} title={tt("Style du PDF")} subtitle={tt("Couleurs, police et logo")}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldBox label={tt("Couleur primaire")}>
                <ColorField value={config.couleur_primaire} onChange={v => patch({
                couleur_primaire: v
              })} />
              </FieldBox>
              <FieldBox label={tt("Couleur secondaire")}>
                <ColorField value={config.couleur_secondaire} onChange={v => patch({
                couleur_secondaire: v
              })} />
              </FieldBox>
              <FieldBox label={tt("Police")}>
                <div className="relative">
                  <TypeIcon className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input value={config.police} onChange={e => patch({
                  police: e.target.value
                })} className={`${inputCls} ps-8`} placeholder={tt("ex: Helvetica")} />
                </div>
              </FieldBox>
            </div>

            <div className="mt-4 rounded-md border border-ink-200 bg-white p-4">
              <ToggleRow label={tt("Afficher le logo")} checked={config.afficher_logo} onChange={v => patch({
              afficher_logo: v
            })} />
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <div className="h-16 w-16 rounded-md border border-ink-200 bg-ink-50/60 flex items-center justify-center overflow-hidden shrink-0">
                  {logo ? <img src={logo} alt={tt("Logo")} className="max-h-16 max-w-16 object-contain" /> : <ImageIcon className="h-6 w-6 text-ink-300" />}
                </div>
                <label className="inline-flex items-center gap-1.5 h-9 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-700 hover:bg-ink-50 cursor-pointer transition-colors">
                  {logoBusy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                  {logo ? tt("Remplacer") : tt("Choisir un logo")}
                  <input type="file" accept="image/*" className="hidden" onChange={e => onPickLogo(e.target.files?.[0] ?? null)} />
                </label>
                {logo && <Button type="button" onClick={removeLogo} className="btn-outline">
                    <Trash2 className="h-4 w-4" />{" "}{tt("Retirer")}</Button>}
              </div>
            </div>
          </SectionCard>

          {/* ═══════ INFORMATIONS AFFICHÉES ═══════ */}
          <SectionCard icon={BadgeInfo} title={tt("Informations affichées")} subtitle={tt("Mentions de l'entreprise sur le document")}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <ToggleRow label={tt("NINEA de l'entreprise")} checked={config.afficher_ninea_entreprise} onChange={v => patch({
              afficher_ninea_entreprise: v
            })} />
              <ToggleRow label={tt("RCCM de l'entreprise")} checked={config.afficher_rccm_entreprise} onChange={v => patch({
              afficher_rccm_entreprise: v
            })} />
              <ToggleRow label={tt("Téléphone")} checked={config.afficher_telephone_entreprise} onChange={v => patch({
              afficher_telephone_entreprise: v
            })} />
              <ToggleRow label={tt("Email")} checked={config.afficher_email_entreprise} onChange={v => patch({
              afficher_email_entreprise: v
            })} />
              <ToggleRow label={tt("Site web")} checked={config.afficher_site_web} onChange={v => patch({
              afficher_site_web: v
            })} />
              <ToggleRow label={tt("Adresse")} checked={config.afficher_adresse_entreprise} onChange={v => patch({
              afficher_adresse_entreprise: v
            })} />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="label-micro">{tt("Champs d'en-tête personnalisés")}</span>
                <button type="button" onClick={addChamp} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-900">
                  <Plus className="h-3 w-3" />{" "}{tt("Ajouter un champ")}</button>
              </div>

              {config.champs_entete_personnalises.length === 0 ? <p className="text-sm text-ink-500 py-2">{tt("Aucun champ personnalisé.")}</p> : <div className="space-y-2">
                  {config.champs_entete_personnalises.map((c, i) => <div key={i} className="flex items-center gap-2">
                      <input value={c.label} onChange={e => updateChamp(i, {
                  label: e.target.value
                })} className={inputCls} placeholder={tt("Libellé (ex: Agrément)")} />
                      <input value={c.valeur} onChange={e => updateChamp(i, {
                  valeur: e.target.value
                })} className={inputCls} placeholder={tt("Valeur")} />
                      <button type="button" onClick={() => removeChamp(i)} className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-ink-400 hover:text-danger hover:bg-red-50 transition-colors" aria-label={tt("Retirer le champ")}>
                        <X className="h-4 w-4" />
                      </button>
                    </div>)}
                </div>}
            </div>
          </SectionCard>

          {/* ═══════ PIED DE PAGE ═══════ */}
          <SectionCard icon={FileText} title={tt("Pied de page")} subtitle={tt("Mentions légales et conditions")}>
            <div className="space-y-4">
              <FieldBox label={tt("Mentions légales")} full>
                <textarea value={config.mentions_legales ?? ''} onChange={e => patch({
                mentions_legales: e.target.value || null
              })} className={`${inputCls} h-auto min-h-[72px] py-2`} placeholder={tt("Mentions légales affichées en pied de page…")} />
              </FieldBox>
              <FieldBox label={tt("Pied de page libre")} full>
                <textarea value={config.pied_de_page_libre ?? ''} onChange={e => patch({
                pied_de_page_libre: e.target.value || null
              })} className={`${inputCls} h-auto min-h-[72px] py-2`} placeholder={tt("Texte libre en pied de page…")} />
              </FieldBox>
              <FieldBox label={tt("Conditions de paiement par défaut")} full>
                <input value={config.conditions_paiement_defaut ?? ''} onChange={e => patch({
                conditions_paiement_defaut: e.target.value || null
              })} className={inputCls} placeholder={tt("ex: Net 30 jours")} />
              </FieldBox>
            </div>
          </SectionCard>

          {/* ═══════ QR CODE ═══════ */}
          <SectionCard icon={QrCode} title={tt("QR code")} subtitle={tt("Données encodées dans le QR de la facture")}>
            <ToggleRow label={tt("Activer le QR code")} checked={config.qr_actif} onChange={v => patch({
            qr_actif: v
          })} />

            <div className={`mt-3 transition-opacity ${config.qr_actif ? '' : 'opacity-50 pointer-events-none'}`}>
              {qrDisponibles.length === 0 ? <p className="text-sm text-ink-500">{tt("Aucun champ disponible.")}</p> : <div className="flex flex-wrap gap-2">
                  {qrDisponibles.map(champ => {
                const active = config.qr_champs.includes(champ);
                return <button key={champ} type="button" onClick={() => toggleQrChamp(champ)} className="inline-flex items-center gap-1.5 rounded-md px-3 h-9 text-sm font-semibold transition-all border" style={{
                  background: active ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                  borderColor: active ? '#F5C518' : '#D9D6C6',
                  color: active ? '#0F0E0A' : '#494638'
                }}>
                        {active && <CheckCircle2 className="h-3.5 w-3.5 text-accent-600" />}
                        {QR_LABELS[champ] ?? champ}
                      </button>;
              })}
                </div>}
            </div>
          </SectionCard>

          {/* ═══════ CLASSIFICATION OHADA (IA) ═══════ */}
          <SectionCard icon={Sparkles} title={tt("Classification OHADA")} subtitle={tt("Détection automatique du type de document")}>
            <div className="rounded-md border p-4 flex items-start gap-3" style={{
            background: config.classification_ia_active ? 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 60%)' : '#FFFFFF',
            borderColor: config.classification_ia_active ? '#F5C518' : '#D9D6C6'
          }}>
              <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise shrink-0" style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
            }}>
                <Sparkles className="h-5 w-5" strokeWidth={2.4} />
              </div>
              <div className="flex-1 min-w-0">
                <ToggleRow label={tt("Activer la classification IA OHADA")} checked={config.classification_ia_active} onChange={v => patch({
                classification_ia_active: v
              })} />
                <p className="mt-1 text-[12px] text-ink-600">{tt("Lorsque activée, le type de document OHADA est déterminé automatiquement à la création / au scan.")}</p>
              </div>
            </div>

            {options?.types_document_ohada && options.types_document_ohada.length > 0 && <div className="mt-4">
                  <span className="label-micro flex items-center gap-1.5 mb-2">
                    <ListChecks className="h-3 w-3 text-accent-600" />{" "}{tt("Types de document OHADA reconnus")}</span>
                  <div className="flex flex-wrap gap-2">
                    {options.types_document_ohada.map(t => <span key={t.code} className="tag">
                        <span className="font-mono text-ink-500 me-1">
                          {t.code}
                        </span>
                        {t.libelle}
                      </span>)}
                  </div>
                </div>}
          </SectionCard>

          {/* ═══════ NUMÉROTATION ═══════ */}
          <SectionCard icon={Hash} title={tt("Numérotation")} subtitle={tt("Préfixes des numéros de pièces")}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldBox label={tt("Préfixe facture")}>
                <input value={config.prefixe_facture} onChange={e => patch({
                prefixe_facture: e.target.value
              })} className={`${inputCls} font-mono`} placeholder={tt("FAC")} />
              </FieldBox>
              <FieldBox label={tt("Préfixe avoir")}>
                <input value={config.prefixe_avoir} onChange={e => patch({
                prefixe_avoir: e.target.value
              })} className={`${inputCls} font-mono`} placeholder={tt("AVO")} />
              </FieldBox>
            </div>
          </SectionCard>
        </div>

        {/* ─────────── COLONNE DROITE : APERÇU WYSIWYG (sticky) ─────────── */}
        <aside className="xl:sticky xl:top-4">
          <ApercuFacture html={apercuHtml} zoom={zoom} onZoomIn={() => setZoom(z => Math.min(150, z + 10))} onZoomOut={() => setZoom(z => Math.max(50, z - 10))} onExportHD={exporterApercuHD} police={config.police} sensApercu={sensApercu} onSens={setSensApercu} />
        </aside>
      </div>

      {/* ═══════ ACTIONS (barre collante) ═══════ */}
      <div className="sticky bottom-4 z-10">
        <div className="panel p-3 flex items-center justify-between gap-3 animate-slide-up shadow-raise">
          <SyncBadge dirty={dirty} saving={saving} />
          <div className="flex items-center gap-3">
            <Button onClick={exporterApercuHD} disabled={saving || resetting} className="btn-outline">
              <Printer className="h-4 w-4" />{" "}{tt("Exporter l'aperçu (PDF)")}</Button>
            <Button onClick={handleReset} disabled={resetting || saving} className="btn-outline">
              {resetting ? <Spinner className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}{tt("Réinitialiser")}</Button>
            <Button onClick={handleSave} disabled={saving || resetting || !dirty} className="btn-accent">
              {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}
              {dirty ? tt("Enregistrer") : tt("Enregistré")}
            </Button>
          </div>
        </div>
      </div>
    </div>;
}
/* ════════════════════════════════════════════════════════════════════════
   APERÇU FACTURE — rendu via iframe (styles isolés, fidèles au PDF backend)
   ════════════════════════════════════════════════════════════════════════ */
function ApercuFacture({
  html,
  zoom,
  onZoomIn,
  onZoomOut,
  onExportHD,
  police,
  sensApercu,
  onSens
}: {
  html: string;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onExportHD: () => void;
  police: string;
  sensApercu: 'vente' | 'achat';
  onSens: (s: 'vente' | 'achat') => void;
}) {
  return <section className="panel flex flex-col overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
        <div className="min-w-0">
          <div className="label-micro flex items-center gap-1.5">
            <span className="marker-dot !m-0 !h-2 !w-2" />{tt("Aperçu · rendu fidèle au PDF")}</div>
          <div className="font-display text-xl text-ink-900 truncate mt-0.5 flex items-center gap-2">
            <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
          }}>
              <SlidersHorizontal className="h-3.5 w-3.5 text-ink-900" strokeWidth={2.4} />
            </div>{tt("Facture")}</div>
        </div>

        <div className="flex items-center gap-1.5">
          <ZoomButton icon={ZoomOut} onClick={onZoomOut} />
          <div className="px-2.5 py-1 rounded border border-ink-200 bg-white shadow-flat min-w-[3.5rem] text-center">
            <span className="text-[11px] font-mono font-semibold tabular-nums text-ink-800">
              {zoom}%
            </span>
          </div>
          <ZoomButton icon={ZoomIn} onClick={onZoomIn} />
          <span className="mx-2 h-6 w-px bg-ink-200" />
          <button onClick={onExportHD} className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-md border border-ink-300 bg-white hover:bg-accent-50 hover:border-accent-400 text-ink-700 hover:text-accent-700 shadow-flat hover:shadow-raise transition-all duration-150 text-[12px] font-semibold">
            <Printer className="h-3.5 w-3.5" />{" "}{tt("PDF")}</button>
        </div>
      </div>

      <div className="inline-flex rounded-md border border-ink-200 overflow-hidden me-2">
        {(['vente', 'achat'] as const).map((s) => (
          <button key={s} onClick={() => onSens(s)} className={`px-2.5 h-8 text-[11px] font-semibold ${sensApercu === s ? 'bg-accent-100 text-ink-900' : 'text-ink-500 hover:bg-ink-50'}`}>{s === 'vente' ? tt("Vente") : tt("Achat")}</button>))}
      </div>

      {/* Canvas papier crème + grille */}
      <div className="relative min-h-[640px] max-h-[860px] overflow-auto">
        <div className="absolute inset-0" style={{
        background: 'linear-gradient(180deg, #FBFAF3 0%, #F4F2E6 100%)'
      }} />
        <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(15,14,10,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(15,14,10,0.06) 1px, transparent 1px)',
        backgroundSize: '24px 24px'
      }} />
        <div className="absolute top-0 start-0 h-64 w-64 pointer-events-none" style={{
        background: 'radial-gradient(circle at top left, rgba(245,197,24,0.15) 0%, transparent 60%)'
      }} />
        <div className="absolute bottom-0 end-0 h-64 w-64 pointer-events-none" style={{
        background: 'radial-gradient(circle at bottom right, rgba(245,197,24,0.10) 0%, transparent 60%)'
      }} />

        <div className="relative z-10 min-h-full flex items-start justify-center p-8">
          <div className="relative transition-transform duration-200 ease-out animate-fade-in" style={{
          transform: `scale(${zoom / 100})`,
          transformOrigin: 'top center'
        }}>
            <div className="absolute -inset-2 rounded-md pointer-events-none -z-10 blur-xl" style={{
            background: 'rgba(15,14,10,0.12)'
          }} />
            <iframe title={tt("Aperçu facture")} srcDoc={html}
          // Format A4 ratio (210 × 297 mm) pour un rendu fidèle au PDF.
          className="block bg-white rounded-sm border border-ink-300" style={{
            width: '794px',
            height: '1123px',
            boxShadow: '0 1px 0 0 rgba(255,255,255,0.8) inset, 0 2px 4px -1px rgba(15,14,10,0.1), 0 12px 32px -6px rgba(15,14,10,0.18)'
          }} />
          </div>
        </div>
      </div>

      <div className="px-5 py-2.5 border-t border-ink-200 flex items-center justify-between text-[11px] text-ink-600 bg-ink-50/60">
        <span className="font-medium">{tt("Format A4 ·")}{" "}<span className="font-mono">{police}</span>
        </span>
        <span className="font-mono font-semibold text-ink-500">{tt("PDF · WeasyPrint")}</span>
      </div>
    </section>;
}







/* ════════════════════════════════════════════════════════════════════════
   COMPOSANTS UI — locaux, calqués sur le module Facturation / Badge
   ════════════════════════════════════════════════════════════════════════ */
function SyncBadge({
  dirty,
  saving
}: {
  dirty: boolean;
  saving: boolean;
}) {
  if (saving) {
    return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent-50 border border-accent-300 text-accent-700 normal-case tracking-normal">
        <Loader2 className="h-3 w-3 animate-spin" />{tt("Enregistrement…")}</span>;
  }
  if (dirty) {
    return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 border border-red-200 text-red-700 normal-case tracking-normal">
        <CloudOff className="h-3 w-3" />{tt("Modifié")}</span>;
  }
  return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 normal-case tracking-normal">
      <CloudCheck className="h-3 w-3" />{tt("Synchro")}</span>;
}
function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children
}: {
  icon: any;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return <motion.section initial={{
    opacity: 0,
    y: 8
  }} animate={{
    opacity: 1,
    y: 0
  }} transition={{
    duration: 0.25
  }} className="panel p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise" style={{
        background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
      }}>
          <Icon className="h-4 w-4" strokeWidth={2.6} />
        </div>
        <div>
          {subtitle && <div className="label-micro">{subtitle}</div>}
          <div className="font-display text-xl text-ink-900 leading-tight">
            {title}
          </div>
        </div>
      </div>
      {children}
    </motion.section>;
}
function FieldBox({
  label,
  children,
  full
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return <div className={`flex flex-col gap-1 ${full ? 'w-full' : ''}`}>
      <span className="label-micro">{label}</span>
      {children}
    </div>;
}
function ColorField({
  value,
  onChange
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return <div className="flex items-center gap-2">
      <input type="color" value={value || '#000000'} onChange={e => onChange(e.target.value)} className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-ink-200 bg-white p-1" aria-label={tt("Sélecteur de couleur")} />
      <input value={value} onChange={e => onChange(e.target.value)} className={`${inputCls} font-mono uppercase`} placeholder="#F5C518" />
    </div>;
}
function ToggleRow({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return <button type="button" onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-3 py-2 text-start group">
      <span className="text-sm font-medium text-ink-800">{label}</span>
      {checked ? <ToggleRight className="h-6 w-6 text-accent-600 shrink-0" strokeWidth={2} /> : <ToggleLeft className="h-6 w-6 text-ink-300 shrink-0 transition-colors group-hover:text-ink-400" strokeWidth={2} />}
    </button>;
}
function ZoomButton({
  icon: Icon,
  onClick
}: {
  icon: any;
  onClick: () => void;
}) {
  return <button onClick={onClick} className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-ink-300 bg-white hover:bg-accent-50 hover:border-accent-400 text-ink-700 hover:text-accent-700 shadow-flat hover:shadow-raise transition-all duration-150 active:translate-y-px">
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
    </button>;
}