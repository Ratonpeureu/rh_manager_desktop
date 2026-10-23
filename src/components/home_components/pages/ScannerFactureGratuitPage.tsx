import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRightIcon } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import { genererPdfFacturePublique } from "@/lib/api/facturation_public";
import { BASE_URL, useSeo } from "@/components/ressources/useSeo";
import {
  IndicateurEtapes,
  type EtapeOutil,
} from "@/components/facturation_public/IndicateurEtapes";
import { AvantApres } from "@/components/facturation_public/AvantApres";
import { ZoneDepotFacture } from "@/components/facturation_public/ZoneDepotFacture";
import { RapportScan } from "@/components/facturation_public/RapportScan";
import { FormulaireFacture } from "@/components/facturation_public/FormulaireFacture";
import { EtapeTelechargement } from "@/components/facturation_public/EtapeTelechargement";
import { StatsPubliques } from "@/components/facturation_public/StatsPubliques";
import {
  FAQ_SEO,
  ETAPES_SEO,
  SectionsSeo,
} from "@/components/facturation_public/SectionsSeo";
import { useScanFacture } from "@/components/facturation_public/useScanFacture";
import {
  formulaireVide,
  messageErreur,
  prefillDepuisScan,
  versBodyPdf,
  type FormulaireFacturePublique,
} from "@/components/facturation_public/utils";

const DESCRIPTION =
  "Scannez la photo d'une facture et obtenez un PDF conforme en quelques secondes. Outil gratuit, sans compte, sans stockage : extraction automatique des lignes, des totaux et de la classification OHADA.";

