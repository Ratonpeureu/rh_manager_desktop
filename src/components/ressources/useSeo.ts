import { useEffect } from "react";

export const BASE_URL = "https://rhmanager.site";

interface Seo {
  title: string;
  description: string;
  canonical: string;
  jsonLd?: object[];
  noindex?: boolean;
}

export function useSeo({ title, description, canonical, jsonLd, noindex }: Seo): void {
  const cle = JSON.stringify(jsonLd ?? []);

  useEffect(() => {
    document.title = title;

    const poser = (
      selecteur: string,
      creer: () => HTMLElement,
      attribut: string,
      valeur: string,
    ) => {
      let el = document.head.querySelector<HTMLElement>(selecteur);
      if (!el) {
        el = creer();
        document.head.appendChild(el);
      }
      el.setAttribute(attribut, valeur);
    };

    const meta = (nom: string) => () => {
      const m = document.createElement("meta");
      m.setAttribute("name", nom);
      return m;
    };
    const og = (prop: string) => () => {
      const m = document.createElement("meta");
      m.setAttribute("property", prop);
      return m;
    };

    poser('meta[name="description"]', meta("description"), "content", description);
    poser('meta[property="og:title"]', og("og:title"), "content", title);
    poser('meta[property="og:description"]', og("og:description"), "content", description);
    poser('meta[property="og:url"]', og("og:url"), "content", canonical);
    poser('meta[name="twitter:card"]', meta("twitter:card"), "content", "summary");
    poser(
      'link[rel="canonical"]',
      () => {
        const l = document.createElement("link");
        l.setAttribute("rel", "canonical");
        return l;
      },
      "href",
      canonical,
    );

    const robotsExistant = document.head.querySelector('meta[name="robots"][data-seo="ressources"]');
    if (noindex && !robotsExistant) {
      const m = document.createElement("meta");
      m.setAttribute("name", "robots");
      m.setAttribute("content", "noindex, follow");
      m.dataset.seo = "ressources";
      document.head.appendChild(m);
    } else if (!noindex && robotsExistant) {
      robotsExistant.remove();
    }

    const scripts = (jsonLd ?? []).map((donnee) => {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.dataset.seo = "ressources";
      s.textContent = JSON.stringify(donnee);
      document.head.appendChild(s);
      return s;
    });

    return () => {
      scripts.forEach((s) => s.remove());
      document.head
        .querySelector('meta[name="robots"][data-seo="ressources"]')
        ?.remove();
    };
  }, [title, description, canonical, noindex, cle]);
}