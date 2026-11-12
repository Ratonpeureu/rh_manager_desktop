import { api, buildUrl, ApiError, getToken } from '@/lib/api';

export type Sens = 'vente' | 'achat';
const get = (path: string, query?: Record<string, any>) => api(path, { query, rawJson: true });
const post = (path: string, body?: any, query?: Record<string, any>) => api(path, { method: 'POST', body, query, rawJson: true });

/* ── Types ── */
export interface PlanCompte { numero: string; libelle: string }
export interface LigneEcr { compte: string; debit: number; credit: number; tiers_id?: string | null; libelle?: string }
export interface EcritureJournal {
  id: string; ecriture: string; date: string; piece: string | null; libelle: string; statut: string; source_type?: string;
  total_debit: number; total_credit: number; lignes: { compte: string; libelle: string; debit: number; credit: number; tiers_id: string | null }[];
}
export interface Journal { journal: string; du: string; au: string; ecritures: EcritureJournal[]; total_debit: number; total_credit: number }
export interface GrandLivre {
  compte: string; libelle: string; report_a_nouveau: number; total_debit: number; total_credit: number; solde_final: number;
  lignes: { date: string; ecriture: string; piece: string | null; journal: string; libelle: string; debit: number; credit: number; solde: number }[];
}
export interface BalanceLigne { compte: string; libelle: string; debit: number; credit: number; solde_debiteur: number; solde_crediteur: number }
export interface Balance { du: string | null; au: string; lignes: BalanceLigne[]; total_debit: number; total_credit: number; equilibre: boolean }
export interface CompteResultat {
  du: string; au: string; produits: Record<string, number>; charges: Record<string, number>; sig: Record<string, number>;
  resultat_net: number; taux_marge_ebe_pct: number | null;
}
export interface Bilan { au: string; actif: Record<string, number>; passif: Record<string, number>; total_actif: number; total_passif: number; equilibre: boolean; ecart: number }
export interface FluxTreso { du: string; au: string; solde_debut: number; flux: Record<string, number>; variation: number; solde_fin: number }
export interface Tva { du: string; au: string; tva_collectee: number; tva_recuperable: number; tva_a_decaisser: number; credit_de_tva: number }
export type Bucket = 'non_echu' | '0_30' | '31_60' | '61_90' | 'plus_90';
export interface BalanceAgee {
  sens: Sens; au: string; totaux: Record<Bucket | 'total', number>;
  tiers: ({ tiers_id: string; nom: string; total: number } & Record<Bucket, number>)[];
}
export interface TableauBord {
  mois: string; ca_mois: number; ca_mois_precedent: number; variation_ca_pct: number | null; charges_mois: number; resultat_mois: number;
  tresorerie: number; creances_clients: number; dettes_fournisseurs: number; dso_jours: number | null; dpo_jours: number | null;
  top_clients: { tiers_id: string; nom: string; total_ttc: number }[]; top_fournisseurs: { tiers_id: string; nom: string; total_ttc: number }[];
}
export interface PrevPoint { mois?: string; valeur: number; bas: number; haut: number; valeur_ajustee_temps_reel?: number }
export interface PrevSerie {
  historique: { mois: string; valeur: number }[]; mois_en_cours: { cumul_a_date: number; part_du_mois_ecoulee: number };
  prevision: { methode: string; fiabilite: string; smape_backtest: number | null; nb_mois_historique?: number; points: PrevPoint[] };
}
export interface PrevVA { ventes: PrevSerie; achats: PrevSerie; charges_exploitation: PrevSerie; marge_brute_previsionnelle: { mois: string; valeur: number }[] }
export interface SemaineTreso { debut: string; encaissements: number; decaissements_factures: number; charges_fixes: number; net: number; solde_projete: number }
export interface PrevTreso {
  solde_actuel: number; charges_fixes_hebdo_estimees: number; alerte: string | null; hypotheses: string[];
  base: { semaines: SemaineTreso[]; solde_minimum: number; premiere_semaine_deficitaire: string | null };
  pessimiste: { semaines: SemaineTreso[]; solde_minimum: number; premiere_semaine_deficitaire: string | null };
}
export interface Anomalie { type: string; gravite: 'haute' | 'moyenne' | 'basse'; tiers: string; detail: string }
export interface Anomalies { periode_jours: number; nb: number; anomalies: Anomalie[] }

