export const GUIDES = [
  { slug: 'configuration-paie', seoKey: 'guideConfigPaie' },
  { slug: 'messagerie',         seoKey: 'guideMessagerie' },
] as const;

export type GuideSlug = typeof GUIDES[number]['slug'];
export const guidePath = (slug: GuideSlug) => `/guides/${slug}`;