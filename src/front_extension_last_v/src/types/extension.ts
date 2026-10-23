/**
 * Contrats de données du module Extensions.
 *
 * rh_manager (backend) est l'unique source de vérité : chaque champ décrit ici
 * provient d'une réponse d'API (content.yaml, guide.yaml, marketplace_branding.yaml).
 * Tout champ que le backend peut ne pas renvoyer est déclaré optionnel — le front
 * n'invente aucune valeur de remplacement.
 */

/** Clés reconnues  (VALID_EXTENSION_KEYS du service média). */
export type ExtensionKey = 'collabo' | 'koodo' | 'interfacio' | 'fleetcar';

// ── Guide utilisateur (GET /api/extensions/{key}/guide) ──────────────────────

export interface DocSection {
  id: string;
  index: number;
  title: string;
  /** Corps Markdown tel que servi  (guide.yaml). */
  body: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface DocGuide {
  intro: string;
  readingTime: string;
  sections: DocSection[];
  faq: FaqItem[];
}

// ── Rendu du Markdown du guide ───────────────────────────────────────────────

export type BlockKind = 'p' | 'h3' | 'ul' | 'ol' | 'table' | 'note';

export interface DocBlock {
  kind: BlockKind;
  text?: string;
  items?: string[];
  head?: string[];
  rows?: string[][];
}

// ── Médias (content.yaml → media[]) ──────────────────────────────────────────

export type MediaKind = 'photo' | 'gif' | 'video';

export interface MediaItem {
  kind: MediaKind;
  /** URL absolue résolue vers l'API média de rh_manager. */
  src: string;
  title: string;
  caption: string;
  /** id de la section du guide que ce média illustre */
  sectionId: string;
  /** Signalé « en direct »  (facultatif dans content.yaml). */
  live?: boolean;
}

// ── Descripteur produit (content.yaml) ───────────────────────────────────────

export interface PaletteEntry {
  name: string;
  hex: string;
  role?: string;
  usage?: string;
}

export interface Feature {
  title: string;
  description: string;
}

export interface Typography {
  display?: string;
  sans?: string;
  mono?: string;
  note?: string;
}

export interface LogoConcept {
  concept?: string;
  colors?: string[];
  direction?: string;
  rationale?: string;
  primaryLabel?: string;
  primaryPrompt?: string;
  altLabel?: string;
  altPrompt?: string;
}

export type FamilyKey = 'human' | 'technical';

export interface Extension {
  /** Clé backend utilisée par les routes médias / logo / lottie / guide. */
  key: ExtensionKey;
  /** Slug de route côté front (fourni par content.yaml). */
  slug: string;
  name: string;
  formerName?: string;
  tagline: string;
  category: string;
  positioning?: string;
  audience?: string;
  emotion?: string;
  personality?: string;
  family?: FamilyKey;
  /** URL de l'endpoint logo du backend. */
  logoSrc: string;
  /** URL de l'endpoint lottie du backend. */
  lottieSrc: string;
  signature: string;
  signatureName?: string;
  signatureSoft: string;
  onSignature: string;
  palette: PaletteEntry[];
  paletteReading?: string;
  typography: Typography;
  logo: LogoConcept;
  logoShape?: string;
  shortDescription: string;
  longDescription: string;
  keywords: string[];
  features: Feature[];
  /** Champs marketplace : rendus uniquement si le backend les renvoie. */
  version?: string;
  publisher?: string;
  installs?: string;
  rating?: string;
  reviews?: string;
  updated?: string;
  guide: DocGuide | null;
  media: MediaItem[];
}