import React, { useCallback, useEffect, useMemo, useState } from "react";

import { Link } from "react-router-dom";
import {
  ChevronRightIcon,
  FolderIcon,
  LogOutIcon,
  UploadCloudIcon,
  UserIcon,
} from "lucide-react";

import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import { getArbreRessources, type ArbreNoeud } from "@/lib/api/ressources_api";
import {
  AuthRessourcesProvider,
  useAuthRessources,
} from "@/components/ressources/authRessources";
import { ArbreRessources } from "@/components/ressources/ArbreRessources";
import { RechercheGlobale } from "@/components/ressources/RechercheGlobale";
import { DialogueAuth } from "@/components/ressources/DialogueAuth";
import { DialogueProposer } from "@/components/ressources/DialogueProposer";
import {
  cheminVers,
  messageErreur,
  trouverNoeud,
} from "@/components/ressources/utils";
import { BASE_URL, useSeo } from "@/components/ressources/useSeo";

const DESCRIPTION =
  "Bibliothèque de modèles de documents RH gratuits : contrats, conventions collectives, barèmes de paie et référentiels, classés par catégorie et téléchargeables.";

function Contenu() {
  const { connecte, deconnexion } = useAuthRessources();

  const [arbre, setArbre] = useState<ArbreNoeud[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());
  const [selectionneId, setSelectionneId] = useState<string | null>(null);
  const [dialogueAuth, setDialogueAuth] = useState(false);
  const [dialogueProposer, setDialogueProposer] = useState(false);

  useEffect(() => {
    let annule = false;

    (async () => {
      try {
        const data = await getArbreRessources();
        if (annule) return;
        setArbre(data);
        if (data.length > 0) {
          setSelectionneId(data[0].id);
          setOuverts(new Set([data[0].id]));
        }
      } catch (e) {
        if (!annule) setErreur(messageErreur(e));
      } finally {
        if (!annule) setChargement(false);
      }
    })();

    return () => {
      annule = true;
    };
  }, []);

  const basculer = useCallback((id: string) => {
    setOuverts((prec) => {
      const suivant = new Set(prec);
      if (suivant.has(id)) suivant.delete(id);
      else suivant.add(id);
      return suivant;
    });
  }, []);

  // Recherche globale : on déplie et on surligne la branche, sans quitter l'index.
  const ouvrirCategorie = useCallback(
    (categorieId: string) => {
      const chemin = cheminVers(arbre, categorieId);
      if (chemin) setOuverts((prec) => new Set([...prec, ...chemin]));
      setSelectionneId(categorieId);
    },
    [arbre],
  );

  const selection = useMemo(
    () => (selectionneId ? trouverNoeud(arbre, selectionneId) : null),
    [arbre, selectionneId],
  );

  const canonical = `${BASE_URL}/ressources`;

  const jsonLd = useMemo(() => {
    if (arbre.length === 0) return [];
    return [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Ressources RH",
        description: DESCRIPTION,
        url: canonical,
        isPartOf: { "@type": "WebSite", name: "RH Manager", url: BASE_URL },
      },
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Catégories de ressources RH",
        itemListElement: arbre.map((n, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.libelle,
          url: `${BASE_URL}/ressources/${n.code}`,
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Ressources RH",
            item: canonical,
          },
        ],
      },
    ];
  }, [arbre, canonical]);

  useSeo({
    title: "Ressources RH — Modèles et documents RH gratuits — RH Manager",
    description: DESCRIPTION,
    canonical,
    jsonLd,
  });

  return (
    <div className="min-h-screen w-full bg-ink-50 text-ink-900">
      <Header />

      <main className="mx-auto max-w-7xl px-6 py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="label-micro">Ressources RH</div>
            <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-5xl">
              Bibliothèque de documents RH
            </h1>
            <p className="mt-3 text-base leading-relaxed text-ink-600">
              Textes, conventions, modèles et référentiels classés par catégorie.
              Tout document proposé est publié après validation.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {connecte ? (
              <button
                type="button"
                onClick={deconnexion}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50"
              >
                <LogOutIcon className="h-4 w-4" aria-hidden="true" />
                Se déconnecter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDialogueAuth(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50"
              >
                <UserIcon className="h-4 w-4" aria-hidden="true" />
                Compte contributeur
              </button>
            )}

            <button
              type="button"
              onClick={() => setDialogueProposer(true)}
              disabled={!selection}
              className="btn-primary inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <UploadCloudIcon className="h-4 w-4" aria-hidden="true" />
              Proposer un document
            </button>
          </div>
        </div>

        <div className="mb-8 max-w-2xl">
          <RechercheGlobale onOuvrirCategorie={ouvrirCategorie} />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            {/* ArbreRessources n'expose pas de prop onSelect : chaque nœud est déjà
                un <Link to={`/ressources/:code`}>, c'est ce lien que le crawler suit. */}
            <ArbreRessources
              arbre={arbre}
              chargement={chargement}
              erreur={erreur}
              selectionneId={selectionneId}
              ouverts={ouverts}
              onToggle={basculer}
              onOuvrirTous={(ids) => setOuverts(new Set(ids))}
              onToutReplier={() => setOuverts(new Set())}
            />
          </aside>

          {/* Index des catégories : maillage interne réel vers chaque page catégorie.
              Les documents ne sont pas listés ici, ils le sont sur /ressources/:categorieCode
              (pas de contenu dupliqué entre l'index et la page catégorie). */}
          <section aria-label="Catégories de ressources">
            {chargement && (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <li
                    key={i}
                    className="h-32 animate-pulse rounded-xl border border-ink-200 bg-white"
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

            {!chargement && !erreur && arbre.length === 0 && (
              <p className="rounded-xl border border-dashed border-ink-300 bg-white p-10 text-center text-sm text-ink-500">
                Aucune catégorie publiée pour le moment.
              </p>
            )}

            {!chargement && !erreur && arbre.length > 0 && (
              <div className="space-y-6">
                {arbre.map((racine) => (
                  <article
                    key={racine.id}
                    className="rounded-2xl border border-ink-200 bg-white p-5"
                  >
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-ink-50">
                        <FolderIcon
                          className="h-4 w-4 text-accent-600"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-xl text-ink-900">
                          <Link
                            to={`/ressources/${racine.code}`}
                            className="hover:text-accent-600"
                          >
                            {racine.libelle}
                          </Link>
                        </h2>
                        {racine.description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
                            {racine.description}
                          </p>
                        )}
                        <p className="mt-2 text-xs font-semibold text-ink-500">
                          {racine.nb_documents} document
                          {racine.nb_documents > 1 ? "s" : ""} publié
                          {racine.nb_documents > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    {racine.enfants.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 border-t border-ink-100 pt-4 sm:grid-cols-2">
                        {racine.enfants.map((enfant) => (
                          <li key={enfant.id}>
                            <Link
                              to={`/ressources/${enfant.code}`}
                              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-700 transition-colors duration-150 hover:bg-ink-50 hover:text-accent-600"
                            >
                              <ChevronRightIcon
                                className="h-3.5 w-3.5 shrink-0 text-ink-400"
                                aria-hidden="true"
                              />
                              <span className="min-w-0 flex-1 truncate font-medium">
                                {enfant.libelle}
                              </span>
                              <span className="shrink-0 rounded-full bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">
                                {enfant.nb_documents}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}

                    <Link
                      to={`/ressources/${racine.code}`}
                      className="mt-4 inline-block text-sm font-semibold text-accent-600 hover:text-accent-700"
                    >
                      Voir les documents — {racine.libelle}
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />

      <DialogueAuth
        ouvert={dialogueAuth}
        onFermer={() => setDialogueAuth(false)}
      />

      {selection && (
        <DialogueProposer
          ouvert={dialogueProposer}
          onFermer={() => setDialogueProposer(false)}
          categorieId={selection.id}
          categorieLibelle={selection.libelle}
          typesSuggeres={selection.types_suggeres ?? null}
          onDemanderConnexion={() => {
            setDialogueProposer(false);
            setDialogueAuth(true);
          }}
        />
      )}
    </div>
  );
}

export function RessourcesPage() {
  return (
    <AuthRessourcesProvider>
      <Contenu />
    </AuthRessourcesProvider>
  );
}

export default RessourcesPage;