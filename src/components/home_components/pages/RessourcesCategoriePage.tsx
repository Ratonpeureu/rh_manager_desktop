import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronRightIcon, DownloadIcon, FileIcon, InboxIcon, UploadCloudIcon } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import {
  getArbreRessources,
  getCategorieParCode,
  urlTelechargement,
  type ArbreNoeud,
  type CategorieDetail,
  type DocumentCategorie,
} from "@/lib/api/ressources_api";
import { AuthRessourcesProvider } from "@/components/ressources/authRessources";
import { ArbreRessources } from "@/components/ressources/ArbreRessources";
import { DialogueAuth } from "@/components/ressources/DialogueAuth";
import { DialogueProposer } from "@/components/ressources/DialogueProposer";
import {
  cheminVers,
  descriptionCategorie,
  formatDate,
  formatTaille,
  libelleExtension,
  messageErreur,
  tousLesIds,
} from "@/components/ressources/utils";
import { BASE_URL, useSeo } from "@/components/ressources/useSeo";

function Contenu() {
  const { categorieCode = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const page = Math.max(1, Number(params.get("page") ?? 1));

  const [arbre, setArbre] = useState<ArbreNoeud[]>([]);
  const [categorie, setCategorie] = useState<CategorieDetail | null>(null);
  const [documents, setDocuments] = useState<DocumentCategorie[]>([]);
  const [chargement, setChargement] = useState(true);
  const [introuvable, setIntrouvable] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());
  const [dialogueAuth, setDialogueAuth] = useState(false);
  const [dialogueProposer, setDialogueProposer] = useState(false);

  useEffect(() => {
    let annule = false;
    getArbreRessources()
      .then((data) => {
        if (!annule) setArbre(data);
      })
      .catch(() => undefined);
    return () => {
      annule = true;
    };
  }, []);

  useEffect(() => {
    let annule = false;
    setChargement(true);
    setErreur(null);
    setIntrouvable(false);
    getCategorieParCode(categorieCode, page)
      .then((rep) => {
        if (annule) return;
        setCategorie(rep.categorie);
        setDocuments(rep.documents);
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
  }, [categorieCode, page]);

  // Déplie la branche courante dès que l'arbre et la catégorie sont connus.
  useEffect(() => {
    if (!categorie || arbre.length === 0) return;
    const chemin = cheminVers(arbre, categorie.id);
    if (chemin) setOuverts((prec) => new Set([...prec, ...chemin]));
  }, [arbre, categorie]);

  const basculer = useCallback((id: string) => {
    setOuverts((prec) => {
      const suivant = new Set(prec);
      if (suivant.has(id)) suivant.delete(id);
      else suivant.add(id);
      return suivant;
    });
  }, []);

  const canonical = `${BASE_URL}/ressources/${categorieCode}`;
  const description = categorie
    ? descriptionCategorie(categorie.libelle, categorie.description)
    : "";

  const jsonLd = useMemo(() => {
    if (!categorie) return [];
    return [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: categorie.libelle,
        description,
        url: canonical,
        isPartOf: { "@type": "WebSite", name: "RH Manager", url: BASE_URL },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ressources RH", item: `${BASE_URL}/ressources` },
          { "@type": "ListItem", position: 2, name: categorie.libelle, item: canonical },
        ],
      },
    ];
  }, [categorie, description, canonical]);

  useSeo({
    title: categorie
      ? `${categorie.libelle} — Modèles et documents RH gratuits — RH Manager`
      : "Ressources RH — RH Manager",
    description:
      description ||
      "Bibliothèque de modèles de documents RH, conventions collectives et barèmes de paie.",
    // Les pages 2+ pointent leur canonical sur la page 1 : pas de listing dupliqué indexé.
    canonical,
    jsonLd,
    // Catégorie inconnue ou page de pagination : jamais indexée.
    noindex: introuvable || page > 1,
  });

  if (introuvable) {
    return (
      <div className="min-h-screen w-full bg-ink-50 text-ink-900">
        <Header />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="font-display text-3xl text-ink-900">Catégorie introuvable</h1>
          <p className="mt-3 text-base text-ink-600">
            Cette catégorie de ressources n'existe pas ou a été renommée.
          </p>
          <Link
            to="/ressources"
            className="btn-primary mt-6 inline-flex items-center gap-1.5"
          >
            Retour aux ressources RH
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-ink-50 text-ink-900">
      <Header />
      <main className="mx-auto max-w-7xl px-6 py-14">
        <nav aria-label="Fil d'Ariane" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
            <li>
              <Link to="/ressources" className="font-medium hover:text-accent-600">
                Ressources RH
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </li>
            <li className="font-semibold text-ink-900" aria-current="page">
              {categorie?.libelle ?? "…"}
            </li>
          </ol>
        </nav>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-5xl">
              {categorie?.libelle ?? "Chargement…"}
            </h1>
            {categorie && (
              <p className="mt-3 text-base leading-relaxed text-ink-600">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDialogueProposer(true)}
            disabled={!categorie}
            className="btn-primary inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <UploadCloudIcon className="h-4 w-4" aria-hidden="true" />
            Proposer un document
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <ArbreRessources
              arbre={arbre}
              chargement={arbre.length === 0}
              erreur={null}
              selectionneId={categorie?.id ?? null}
              ouverts={ouverts}
              onToggle={basculer}
              onOuvrirTous={(ids) => setOuverts(new Set(ids))}
              onToutReplier={() => setOuverts(new Set())}
              onSelect={(n) => navigate(`/ressources/${n.code}`)}
            />
          </aside>

          <section>
            {categorie?.types_suggeres && categorie.types_suggeres.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-1.5">
                {categorie.types_suggeres.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-ink-200 bg-white px-2 py-0.5 text-xs text-ink-600"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {chargement && (
              <ul className="space-y-3" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <li
                    key={i}
                    className="h-20 animate-pulse rounded-xl border border-ink-200 bg-white"
                  />
                ))}
              </ul>
            )}

            {!chargement && erreur && (
              <p
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                role="alert"
              >
                {erreur}
              </p>
            )}

            {!chargement && !erreur && documents.length === 0 && (
              <div className="rounded-xl border border-dashed border-ink-300 bg-white p-10 text-center">
                <InboxIcon className="mx-auto h-6 w-6 text-ink-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-ink-900">
                  Aucun document publié dans cette catégorie
                </p>
                <p className="mt-1 text-sm text-ink-500">
                  Proposez le premier : il sera publié après validation.
                </p>
              </div>
            )}

            {!chargement && !erreur && documents.length > 0 && (
              <>
                <ul className="space-y-3">
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-start gap-4 rounded-xl border border-ink-200 bg-white p-4 transition-colors duration-150 hover:border-ink-300"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-ink-50">
                        <FileIcon className="h-4 w-4 text-accent-600" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {/* Vrai <a> : c'est ce lien que le crawler suit vers la page document. */}
                        <h2 className="text-sm font-semibold">
                          <Link
                            to={`/ressources/${categorieCode}/${doc.slug}`}
                            className="text-ink-900 hover:text-accent-600"
                          >
                            {doc.titre}
                          </Link>
                        </h2>
                        {doc.description && (
                          <p className="mt-1 line-clamp-2 text-sm text-ink-600">
                            {doc.description}
                          </p>
                        )}
                        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                          <span className="font-semibold uppercase">
                            {libelleExtension(doc.extension)}
                          </span>
                          <span>{formatTaille(doc.taille_octets)}</span>
                          <span>{formatDate(doc.date)}</span>
                          <span>{doc.nb_telechargements} téléchargements</span>
                        </p>
                      </div>
                      <a
                        href={urlTelechargement(doc.id)}
                        rel="nofollow"
                        aria-label={`Télécharger ${doc.titre}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-2 text-xs font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                      >
                        <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Télécharger
                      </a>
                    </li>
                  ))}
                </ul>

                {/* Pagination en URL (?page=N) : chaque page reste atteignable par un lien. */}
                <div className="mt-6 flex items-center gap-3">
                  {page > 1 && (
                    <Link
                      to={`/ressources/${categorieCode}${page - 1 > 1 ? `?page=${page - 1}` : ""}`}
                      className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-ink-50"
                    >
                      Page précédente
                    </Link>
                  )}
                  {documents.length === 50 && (
                    <Link
                      to={`/ressources/${categorieCode}?page=${page + 1}`}
                      className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-ink-50"
                    >
                      Page suivante
                    </Link>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </main>
      <Footer />

      <DialogueAuth ouvert={dialogueAuth} onFermer={() => setDialogueAuth(false)} />
      {categorie && (
        <DialogueProposer
          ouvert={dialogueProposer}
          onFermer={() => setDialogueProposer(false)}
          categorieId={categorie.id}
          categorieLibelle={categorie.libelle}
          typesSuggeres={categorie.types_suggeres}
          onDemanderConnexion={() => {
            setDialogueProposer(false);
            setDialogueAuth(true);
          }}
        />
      )}
    </div>
  );
}

export function RessourcesCategoriePage() {
  return (
    <AuthRessourcesProvider>
      <Contenu />
    </AuthRessourcesProvider>
  );
}

export default RessourcesCategoriePage;