import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
/**
 * Référentiel de CHOIX pour le formulaire outil — aucune logique métier :
 * il ne fait que préremplir les champs que le backend accepte déjà
 * (nom, categorie, logo_slug, couleur_primaire, site_web, url_admin, a_api).
 * Les slugs sont ceux de Simple Icons, comme SLUG_ALIASES côté backend.
 */

export interface CategorieOutil {
  valeur: string
  libelle: string
}

/** Valeurs exactement telles qu'attendues par le champ `categorie` du modèle OutilAcces. */
export const CATEGORIES_OUTILS: CategorieOutil[] = [
  { valeur: 'communication', libelle: 'Communication' },
  { valeur: 'dev', libelle: 'Développement' },
  { valeur: 'cloud', libelle: 'Cloud & infrastructure' },
  { valeur: 'crm', libelle: 'CRM & ventes' },
  { valeur: 'finance', libelle: 'Finance & paie' },
  { valeur: 'rh', libelle: 'Ressources humaines' },
  { valeur: 'autre', libelle: 'Autre' },
]

export function libelleCategorie(valeur: string): string {
  return CATEGORIES_OUTILS.find((c) => c.valeur === valeur)?.libelle || valeur
}

export interface OutilCatalogue {
  nom: string
  logo_slug: string
  categorie: string
  couleur_primaire: string
  site_web?: string
  url_admin?: string
  a_api?: boolean
}

/** Outils courants — un clic remplit tout le formulaire. */
export const CATALOGUE_OUTILS: OutilCatalogue[] = [
  { nom: 'Microsoft 365', logo_slug: 'microsoft365', categorie: 'communication', couleur_primaire: '#D83B01', site_web: 'https://www.microsoft365.com', url_admin: 'https://admin.microsoft.com', a_api: true },
  { nom: 'Google Workspace', logo_slug: 'googleworkspace', categorie: 'communication', couleur_primaire: '#4285F4', site_web: 'https://workspace.google.com', url_admin: 'https://admin.google.com', a_api: true },
  { nom: 'Slack', logo_slug: 'slack', categorie: 'communication', couleur_primaire: '#4A154B', site_web: 'https://slack.com', url_admin: 'https://slack.com/admin', a_api: true },
  { nom: 'Zoom', logo_slug: 'zoom', categorie: 'communication', couleur_primaire: '#0B5CFF', site_web: 'https://zoom.us', url_admin: 'https://zoom.us/account', a_api: true },
  { nom: 'Microsoft Teams', logo_slug: 'microsoftteams', categorie: 'communication', couleur_primaire: '#6264A7', site_web: 'https://teams.microsoft.com', a_api: true },
  { nom: 'GitHub', logo_slug: 'github', categorie: 'dev', couleur_primaire: '#181717', site_web: 'https://github.com', url_admin: 'https://github.com/settings', a_api: true },
  { nom: 'GitLab', logo_slug: 'gitlab', categorie: 'dev', couleur_primaire: '#FC6D26', site_web: 'https://gitlab.com', a_api: true },
  { nom: 'Jira', logo_slug: 'jira', categorie: 'dev', couleur_primaire: '#0052CC', site_web: 'https://www.atlassian.com/software/jira', a_api: true },
  { nom: 'Figma', logo_slug: 'figma', categorie: 'dev', couleur_primaire: '#F24E1E', site_web: 'https://figma.com', url_admin: 'https://figma.com/admin', a_api: true },
  { nom: 'Docker', logo_slug: 'docker', categorie: 'dev', couleur_primaire: '#2496ED', site_web: 'https://docker.com', a_api: true },
  { nom: 'Amazon Web Services', logo_slug: 'amazonaws', categorie: 'cloud', couleur_primaire: '#FF9900', site_web: 'https://aws.amazon.com', url_admin: 'https://console.aws.amazon.com', a_api: true },
  { nom: 'Cloudflare', logo_slug: 'cloudflare', categorie: 'cloud', couleur_primaire: '#F38020', site_web: 'https://cloudflare.com', url_admin: 'https://dash.cloudflare.com', a_api: true },
  { nom: 'Vercel', logo_slug: 'vercel', categorie: 'cloud', couleur_primaire: '#000000', site_web: 'https://vercel.com', a_api: true },
  { nom: 'Dropbox', logo_slug: 'dropbox', categorie: 'cloud', couleur_primaire: '#0061FF', site_web: 'https://dropbox.com', url_admin: 'https://dropbox.com/team/admin', a_api: true },
  { nom: 'Notion', logo_slug: 'notion', categorie: 'autre', couleur_primaire: '#000000', site_web: 'https://notion.so', a_api: true },
  { nom: 'Trello', logo_slug: 'trello', categorie: 'autre', couleur_primaire: '#0052CC', site_web: 'https://trello.com', a_api: true },
  { nom: 'Salesforce', logo_slug: 'salesforce', categorie: 'crm', couleur_primaire: '#00A1E0', site_web: 'https://salesforce.com', url_admin: 'https://login.salesforce.com', a_api: true },
  { nom: 'HubSpot', logo_slug: 'hubspot', categorie: 'crm', couleur_primaire: '#FF7A59', site_web: 'https://hubspot.com', a_api: true },
  { nom: 'Shopify', logo_slug: 'shopify', categorie: 'crm', couleur_primaire: '#7AB55C', site_web: 'https://shopify.com', a_api: true },
  { nom: 'Stripe', logo_slug: 'stripe', categorie: 'finance', couleur_primaire: '#635BFF', site_web: 'https://stripe.com', url_admin: 'https://dashboard.stripe.com', a_api: true },
  { nom: 'Okta', logo_slug: 'okta', categorie: 'autre', couleur_primaire: '#007DC1', site_web: 'https://okta.com', a_api: true },
  { nom: 'OpenAI', logo_slug: 'openai', categorie: 'autre', couleur_primaire: '#412991', site_web: 'https://openai.com', url_admin: 'https://platform.openai.com', a_api: true },
  { nom: 'Anthropic', logo_slug: 'anthropic', categorie: 'autre', couleur_primaire: '#191919', site_web: 'https://anthropic.com', a_api: true },
]

