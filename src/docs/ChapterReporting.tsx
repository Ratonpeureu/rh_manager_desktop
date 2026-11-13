import React from 'react'
import {
  PiggyBank,
  Zap,
  Mail,
  BarChart3,
  FileSpreadsheet,
  FilePlus2,
  Calendar,
  Users2,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  KV,
  Pill,
  IconTile,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 11 — MASSE SALARIALE
   ════════════════════════════════════════════════════════════════ */
export function Chapter11Masse() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-11">
        <SectionTitle
          step="11"
          eyebrow={tt("Vue comptable")}
          title={tt("La masse salariale en un coup d'œil")}
          description={tt("Tous les bulletins de la période sont agrégés en une vue synthétique. Idéal pour préparer le budget, dialoguer avec la direction et alimenter la comptabilité.")}
          Icon={PiggyBank}
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
        />

        <div className="doc-prose">
          <p>{tt("Sur la page")}{" "}<em>{tt("Masse salariale")}</em>{tt(", vous saisissez une période (AAAA-MM) et le système calcule en temps réel tous les agrégats. Les chiffres présentés correspondent strictement aux bulletins existants — vous voyez exactement ce qui a été calculé.")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="panel p-5">
            <div className="label-micro mb-3">{tt("Indicateurs principaux")}</div>
            <div className="space-y-1.5">
              <KV label={tt("Salaire brut total")} value="Somme des bruts" bold />
              <KV label={tt("Net total versé")} value="Somme des nets à payer" bold />
              <KV
                label={tt("Cotisations salariales")}
                value="IPRES + CSS + TRIMF + IR (côté employé)"
              />
              <KV
                label={tt("Cotisations patronales")}
                value="IPRES + CSS + AT/PF (côté employeur)"
              />
              <KV
                label={tt("Coût total entreprise")}
                value="Brut + cotisations patronales"
                bold
              />
            </div>
          </div>
          <div className="panel p-5">
            <div className="label-micro mb-3">{tt("Détails analytiques")}</div>
            <div className="space-y-1.5">
              <KV
                label={tt("Total primes imposables")}
                value="Toutes catégories confondues"
              />
              <KV label={tt("Total indemnités exonérées")} value="Transport, repas…" />
              <KV label={tt("Total TRIMF")} value="Taxe représentative cumulée" />
              <KV label={tt("Total IR retenu")} value="Impôt sur le revenu" />
              <KV label={tt("Total avances déduites")} value="Avances + acomptes" />
              <KV label={tt("Nombre de bulletins")} value="Pour la période" />
            </div>
          </div>
        </div>

        <Callout variant="info" title={tt("Ventilations disponibles")}>
          <p>{tt("Selon ce que retourne le moteur, vous obtenez aussi des répartitions")}{" "}<strong>{tt("par catégorie de règle")}</strong>,
            <strong>{" "}{tt("par département")}</strong> et <strong>{tt("par statut")}</strong>{" "}{tt("(combien de bulletins en brouillon, en validation RH, validés Compta, payés). Pratique pour vérifier qu'aucun salaire ne traîne en brouillon avant la fin du mois.")}</p>
        </Callout>

        <Callout variant="tip" title={tt("Export Excel récapitulatif")}>
          <p>{tt("Une fonction d'export génère un classeur Excel professionnel avec deux feuilles :")}</p>
          <ul className="mt-2 space-y-1 text-[13.5px]">
            <li>
              <strong>{tt("Paie")}{" "}{tt("{mois}")}</strong>{" "}{tt("— Une ligne par employé, avec identité, temps, brut détaillé, cotisations salariales et patronales, net, mode de paiement et")}{" "}<em>{tt("une colonne par prime appliquée")}</em>.
            </li>
            <li>
              <strong>{tt("Résumé")}</strong>{" "}{tt("— Totaux globaux, masse salariale nette, coût employeur.")}</li>
          </ul>
          <p className="mt-2">{tt("Les coordonnées bancaires sont déchiffrées")}{" "}<strong>uniquement</strong>{" "}{tt("au moment de l'export.")}</p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 12 — AUTOMATISATIONS
   ════════════════════════════════════════════════════════════════ */
export function Chapter12Automatisations() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-12">
        <SectionTitle
          step="12"
          eyebrow={tt("Travailler moins, contrôler plus")}
          title={tt("Les automatisations mensuelles")}
          description={tt("Programmez la génération des bulletins, l'envoi de l'export Excel à la comptabilité, et la production de rapports comparatifs. Tout part automatiquement, le jour et à l'heure choisis.")}
          Icon={Zap}
          gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
        />

        <div className="doc-prose">
          <p>{tt("La page")}{" "}<em>{tt("Automatisations")}</em> propose deux niveaux : un{' '}
            <strong>{tt("lancement immédiat")}</strong>{tt("(« Lancer maintenant ») et des")}{" "}<strong>{tt("planifications récurrentes")}</strong>{" "}{tt("qui s'exécutent automatiquement chaque mois. Vous pouvez tout combiner.")}</p>
        </div>

        {/* 4 types de tâches */}
        <div>
          <div className="label-micro mb-3">{tt("Les 4 tâches automatisables")}</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AutoCard
              Icon={FilePlus2}
              gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
              code="generer_bulletins"
              title={tt("Génération des bulletins")}
              desc={tt("Crée les brouillons pour tous les employés actifs (ou ciblés). À programmer typiquement le 25 ou le 26 du mois.")}
            />
            <AutoCard
              Icon={FileSpreadsheet}
              gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
              code="export_excel_paie"
              title={tt("Export Excel récapitulatif")}
              desc={tt("Génère le fichier Excel complet et l'envoie par email à la comptabilité. À programmer après la validation RH.")}
            />
            <AutoCard
              Icon={BarChart3}
              gradient="linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)"
              code="rapport_comparatif"
              title={tt("Rapport comparatif mensuel")}
              desc={tt("Compare le mois en cours avec le mois précédent, employé par employé, sur les critères que vous choisissez.")}
            />
            <AutoCard
              Icon={Users2}
              gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
              code="comparatif_profils"
              title={tt("Comparatif inter-profils")}
              desc={tt("Compare les moyennes salariales entre les différents postes ou profils de l'entreprise.")}
            />
          </div>
        </div>

        {/* Déclenchement */}
        <div className="panel p-5">
          <div className="flex items-center gap-3 mb-4">
            <IconTile
              Icon={Calendar}
              gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
              size="md"
            />
            <div>
              <div className="label-micro">{tt("Programmation")}</div>
              <div className="font-display text-lg font-bold text-ink-900">{tt("Quand l'automatisation se déclenche")}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KV label={tt("Jour du mois")} value="1 à 28" bold />
            <KV label={tt("Heure d'exécution")} value="HH:MM (Africa/Dakar)" bold />
            <KV label={tt("État")} value="Active / Désactivée" bold />
          </div>
          <p className="mt-3 text-[13px] text-ink-600">{tt("Vous pouvez désactiver temporairement une planification sans la supprimer. Pratique en période de vacances ou de gel des effectifs.")}</p>
        </div>

        <Callout variant="info" title={tt("Périmètre ciblé")}>
          <p>{tt("Chaque planification peut être restreinte à un")}{" "}<strong>sous-ensemble</strong>{" "}{tt(": régimes spécifiques (ex: seulement les cadres), postes ciblés (ex: comparatif uniquement pour les développeurs), ou liste d'employés précise. Par défaut, tous les employés actifs sont concernés.")}</p>
        </Callout>

        <Callout variant="tip" title={tt("Envoi par email")} Icon={Mail}>
          <p>{tt("Cochez")}{" "}<Pill tone="accent">{tt("Envoyer par email")}</Pill>{" "}{tt("pour que le résultat (Excel, PDF de rapport) soit expédié à la fin du traitement. Précisez les destinataires (séparés par des virgules) ou laissez vide pour utiliser l'email RH par défaut de l'entreprise.")}</p>
        </Callout>

        <Callout
          variant="example"
          title={tt("Scénario type — automation complète d'une PME")}
        >
          <ul className="mt-2 space-y-2 text-[14px]">
            <li>
              <Pill tone="accent">{tt("Le 25 à 06:00")}</Pill>{" "}{tt("— Génération automatique des bulletins en brouillon pour tous les actifs.")}</li>
            <li>
              <Pill tone="info">{tt("Le 26 à 09:00")}</Pill>{" "}{tt("— Le RH valide manuellement les bulletins.")}</li>
            <li>
              <Pill tone="success">{tt("Le 27 à 07:00")}</Pill>{" "}{tt("— Export Excel envoyé à")}{" "}<code>compta@entreprise.sn</code>.
            </li>
            <li>
              <Pill tone="danger">{tt("Le 28 à 08:00")}</Pill>{" "}{tt("— Rapport comparatif Mois N vs N-1 envoyé à la direction.")}</li>
          </ul>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function AutoCard({
  Icon,
  gradient,
  code,
  title,
  desc,
}: {
  Icon: any
  gradient: string
  code: string
  title: string
  desc: string
}) {
  return (
    <div className="panel panel-hover p-5">
      <div className="flex items-start gap-3">
        <IconTile Icon={Icon} gradient={gradient} size="md" />
        <div className="min-w-0 flex-1">
          <code className="font-mono text-[10px] font-bold text-ink-500 uppercase">
            {code}
          </code>
          <div className="font-display text-base font-bold text-ink-900 leading-tight">
            {title}
          </div>
          <p className="text-[12.5px] text-ink-600 leading-relaxed mt-1.5">
            {desc}
          </p>
        </div>
      </div>
    </div>
  )
}
