export type ExtensionKey = 'collabo' | 'koodo' | 'interfacio' | 'fleetcar';

export type FamilyKey = 'human' | 'technical';

export interface Feature {
  title: string;
  description: string;
}

export interface PaletteEntry {
  name: string;
  hex: string;
  role?: string;
  usage?: string;
}

export interface Typography {
  display?: string;
  sans?: string;
  mono?: string;
  note?: string;
}

export interface DocSection {
  id: string;
  index: number;
  title: string;
  body: string;
}

export interface DocFaqItem {
  question: string;
  answer: string;
}

export interface DocGuide {
  intro: string;
  readingTime: string;
  sections: DocSection[];
  faq: DocFaqItem[];
}

export type DocBlockKind = 'h3' | 'p' | 'ul' | 'ol' | 'note' | 'table';

export interface DocBlock {
  kind: DocBlockKind;
  text?: string;
  items?: string[];
  head?: string[];
  rows?: string[][];
}

export interface Extension {
  key: ExtensionKey;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  family?: FamilyKey;
  /** Logo servi par rh_manager : GET /api/extensions/{key}/logo */
  logoSrc: string;
  /** Animation servie par rh_manager : GET /api/extensions/{key}/lottie */
  lottieSrc: string;
  signature: string;
  signatureSoft: string;
  onSignature: string;
  palette: PaletteEntry[];
  typography: Typography;
  shortDescription: string;
  longDescription: string;
  keywords: string[];
  features: Feature[];
  version?: string;
  publisher?: string;
  updated?: string;
  guide: DocGuide | null;
}