/** Couleurs proposées quand l'outil n'est pas au catalogue — évite la saisie d'un hex. */
export const COULEURS_OUTILS: { hex: string; nom: string }[] = [
  { hex: '#0F0E0A', nom: 'Encre' },
  { hex: '#4B5563', nom: 'Gris' },
  { hex: '#2563EB', nom: 'Bleu' },
  { hex: '#0EA5E9', nom: 'Ciel' },
  { hex: '#059669', nom: 'Vert' },
  { hex: '#F5C518', nom: 'Jaune' },
  { hex: '#EA580C', nom: 'Orange' },
  { hex: '#DC2626', nom: 'Rouge' },
  { hex: '#7C3AED', nom: 'Violet' },
  { hex: '#DB2777', nom: 'Rose' },
]

/** Paliers de coût mensuel — saisie libre possible via « Autre montant ». */
export const PALIERS_COUT_FCFA = [
  { valeur: '', libelle: 'Non renseigné' },
  { valeur: '0', libelle: 'Gratuit' },
  { valeur: '3000', libelle: '3 000 FCFA / mois' },
  { valeur: '6000', libelle: '6 000 FCFA / mois' },
  { valeur: '10000', libelle: '10 000 FCFA / mois' },
  { valeur: '15000', libelle: '15 000 FCFA / mois' },
  { valeur: '25000', libelle: '25 000 FCFA / mois' },
  { valeur: '50000', libelle: '50 000 FCFA / mois' },
  { valeur: '100000', libelle: '100 000 FCFA / mois' },
]

export function formatFcfa(montant: number): string {
  return `${new Intl.NumberFormat(appLocale()).format(montant)} FCFA`
}



/* ═══════════════════════════════════════════════════════════════════
   MATÉRIEL — référentiel de choix pour POST /api/gouvernance/materiel
   `type_materiel` et `statut` reprennent EXACTEMENT les valeurs décrites
   par le modèle MaterielAttribue. Le reste (marque, garantie) sert
   uniquement à préremplir : rien n'est ajouté au payload backend.
   ═══════════════════════════════════════════════════════════════════ */

export type TypeMateriel = 'laptop' | 'telephone' | 'badge' | 'autre'

export const TYPES_MATERIEL: { valeur: TypeMateriel; libelle: string }[] = [
  { valeur: 'laptop', libelle: 'Ordinateur' },
  { valeur: 'telephone', libelle: 'Téléphone' },
  { valeur: 'badge', libelle: 'Badge' },
  { valeur: 'autre', libelle: 'Accessoire' },
]

