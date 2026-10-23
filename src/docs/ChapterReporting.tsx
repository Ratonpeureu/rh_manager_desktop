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
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 11 — MASSE SALARIALE
   ════════════════════════════════════════════════════════════════ */
export function Chapter11Masse() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-11">
        <SectionTitle
          step="11"
          eyebrow="Vue comptable"
          title="La masse salariale en un coup d'œil"
          description="Tous les bulletins de la période sont agrégés en une vue synthétique. Idéal pour préparer le budget, dialoguer avec la direction et alimenter la comptabilité."
          Icon={PiggyBank}
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
        />

        <div className="doc-prose">
          <p>
            Sur la page <em>Masse salariale</em>, vous saisissez une période
            (AAAA-MM) et le système calcule en temps réel tous les agrégats. Les
            chiffres présentés correspondent strictement aux bulletins existants —
            vous voyez exactement ce qui a été calculé.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="panel p-5">
            <div className="label-micro mb-3">Indicateurs principaux</div>
            <div className="space-y-1.5">
              <KV label="Salaire brut total" value="Somme des bruts" bold />
              <KV label="Net total versé" value="Somme des nets à payer" bold />
              <KV
                label="Cotisations salariales"
                value="IPRES + CSS + TRIMF + IR (côté employé)"
              />
              <KV
                label="Cotisations patronales"
                value="IPRES + CSS + AT/PF (côté employeur)"
              />
              <KV
                label="Coût total entreprise"
                value="Brut + cotisations patronales"
                bold
              />
            </div>
          </div>
          <div className="panel p-5">
            <div className="label-micro mb-3">Détails analytiques</div>
            <div className="space-y-1.5">
              <KV
                label="Total primes imposables"
                value="Toutes catégories confondues"
              />
              <KV label="Total indemnités exonérées" value="Transport, repas…" />
              <KV label="Total TRIMF" value="Taxe représentative cumulée" />
              <KV label="Total IR retenu" value="Impôt sur le revenu" />
              <KV label="Total avances déduites" value="Avances + acomptes" />
              <KV label="Nombre de bulletins" value="Pour la période" />
            </div>
          </div>
        </div>

        <Callout variant="info" title="Ventilations disponibles">
          <p>
            Selon ce que retourne le moteur, vous obtenez aussi des répartitions{' '}
            <strong>par catégorie de règle</strong>,
            <strong> par département</strong> et <strong>par statut</strong>{' '}
            (combien de bulletins en brouillon, en validation RH, validés Compta,
            payés). Pratique pour vérifier qu'aucun salaire ne traîne en brouillon
            avant la fin du mois.
          </p>
        </Callout>

        <Callout variant="tip" title="Export Excel récapitulatif">
          <p>
            Une fonction d'export génère un classeur Excel professionnel avec deux
            feuilles :
          </p>
          <ul className="mt-2 space-y-1 text-[13.5px]">
            <li>
              <strong>Paie {`{mois}`}</strong> — Une ligne par employé, avec
              identité, temps, brut détaillé, cotisations salariales et
              patronales, net, mode de paiement et{' '}
              <em>une colonne par prime appliquée</em>.
            </li>
            <li>
              <strong>Résumé</strong> — Totaux globaux, masse salariale nette,
              coût employeur.
            </li>
          </ul>
          <p className="mt-2">
            Les coordonnées bancaires sont déchiffrées <strong>uniquement</strong>{' '}
            au moment de l'export.
          </p>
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
          eyebrow="Travailler moins, contrôler plus"
          title="Les automatisations mensuelles"
          description="Programmez la génération des bulletins, l'envoi de l'export Excel à la comptabilité, et la production de rapports comparatifs. Tout part automatiquement, le jour et à l'heure choisis."
          Icon={Zap}
          gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
        />

        <div className="doc-prose">
          <p>
            La page <em>Automatisations</em> propose deux niveaux : un{' '}
            <strong>lancement immédiat</strong>
            (« Lancer maintenant ») et des{' '}
            <strong>planifications récurrentes</strong> qui s'exécutent
            automatiquement chaque mois. Vous pouvez tout combiner.
          </p>
        </div>

        {/* 4 types de tâches */}
        <div>
          <div className="label-micro mb-3">Les 4 tâches automatisables</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AutoCard
              Icon={FilePlus2}
              gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
              code="generer_bulletins"
              title="Génération des bulletins"
              desc="Crée les brouillons pour tous les employés actifs (ou ciblés). À programmer typiquement le 25 ou le 26 du mois."
            />
            <AutoCard
              Icon={FileSpreadsheet}
              gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
              code="export_excel_paie"
              title="Export Excel récapitulatif"
              desc="Génère le fichier Excel complet et l'envoie par email à la comptabilité. À programmer après la validation RH."
            />
            <AutoCard
              Icon={BarChart3}
              gradient="linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)"
              code="rapport_comparatif"
              title="Rapport comparatif mensuel"
              desc="Compare le mois en cours avec le mois précédent, employé par employé, sur les critères que vous choisissez."
            />
            <AutoCard
              Icon={Users2}
              gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
              code="comparatif_profils"
              title="Comparatif inter-profils"
              desc="Compare les moyennes salariales entre les différents postes ou profils de l'entreprise."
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
              <div className="label-micro">Programmation</div>
              <div className="font-display text-lg font-bold text-ink-900">
                Quand l'automatisation se déclenche
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KV label="Jour du mois" value="1 à 28" bold />
            <KV label="Heure d'exécution" value="HH:MM (Africa/Dakar)" bold />
            <KV label="État" value="Active / Désactivée" bold />
          </div>
          <p className="mt-3 text-[13px] text-ink-600">
            Vous pouvez désactiver temporairement une planification sans la
            supprimer. Pratique en période de vacances ou de gel des effectifs.
          </p>
        </div>

        <Callout variant="info" title="Périmètre ciblé">
          <p>
            Chaque planification peut être restreinte à un{' '}
            <strong>sous-ensemble</strong> : régimes spécifiques (ex: seulement
            les cadres), postes ciblés (ex: comparatif uniquement pour les
            développeurs), ou liste d'employés précise. Par défaut, tous les
            employés actifs sont concernés.
          </p>
        </Callout>

        <Callout variant="tip" title="Envoi par email" Icon={Mail}>
          <p>
            Cochez <Pill tone="accent">Envoyer par email</Pill> pour que le
            résultat (Excel, PDF de rapport) soit expédié à la fin du traitement.
            Précisez les destinataires (séparés par des virgules) ou laissez vide
            pour utiliser l'email RH par défaut de l'entreprise.
          </p>
        </Callout>

        <Callout
          variant="example"
          title="Scénario type — automation complète d'une PME"
        >
          <ul className="mt-2 space-y-2 text-[14px]">
            <li>
              <Pill tone="accent">Le 25 à 06:00</Pill> — Génération automatique
              des bulletins en brouillon pour tous les actifs.
            </li>
            <li>
              <Pill tone="info">Le 26 à 09:00</Pill> — Le RH valide manuellement
              les bulletins.
            </li>
            <li>
              <Pill tone="success">Le 27 à 07:00</Pill> — Export Excel envoyé à{' '}
              <code>compta@entreprise.sn</code>.
            </li>
            <li>
              <Pill tone="danger">Le 28 à 08:00</Pill> — Rapport comparatif Mois N
              vs N-1 envoyé à la direction.
            </li>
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
