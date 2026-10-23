import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRightIcon, DownloadIcon, FileIcon } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import {
  getCategorieParCode,
  getDocumentParSlug,
  urlTelechargement,
  type DocumentCategorie,
  type DocumentParSlugReponse,
} from "@/lib/api/ressources_api";
import {
  descriptionDocument,
  formatDate,
  formatTaille,
  libelleExtension,
  messageErreur,
} from "@/components/ressources/utils";
import { BASE_URL, useSeo } from "@/components/ressources/useSeo";

export function RessourcesDocumentPage() {
  const { categorieCode = "", documentSlug = "" } = useParams();

  const [donnees, setDonnees] = useState<DocumentParSlugReponse | null>(null);
  const [autres, setAutres] = useState<DocumentCategorie[]>([]);
  const [chargement, setChargement] = useState(true);
  const [introuvable, setIntrouvable] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    setChargement(true);
    setErreur(null);
    setIntrouvable(false);
    setAutres([]);

    getDocumentParSlug(categorieCode, documentSlug)
      .then((rep) => {
        if (annule) return;
        setDonnees(rep);
        // Maillage interne : les autres documents de la même catégorie.
        return getCategorieParCode(categorieCode).then((cat) => {
          if (!annule) {
            setAutres(cat.documents.filter((d) => d.slug !== rep.document.slug).slice(0, 6));
          }
        });
      })
      .catch((e) => {
        if (annule) return;
        const message = messageErreur(e);
        if (message.includes("404") || /introuvable/i.test(message)) setIntrouvable(true);
        else setErreur(message);
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    return () => {
      annule = true;
    };
  }, [categorieCode, documentSlug]);

  const doc = donnees?.document ?? null;
  const categorie = donnees?.categorie ?? null;

  const canonical = `${BASE_URL}/ressources/${categorieCode}/${documentSlug}`;
  const typeFichier = doc ? libelleExtension(doc.extension) : "";
  const description =
    doc && categorie
      ? descriptionDocument(doc.titre, doc.description, doc.extension, categorie.libelle)
      : "";

  const jsonLd = useMemo(() => {
    if (!doc || !categorie) return [];
    return [
      {
        "@context": "https://schema.org",
        "@type": "DigitalDocument",
        name: doc.titre,
        description,
        encodingFormat: doc.mime_type || typeFichier,
        contentUrl: doc.url,
        url: canonical,
        datePublished: doc.date,
        isAccessibleForFree: true,
        inLanguage: "fr",
        isPartOf: {
          "@type": "CollectionPage",
          name: categorie.libelle,
          url: `${BASE_URL}/ressources/${categorie.code}`,
        },
        publisher: { "@type": "Organization", name: "RH Manager", url: BASE_URL },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ressources RH", item: `${BASE_URL}/ressources` },
          {
            "@type": "ListItem",
            position: 2,
            name: categorie.libelle,
            item: `${BASE_URL}/ressources/${categorie.code}`,
          },
          { "@type": "ListItem", position: 3, name: doc.titre, item: canonical },
        ],
      },
    ];
  }, [doc, categorie, description, typeFichier, canonical]);

  useSeo({
    // Exactement le même gabarit de title que render_document_html.
    title: doc
      ? `${doc.titre} — Modèle ${typeFichier} gratuit — RH Manager`
      : "Document — Ressources RH — RH Manager",
    description:
      description ||
      "Modèles de documents RH gratuits à télécharger — RH Manager.",
    canonical,
    jsonLd,
    noindex: introuvable,
  });

  if (introuvable) {
    return (
      <div className="min-h-screen w-full bg-ink-50 text-ink-900">
        <Header />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="font-display text-3xl text-ink-900">Document introuvable</h1>
          <p className="mt-3 text-base text-ink-600">
            Ce document n'existe plus ou n'est pas publié.
          </p>
          <Link
            to={`/ressources/${categorieCode}`}
            className="btn-primary mt-6 inline-flex items-center gap-1.5"
          >
            Voir les documents de cette catégorie
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-ink-50 text-ink-900">
      <Header />
      <main className="mx-auto max-w-4xl px-6 py-14">
        <nav aria-label="Fil d'Ariane" className="mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
            <li>
              <Link to="/ressources" className="font-medium hover:text-accent-600">
                Ressources RH
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </li>
            <li>
              <Link
                to={`/ressources/${categorieCode}`}
                className="font-medium hover:text-accent-600"
              >
                {categorie?.libelle ?? "…"}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </li>
            <li className="truncate font-semibold text-ink-900" aria-current="page">
              {doc?.titre ?? "…"}
            </li>
          </ol>
        </nav>

        {chargement && (
          <div aria-hidden="true">
            <div className="h-10 w-2/3 animate-pulse rounded bg-ink-100" />
            <div className="mt-4 h-4 w-full animate-pulse rounded bg-ink-100" />
            <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-ink-100" />
            <div className="mt-8 h-40 animate-pulse rounded-2xl bg-ink-100" />
          </div>
        )}

        {!chargement && erreur && (
          <p
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            role="alert"
          >
            {erreur}
          </p>
        )}

        {!chargement && doc && categorie && (
          <article>
            <div className="flex items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-white">
                <FileIcon className="h-5 w-5 text-accent-600" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-3xl leading-tight tracking-tight text-ink-900 md:text-4xl">
                  {doc.titre}
                </h1>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-600">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-ink-200 bg-white p-6">
              <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Format
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">{typeFichier}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Taille
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {formatTaille(doc.taille_octets)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Publié le
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {formatDate(doc.date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Téléchargements
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {doc.nb_telechargements}
                  </dd>
                </div>
              </dl>

              {/* Ancre réelle vers l'endpoint compteur, en nofollow comme dans le HTML prerendu. */}
              <a
                href={urlTelechargement(doc.id)}
                rel="nofollow"
                className="btn-primary mt-6 inline-flex items-center gap-2"
              >
                <DownloadIcon className="h-4 w-4" aria-hidden="true" />
                Télécharger ce document ({typeFichier}, {formatTaille(doc.taille_octets)})
              </a>
            </div>

            {autres.length > 0 && (
              <section className="mt-12">
                <h2 className="font-display text-xl text-ink-900">
                  Autres documents — {categorie.libelle}
                </h2>
                <ul className="mt-4 divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
                  {autres.map((autre) => (
                    <li key={autre.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-ink-600">
                        {libelleExtension(autre.extension)}
                      </span>
                      <Link
                        to={`/ressources/${categorie.code}/${autre.slug}`}
                        className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900 hover:text-accent-600"
                      >
                        {autre.titre}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  to={`/ressources/${categorie.code}`}
                  className="mt-4 inline-block text-sm font-semibold text-accent-600 hover:text-accent-700"
                >
                  Voir toute la catégorie {categorie.libelle}
                </Link>
              </section>
            )}
          </article>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default RessourcesDocumentPage;