export const STATUTS_MATERIEL: {
  valeur: string
  libelle: string
  ton: 'success' | 'neutre' | 'danger'
}[] = [
  { valeur: 'attribue', libelle: 'Attribué', ton: 'success' },
  { valeur: 'restitue', libelle: 'Restitué', ton: 'neutre' },
  { valeur: 'perdu', libelle: 'Perdu', ton: 'danger' },
  { valeur: 'hs', libelle: 'Hors service', ton: 'danger' },
]

export function libelleStatutMateriel(valeur: string): string {
  return (
    STATUTS_MATERIEL.find((s) => s.valeur === valeur)?.libelle || valeur || '—'
  )
}

export function libelleTypeMateriel(valeur: string): string {
  return (
    TYPES_MATERIEL.find((t) => t.valeur === valeur)?.libelle || valeur || '—'
  )
}

export interface ModeleMateriel {
  modele: string
  type_materiel: TypeMateriel
  /** Slug Simple Icons de la marque — null si pas de marque (badge, etc.). */
  marque_slug: string | null
  couleur: string
  /** Durée de garantie constructeur usuelle, pour préremplir la date. */
  garantie_mois: number
}

export const CATALOGUE_MATERIEL: ModeleMateriel[] = [
  // ── Ordinateurs
  { modele: 'MacBook Pro 14"', type_materiel: 'laptop', marque_slug: 'apple', couleur: '#000000', garantie_mois: 12 },
  { modele: 'MacBook Air 13"', type_materiel: 'laptop', marque_slug: 'apple', couleur: '#000000', garantie_mois: 12 },
  { modele: 'Dell Latitude 5450', type_materiel: 'laptop', marque_slug: 'dell', couleur: '#007DB8', garantie_mois: 36 },
  { modele: 'Dell XPS 13', type_materiel: 'laptop', marque_slug: 'dell', couleur: '#007DB8', garantie_mois: 24 },
  { modele: 'Lenovo ThinkPad T14', type_materiel: 'laptop', marque_slug: 'lenovo', couleur: '#E2231A', garantie_mois: 36 },
  { modele: 'HP EliteBook 840', type_materiel: 'laptop', marque_slug: 'hp', couleur: '#0096D6', garantie_mois: 36 },
  { modele: 'Asus ExpertBook B5', type_materiel: 'laptop', marque_slug: 'asus', couleur: '#000000', garantie_mois: 24 },
  { modele: 'Acer TravelMate P4', type_materiel: 'laptop', marque_slug: 'acer', couleur: '#83B81A', garantie_mois: 24 },
  // ── Téléphones
  { modele: 'iPhone 15', type_materiel: 'telephone', marque_slug: 'apple', couleur: '#000000', garantie_mois: 12 },
  { modele: 'Samsung Galaxy A55', type_materiel: 'telephone', marque_slug: 'samsung', couleur: '#1428A0', garantie_mois: 24 },
  { modele: 'Google Pixel 8', type_materiel: 'telephone', marque_slug: 'google', couleur: '#4285F4', garantie_mois: 24 },
  { modele: 'Xiaomi Redmi Note 13', type_materiel: 'telephone', marque_slug: 'xiaomi', couleur: '#FF6900', garantie_mois: 24 },
  { modele: 'Nokia G22', type_materiel: 'telephone', marque_slug: 'nokia', couleur: '#124191', garantie_mois: 24 },
  // ── Badges
  { modele: "Badge d'accès nominatif", type_materiel: 'badge', marque_slug: null, couleur: '#4B5563', garantie_mois: 0 },
  { modele: 'Badge parking', type_materiel: 'badge', marque_slug: null, couleur: '#4B5563', garantie_mois: 0 },
  { modele: 'Clé de sécurité YubiKey', type_materiel: 'badge', marque_slug: 'yubico', couleur: '#84BD00', garantie_mois: 24 },
  // ── Accessoires
  { modele: 'Écran Dell 27" U2723QE', type_materiel: 'autre', marque_slug: 'dell', couleur: '#007DB8', garantie_mois: 36 },
  { modele: 'Casque Jabra Evolve2 40', type_materiel: 'autre', marque_slug: 'jabra', couleur: '#000000', garantie_mois: 24 },
  { modele: 'Souris Logitech MX Master 3S', type_materiel: 'autre', marque_slug: 'logitech', couleur: '#00B8FC', garantie_mois: 24 },
  { modele: 'Station d’accueil Anker 575', type_materiel: 'autre', marque_slug: 'anker', couleur: '#00A8E1', garantie_mois: 18 },
  { modele: 'Imprimante HP LaserJet', type_materiel: 'autre', marque_slug: 'hp', couleur: '#0096D6', garantie_mois: 12 },
]