export function ScannerFactureGratuitPage() {
  const [etape, setEtape] = useState<EtapeOutil>("depot");
  const [formulaire, setFormulaire] = useState<FormulaireFacturePublique>(
    formulaireVide(),
  );
  const [pdfEnCours, setPdfEnCours] = useState(false);
  const [erreurPdf, setErreurPdf] = useState<string | null>(null);
  const [nomFichier, setNomFichier] = useState<string | null>(null);
  const [urlPdf, setUrlPdf] = useState<string | null>(null);

  const scan = useScanFacture();

  // ── URL blob : une seule vivante à la fois, révoquée au démontage ──
  const urlPdfRef = useRef<string | null>(null);
  const libererPdf = () => {
    if (urlPdfRef.current) {
      URL.revokeObjectURL(urlPdfRef.current);
      urlPdfRef.current = null;
    }
    setUrlPdf(null);
  };
  useEffect(() => {
    return () => {
      if (urlPdfRef.current) URL.revokeObjectURL(urlPdfRef.current);
    };
  }, []);

  // ── Focus + scroll sur l'étape courante à chaque changement d'étape ──
  const zoneEtape = useRef<HTMLDivElement>(null);
  const premierRendu = useRef(true);
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    const el = zoneEtape.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [etape]);

  // Dès que le backend renvoie SUCCESS, on passe à l'étape de correction.
  useEffect(() => {
    if (scan.etat === "pret" && scan.resultat) {
      setFormulaire(prefillDepuisScan(scan.resultat));
      setEtape("correction");
    }
  }, [scan.etat, scan.resultat]);

  const genererPdf = async (valeurs: FormulaireFacturePublique) => {
    setPdfEnCours(true);
    setErreurPdf(null);
    try {
      const { blob, filename } = await genererPdfFacturePublique(
        versBodyPdf(valeurs),
      );
      libererPdf();
      const url = URL.createObjectURL(blob);
      urlPdfRef.current = url;
      setUrlPdf(url);
      setNomFichier(filename);
      setEtape("telechargement");
    } catch (e) {
      setErreurPdf(messageErreur(e));
    } finally {
      setPdfEnCours(false);
    }
  };

  const recommencer = () => {
    scan.reinitialiser();
    libererPdf();
    setFormulaire(formulaireVide());
    setErreurPdf(null);
    setNomFichier(null);
    setEtape("depot");
  };

  const canonical = `${BASE_URL}/outils/scanner-facture-gratuit`;

  const jsonLd = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Scanner de facture gratuit — RH Manager",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: canonical,
        description: DESCRIPTION,
        inLanguage: "fr",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "XOF" },
        publisher: {
          "@type": "Organization",
          name: "RH Manager",
          url: BASE_URL,
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: "Scanner une facture et générer un PDF gratuitement",
        description: DESCRIPTION,
        inLanguage: "fr",
        step: ETAPES_SEO.map((e, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: e.titre,
          text: e.texte,
          url: `${canonical}#etape-${i + 1}`,
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ_SEO.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.reponse },
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Outils gratuits",
            item: `${BASE_URL}/outils`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Scanner de facture gratuit",
            item: canonical,
          },
        ],
      },
    ],
    [canonical],
  );

  useSeo({
    title:
      "Scanner de facture gratuit — Photo en facture PDF en 30 secondes — RH Manager",
    description: DESCRIPTION,
    canonical,
    jsonLd,
  });

  return (
    <div className="min-h-screen w-full bg-ink-50 text-ink-900">
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-14">
        <nav aria-label="Fil d'Ariane" className="mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
            <li>
              <Link to="/" className="font-medium hover:text-accent-600">
                Acceuil
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </li>
            <li className="font-semibold text-ink-900" aria-current="page">
              Scanner de facture
            </li>
          </ol>
        </nav>

        <header className="max-w-3xl">
          <div className="label-micro">Outil gratuit</div>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-5xl">
            Scanner de facture gratuit
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-600">
            Prenez la photo d'une facture : les données sont extraites
            automatiquement, vous les corrigez, et le PDF est généré par nos
            serveurs. Sans compte, sans carte bancaire, sans stockage de vos
            documents.
          </p>
          <div className="mt-4">
            <StatsPubliques />
          </div>
        </header>

        {/* Illustrations avant / après — visibles seulement avant l'envoi,
            pour montrer le résultat sans encombrer le parcours ensuite. */}
        {etape === "depot" && (
          <div className="mt-10">
            <AvantApres
              onEssayer={() => {
                const el = zoneEtape.current;
                if (!el) return;
                el.scrollIntoView({ behavior: "smooth", block: "start" });
                el.focus({ preventScroll: true });
              }}
            />
          </div>
        )}

        <div className="mt-10 border-y border-ink-200 py-5">
          <IndicateurEtapes etape={etape} />
        </div>

        <div
          ref={zoneEtape}
          tabIndex={-1}
          className="mt-8 scroll-mt-24 outline-none"
        >
          {etape === "depot" && (
            <ZoneDepotFacture
              etat={scan.etat}
              statut={scan.statut}
              erreur={scan.erreur}
              onFichier={(file) => scan.lancer(file)}
              onSaisieManuelle={() => {
                setFormulaire(formulaireVide());
                setEtape("correction");
              }}
              onReessayer={scan.reinitialiser}
            />
          )}

          {etape === "correction" && (
            <div className="space-y-8">
              {scan.resultat && <RapportScan resultat={scan.resultat} />}
              <FormulaireFacture
                valeurs={formulaire}
                onChange={setFormulaire}
                onSoumettre={() => genererPdf(formulaire)}
                onRetour={recommencer}
                enCours={pdfEnCours}
                erreur={erreurPdf}
              />
            </div>
          )}

          {etape === "telechargement" && (
            <EtapeTelechargement
              nomFichier={nomFichier}
              urlPdf={urlPdf}
              erreur={erreurPdf}
              onModifier={() => {
                setErreurPdf(null);
                setEtape("correction");
              }}
              onNouvelleFacture={recommencer}
            />
          )}
        </div>

        <SectionsSeo />
      </main>
      <Footer />
    </div>
  );
}

export default ScannerFactureGratuitPage;