/* ── Comptabilité ── */
export const comptaInit = () => post('/api/compta/init');
export const comptaRejouer = () => post('/api/compta/admin/rejouer');
export const comptaPlan = (): Promise<PlanCompte[]> => get('/api/compta/plan-comptable');
export const comptaAddCompte = (numero: string, libelle: string) => post('/api/compta/plan-comptable', { numero, libelle });
export const comptaEcriture = (b: { journal: string; date: string; libelle: string; numero_piece?: string; lignes: LigneEcr[] }) => post('/api/compta/ecritures', b);
export const comptaContrepasser = (id: string) => post(`/api/compta/ecritures/${id}/contrepasser`);
export const comptaCloturer = (annee: number) => post(`/api/compta/exercices/${annee}/cloturer`);
export const comptaDepense = (b: Record<string, any>) => post('/api/compta/depenses', b);
export const comptaVersion = (): Promise<{ version: number }> => get('/api/compta/version');
export const comptaJournal = (journal: string, du?: string, au?: string): Promise<Journal> => get('/api/compta/journal', { journal, du, au });
export const comptaGrandLivre = (compte: string, du?: string, au?: string, tiers_id?: string): Promise<GrandLivre> => get('/api/compta/grand-livre', { compte, du, au, tiers_id });
export const comptaBalance = (du?: string, au?: string): Promise<Balance> => get('/api/compta/balance', { du, au });
export const comptaCompteResultat = (du?: string, au?: string): Promise<CompteResultat> => get('/api/compta/etats/compte-resultat', { du, au });
export const comptaBilan = (au?: string): Promise<Bilan> => get('/api/compta/etats/bilan', { au });
export const comptaFlux = (du?: string, au?: string): Promise<FluxTreso> => get('/api/compta/etats/flux-tresorerie', { du, au });
export const comptaTva = (du?: string, au?: string): Promise<Tva> => get('/api/compta/etats/tva', { du, au });
export const comptaBalanceAgee = (sens: Sens = 'vente', au?: string): Promise<BalanceAgee> => get('/api/compta/balance-agee', { sens, au });
export const comptaTableauBord = (): Promise<TableauBord> => get('/api/compta/tableau-de-bord');
export const comptaPrevisionVA = (horizon = 6): Promise<PrevVA> => get('/api/compta/prevision/ventes-achats', { horizon });
export const comptaPrevisionTreso = (semaines = 13): Promise<PrevTreso> => get('/api/compta/prevision/tresorerie', { semaines });
export const comptaAnomalies = (jours = 180): Promise<Anomalies> => get('/api/compta/prevision/anomalies', { jours });

/* ── Stock ── */
export interface ArticleStock {
  id: string; code: string; libelle: string; categorie: string; unite: string; compte_achat: string; compte_stock: string;
  quantite_stock: number; cmup: number; valeur_stock: number; seuil_alerte: number; sous_seuil: boolean;
  delai_appro_jours: number; stock_securite_jours: number; conservation?: string | null; dangereux: boolean;
}
export interface MouvementStock { id: string; date_mouvement: string; type_mouvement: string; quantite: number; cout_unitaire: number; valeur: number; solde_apres: number; lot?: string | null; motif?: string | null; destination?: string | null }
export interface PrevStockLigne {
  article_id: string; article: string; categorie: string; unite: string; stock: number; conso_jour: number; jours_restants: number | null;
  date_rupture_estimee: string | null; quantite_a_commander: number; cout_estime_commande: number; statut: 'rupture' | 'critique' | 'a_commander' | 'sous_seuil' | 'ok';
}
export interface PrevStock { articles: PrevStockLigne[]; nb_a_traiter: number; cout_total_reappro: number }
export interface Peremption { article: string; lot: string | null; peremption: string; quantite: number; perime: boolean; valeur: number }

export const stockListArticles = (categorie?: string, alerte_only?: boolean): Promise<ArticleStock[]> => get('/api/stock/articles', { categorie, alerte_only });
export const stockCreerArticle = (b: Record<string, any>) => post('/api/stock/articles', b);
export const stockHistorique = (id: string): Promise<MouvementStock[]> => get(`/api/stock/articles/${id}/mouvements`);
export const stockConsommation = (b: { article_id: string; quantite: number; date?: string; motif?: string; destination?: string; lot?: string }) => post('/api/stock/consommation', b);
export const stockInventaire = (b: { article_id: string; quantite_reelle: number; motif?: string }) => post('/api/stock/inventaire', b);
export const stockPeremptions = (jours = 60): Promise<Peremption[]> => get('/api/stock/peremptions', { jours });
export const stockPrevision = (): Promise<PrevStock> => get('/api/stock/prevision');
export const stockValoriser = (date_fin?: string) => post('/api/stock/valoriser-comptabilite', undefined, { date_fin });

/* ── Export adaptatif ── */
export interface ExportColonne { key: string; label: string; type: 'text' | 'date' | 'money' | 'num' | 'int' }
export interface ExportDatasetMeta { key: string; label: string; description: string; filtres: string[]; colonnes: ExportColonne[]; sommables: string[] }
export interface ExportApercu { title: string; subtitle: string; columns: ExportColonne[]; rows: Record<string, any>[]; totals: Record<string, number>; total_rows: number; sommables: string[] }
export type ExportParams = Record<string, string | number | boolean | undefined>;

export const exportCatalogue = (): Promise<{ datasets: ExportDatasetMeta[] }> => get('/api/facturation/export/catalogue');
export const exportApercu = (params: ExportParams): Promise<ExportApercu> => get('/api/facturation/export/comptable/apercu', { ...params, limit: 60 });
export async function exportComptable(params: ExportParams, format: 'xlsx' | 'pdf', orientation = 'auto'): Promise<{ blob: Blob; filename: string }> {
  const t = getToken();
  const headers: Record<string, string> = {};
  if (t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch(buildUrl('/api/facturation/export/comptable', { ...params, format, orientation }), { headers, credentials: 'include' });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new ApiError(d.detail || d.message || `Erreur ${res.status}`, res.status, d);
  }
  const m = (res.headers.get('content-disposition') || '').match(/filename="?([^"]+)"?/i);
  return { blob: await res.blob(), filename: m ? m[1] : `export.${format}` };
}