/** Marques reconnues pour retrouver un logo depuis un modèle saisi librement. */
const MARQUES_CONNUES: { motif: RegExp; slug: string; couleur: string }[] = [
  { motif: /macbook|iphone|ipad|apple/i, slug: 'apple', couleur: '#000000' },
  { motif: /dell|latitude|xps/i, slug: 'dell', couleur: '#007DB8' },
  { motif: /lenovo|thinkpad/i, slug: 'lenovo', couleur: '#E2231A' },
  { motif: /\bhp\b|elitebook|laserjet/i, slug: 'hp', couleur: '#0096D6' },
  { motif: /asus|expertbook/i, slug: 'asus', couleur: '#000000' },
  { motif: /acer|travelmate/i, slug: 'acer', couleur: '#83B81A' },
  { motif: /samsung|galaxy/i, slug: 'samsung', couleur: '#1428A0' },
  { motif: /pixel|google/i, slug: 'google', couleur: '#4285F4' },
  { motif: /xiaomi|redmi/i, slug: 'xiaomi', couleur: '#FF6900' },
  { motif: /nokia/i, slug: 'nokia', couleur: '#124191' },
  { motif: /yubi/i, slug: 'yubico', couleur: '#84BD00' },
  { motif: /jabra/i, slug: 'jabra', couleur: '#000000' },
  { motif: /logitech/i, slug: 'logitech', couleur: '#00B8FC' },
  { motif: /anker/i, slug: 'anker', couleur: '#00A8E1' },
]

/** Retrouve marque + couleur depuis un libellé de modèle, sans jamais échouer. */
export function marqueDepuisModele(
  modele: string | null | undefined,
): { slug: string; couleur: string } | null {
  if (!modele) return null
  const exact = CATALOGUE_MATERIEL.find(
    (m) => m.modele.toLowerCase() === modele.trim().toLowerCase(),
  )
  if (exact?.marque_slug)
    return { slug: exact.marque_slug, couleur: exact.couleur }
  const trouve = MARQUES_CONNUES.find((m) => m.motif.test(modele))
  return trouve ? { slug: trouve.slug, couleur: trouve.couleur } : null
}

/** URL logo Simple Icons — même CDN que le backend (resoudre_logo_url). */
export function logoMarqueSrc(slug: string, couleur?: string): string {
  const c = (couleur || '000000').replace('#', '')
  return `https://cdn.simpleicons.org/${encodeURIComponent(slug)}/${c}`
}

/* ═══════════════════════════════════════════════════════════════════
   TEMPLATES DE RÔLE — niveaux d'accès et rôles préréglés
   ═══════════════════════════════════════════════════════════════════ */

/** Valeurs proposées pour `niveau_acces` (champ texte libre côté backend). */
export const NIVEAUX_ACCES: { valeur: string; libelle: string }[] = [
  { valeur: 'lecture', libelle: 'Lecture seule' },
  { valeur: 'standard', libelle: 'Utilisateur standard' },
  { valeur: 'editeur', libelle: 'Éditeur' },
  { valeur: 'admin', libelle: 'Administrateur' },
]

export function libelleNiveau(valeur: string): string {
  return NIVEAUX_ACCES.find((n) => n.valeur === valeur)?.libelle || valeur
}

export interface RolePreregle {
  nom: string
  description: string
  /** Noms d'outils du catalogue — rapprochés des outils réels par nom. */
  outils: { nom: string; niveau: string }[]
  /** Matériel remis d'office à l'arrivée. */
  materiel: string[]
}

