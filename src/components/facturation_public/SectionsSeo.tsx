import React from "react";
import { Link } from "react-router-dom";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import {
  QUOTA_QUOTIDIEN_SCAN_PUBLIC,
  TAILLE_MAX_OCTETS_PUBLIC,
} from "@/lib/api/facturation_public";
import { formatTaille } from "./utils";

export const ETAPES_SEO = [
  {
    titre: "Photographiez ou importez la facture",
    texte:
      "Une photo prise au téléphone suffit. JPEG, PNG ou .webp, jusqu'à " +
      formatTaille(TAILLE_MAX_OCTETS_PUBLIC) +
      ". Aucun compte, aucune installation.",
  },
  {
    titre: "La lecture automatique extrait les données",
    texte:
      "Émetteur, client, dates, lignes et totaux sont détectés, avec un indice de confiance et une classification OHADA du document.",
  },
  {
    titre: "Corrigez et téléchargez le PDF",
    texte:
      "Vous validez ligne par ligne, le serveur recalcule les totaux et renvoie une facture PDF prête à envoyer.",
  },
];

export const FAQ_SEO = [
  {
    question: "Le scanner de facture est-il vraiment gratuit ?",
    reponse: `Oui. Vous pouvez scanner jusqu'à ${QUOTA_QUOTIDIEN_SCAN_PUBLIC} factures par jour sans compte, sans carte bancaire et sans limite de durée. La génération du PDF est illimitée.`,
  },
  {
    question: "Mes factures sont-elles conservées ?",
    reponse:
      "Non. L'image n'est jamais stockée, le résultat de lecture est gardé une heure au maximum le temps que vous le corrigiez, puis purgé automatiquement. Le PDF est généré à la volée et n'est enregistré nulle part.",
  },
  {
    question: "Quels formats d'image sont acceptés ?",
    reponse: `Les images JPEG, PNG et .webp, jusqu'à ${formatTaille(TAILLE_MAX_OCTETS_PUBLIC)}. Une photo nette, prise de face et bien éclairée donne les meilleurs résultats.`,
  },
  {
    question: "Comment sont calculés les montants du PDF ?",
    reponse:
      "Par le serveur, à partir des quantités, prix unitaires HT et taux de TVA que vous validez. Le total HT, la TVA et le TTC sont recalculés à chaque génération, jamais dans le navigateur.",
  },
  {
    question: "La facture générée est-elle conforme OHADA ?",
    reponse:
      "Le document reprend les mentions attendues d'une facture (émetteur, client, NINEA, lignes détaillées, TVA, totaux, QR de contrôle) et le scan propose une classification OHADA du document lu. Pour une gestion comptable complète et archivée, créez un compte RH Manager.",
  },
  {
    question: "Puis-je créer une facture sans photo ?",
    reponse:
      "Oui. L'outil s'utilise aussi comme générateur de facture PDF gratuit : passez directement à la saisie manuelle et remplissez le formulaire.",
  },
  {
    question: "Combien de scans et de PDF puis-je faire sans compte ?",
    reponse: `${QUOTA_QUOTIDIEN_SCAN_PUBLIC} scans par jour et un nombre illimité de PDF, sans créer de compte : zéro coût, zéro inscription.`,
  },
  {
    question: "Que devient le résultat de la lecture ?",
    reponse:
      "Aucune image ni donnée n'est enregistrée en base. Le résultat de lecture expire automatiquement au bout d'une heure, le temps que vous le corrigiez.",
  },
  {
    question: "Comment fonctionne la lecture assistée par IA ?",
    reponse:
      "Elle extrait les lignes et les totaux de la facture photographiée, avec un indice de confiance par champ et une classification OHADA du document.",
  },
];

export function SectionsSeo() {
  return (
    <>
  

      <section aria-labelledby="faq" className="mt-20">
        <div className="label-micro">Questions fréquentes</div>
        <h2
          id="faq"
          className="font-display text-3xl leading-tight tracking-tight text-ink-900"
        >
          Scanner de facture gratuit — FAQ
        </h2>

        <div className="mt-6 divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white">
          {FAQ_SEO.map((f) => (
            <details key={f.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink-900 marker:content-none hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-500 [&::-webkit-details-marker]:hidden">
                {f.question}
                <ChevronDownIcon
                  className="h-4 w-4 shrink-0 text-ink-500 transition-transform duration-150 ease-out group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-3xl px-5 pb-4 text-sm leading-relaxed text-ink-600">
                {f.reponse}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="aller-plus-loin"
        className="mt-20 rounded-2xl border border-ink-200 bg-white p-6 md:p-8"
      >
        <h2 id="aller-plus-loin" className="font-display text-2xl text-ink-900">
          Aller plus loin que le PDF
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-600">
          RH Manager gère la facturation, la paie et les RH au même endroit :
          numérotation continue, suivi des règlements, relances, écritures
          comptables et archivage.
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[
            "Historique et archivage de vos factures",
            "Numérotation et statuts de règlement",
            "Clients, NINEA et conditions enregistrés",
            "Paie, congés et dossiers salariés",
          ].map((t) => (
            <li key={t} className="flex items-start gap-2 text-sm text-ink-700">
              <CheckIcon
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-600"
                aria-hidden="true"
              />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/inscription" className="btn-primary inline-flex">
            Créer un compte gratuit
          </Link>
          <Link
            to="/ressources"
            className="inline-flex items-center rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50"
          >
            Voir les ressources RH gratuites
          </Link>
        </div>
      </section>
    </>
  );
}