export const ROLES_PREREGLES: RolePreregle[] = [
  {
    nom: 'Développeur',
    description: tt("Accès au code, au cloud et aux outils de suivi technique."),
    outils: [
      { nom: 'GitHub', niveau: 'editeur' },
      { nom: 'Jira', niveau: 'standard' },
      { nom: 'Slack', niveau: 'standard' },
      { nom: 'Amazon Web Services', niveau: 'lecture' },
      { nom: 'Figma', niveau: 'lecture' },
    ],
    materiel: ['MacBook Pro 14"', 'Écran Dell 27" U2723QE', "Badge d'accès nominatif"],
  },
  {
    nom: 'Commercial',
    description: tt("CRM, prospection et visioconférence."),
    outils: [
      { nom: 'Salesforce', niveau: 'standard' },
      { nom: 'HubSpot', niveau: 'standard' },
      { nom: 'Slack', niveau: 'standard' },
      { nom: 'Zoom', niveau: 'standard' },
    ],
    materiel: ['Dell Latitude 5450', 'iPhone 15', "Badge d'accès nominatif"],
  },
  {
    nom: 'Ressources humaines',
    description: tt("Dossiers du personnel, paie et communication interne."),
    outils: [
      { nom: 'Microsoft 365', niveau: 'standard' },
      { nom: 'Notion', niveau: 'editeur' },
      { nom: 'Slack', niveau: 'standard' },
    ],
    materiel: ['HP EliteBook 840', "Badge d'accès nominatif", 'Clé de sécurité YubiKey'],
  },
  {
    nom: 'Finance',
    description: tt("Facturation, encaissements et reporting."),
    outils: [
      { nom: 'Stripe', niveau: 'lecture' },
      { nom: 'Microsoft 365', niveau: 'standard' },
      { nom: 'Slack', niveau: 'standard' },
    ],
    materiel: ['Lenovo ThinkPad T14', "Badge d'accès nominatif", 'Clé de sécurité YubiKey'],
  },
  {
    nom: 'Support client',
    description: tt("Outils de conversation et base de connaissances."),
    outils: [
      { nom: 'Slack', niveau: 'standard' },
      { nom: 'Notion', niveau: 'lecture' },
      { nom: 'Zoom', niveau: 'standard' },
    ],
    materiel: ['Asus ExpertBook B5', 'Casque Jabra Evolve2 40', 'Samsung Galaxy A55'],
  },
  {
    nom: 'Direction',
    description: tt("Vue complète, accès administrateur sur les outils clés."),
    outils: [
      { nom: 'Microsoft 365', niveau: 'admin' },
      { nom: 'Slack', niveau: 'admin' },
      { nom: 'Salesforce', niveau: 'admin' },
      { nom: 'Stripe', niveau: 'admin' },
    ],
    materiel: ['MacBook Air 13"', 'iPhone 15', 'Clé de sécurité YubiKey'],
  },
]















/* ═══════════════════════════════════════════════════════════════════
   OFFBOARDING & REGISTRE D'ACCÈS — référentiel de CHOIX uniquement.
   Rien ici n'est envoyé au backend en dehors des champs qu'il accepte
   déjà : `preuve` (query string libre de POST /offboarding/{id}/complete)
   et les clés du body de POST /templates-role.
   ═══════════════════════════════════════════════════════════════════ */

/**
 * Clés du body de POST /api/gouvernance/templates-role.
 * Le backend passe le body tel quel au modèle TemplateRoleAcces :
 * si le modèle utilise d'autres noms, il n'y a que cet objet à ajuster.
 * (Déplacé ici depuis TemplatesRoleSection pour être partagé avec AccesSection.)
 */
export const CLES_TEMPLATE = {
  nom: 'nom_role',
  description: 'description',
  acces: 'outils_inclus',         // ← aligné sur ce que lit le backend
  materiel: 'materiel_standard',
} as const

/**
 * Coloration d'un `statut` d'accès renvoyé .
 * Purement visuel : toute valeur inconnue retombe sur le ton neutre,
 * et le libellé affiché reste EXACTEMENT celui du backend.
 */
export function tonStatutAcces(statut: string): 'success' | 'danger' | 'neutre' {
  const s = (statut || '').toLowerCase()
  if (/revoq|revoc|suspend|expir|desactiv|désactiv|ferme|fermé/.test(s)) return 'danger'
  if (/actif|active|octroy|valide|ouvert/.test(s)) return 'success'
  return 'neutre'
}

/**
 * Suggestions pour le paramètre `preuve` de
 * POST /api/gouvernance/offboarding/{tache_id}/complete.
 * Le champ reste librement éditable : ce sont des raccourcis de saisie.
 */
export const PREUVES_OFFBOARDING: string[] = [
  'Compte désactivé',
  'Accès révoqué',
  'Licence libérée',
  'Matériel restitué',
  'Badge récupéré',
  'Données transférées',
  'Sessions fermées',
  'Mot de passe réinitialisé',
]


export function nomOctroiParDefaut(): string {
  return `Octroi du ${new Date().toLocaleDateString(appLocale())}`
}









