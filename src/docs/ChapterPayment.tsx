import React from 'react'
import {
  CreditCard,
  Smartphone,
  Banknote,
  FileCheck2,
  Clock,
  Layers,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  KV,
  Pill,
  CodeBlock,
  IconTile,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 06 — MOYENS DE PAIEMENT
   ════════════════════════════════════════════════════════════════ */
export function Chapter06Paiement() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-06">
        <SectionTitle
          step="06"
          eyebrow="Coordonnées bancaires & mobile money"
          title="Les moyens de paiement, chiffrés de bout en bout"
          description="Chaque employé peut recevoir son salaire de quatre façons. Les coordonnées sensibles sont chiffrées avant d'être stockées — illisibles même pour un administrateur de la base de données."
          Icon={CreditCard}
          gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
        />

        <div className="doc-prose">
          <p>
            Sur la fiche de chaque employé, vous renseignez son{' '}
            <strong>mode principal</strong> de paiement, puis les coordonnées
            correspondantes. Le service comptable récupère ensuite ces
            informations (déchiffrées à la volée) pour générer les ordres de
            virement groupés en fin de mois.
          </p>
        </div>

        {/* 4 modes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PaymentMode
            Icon={CreditCard}
            gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
            code="virement_bancaire"
            title="Virement bancaire"
            fields={[
              ['banque_nom', 'Nom de la banque (CBAO, BICIS, Ecobank…)'],
              ['banque_code', 'Code banque BCEAO'],
              ['agence_code', 'Code agence'],
              ['numero_compte', 'Numéro de compte (chiffré)'],
              ['cle_rib', 'Clé RIB (2 chiffres)'],
              ['iban', 'IBAN international si applicable (chiffré)'],
              ['swift_bic', 'SWIFT / BIC'],
              ['intitule_compte', 'Nom du titulaire si différent'],
            ]}
          />
          <PaymentMode
            Icon={Smartphone}
            gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
            code="mobile_money"
            title="Mobile Money"
            fields={[
              ['operateur_mobile', 'Wave · Orange Money · Free Money · Expresso'],
              ['numero_mobile_money', 'Numéro de téléphone du compte (chiffré)'],
              ['nom_titulaire_mobile', 'Nom du titulaire'],
            ]}
          />
          <PaymentMode
            Icon={Banknote}
            gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
            code="especes"
            title="Espèces"
            fields={[
              [
                'paiement_especes_adresse',
                'Lieu de remise (si différent du siège)',
              ],
            ]}
          />
          <PaymentMode
            Icon={FileCheck2}
            gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
            code="cheque"
            title="Chèque"
            fields={[['cheque_ordre', "Libellé à l'ordre de"]]}
          />
        </div>

        <Callout variant="security" title="Ce que voit la base de données">
          <p>
            Lorsque vous saisissez un numéro de compte ou un IBAN, le système le
            transforme en une chaîne chiffrée commençant par <code>gAAAAA…</code>{' '}
            avant de l'écrire en base. Personne — pas même nos serveurs — ne peut
            le relire <strong>sans la clé Fernet de votre entreprise</strong>,
            elle-même chiffrée par une seconde clé dérivée du secret applicatif
            (voir chapitre 13).
          </p>
        </Callout>

        <Callout variant="tip" title="Export comptable mensuel">
          <p>
            Une fois la paie validée, le service comptable génère l'ordre de
            virement groupé en une opération. Le fichier Excel contient une
            feuille par mode de paiement, avec les coordonnées déchiffrées à la
            volée — uniquement pendant la génération du fichier, jamais stockées
            en clair.
          </p>
        </Callout>

        <div>
          <div className="label-micro mb-3">
            Informations comptables complémentaires
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="panel p-4">
              <code className="font-mono text-[11px] font-bold text-ink-700">
                note_comptable
              </code>
              <p className="mt-1 text-[13px] text-ink-600">
                Instructions spécifiques destinées au service comptable (RIB
                temporaire, blocage, etc.).
              </p>
            </div>
            <div className="panel p-4">
              <code className="font-mono text-[11px] font-bold text-ink-700">
                reference_interne
              </code>
              <p className="mt-1 text-[13px] text-ink-600">
                Référence interne (centre de coût, code projet) reprise dans les
                exports.
              </p>
            </div>
          </div>
        </div>
      </ChapterShell>
    </div>
  )
}
function PaymentMode({
  Icon,
  gradient,
  code,
  title,
  fields,
}: {
  Icon: any
  gradient: string
  code: string
  title: string
  fields: [string, string][]
}) {
  return (
    <div className="panel panel-hover overflow-hidden p-5">
      <div className="flex items-center gap-3 mb-4">
        <IconTile Icon={Icon} gradient={gradient} size="md" />
        <div>
          <code className="font-mono text-[10px] font-bold text-ink-500 uppercase">
            {code}
          </code>
          <div className="font-display text-lg font-bold text-ink-900 leading-tight">
            {title}
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        {fields.map(([key, desc]) => (
          <div
            key={key}
            className="flex flex-col gap-0.5 pl-3 border-l-2 border-ink-100 py-1"
          >
            <code className="text-[11px] font-mono font-bold text-ink-700">
              {key}
            </code>
            <span className="text-[12px] text-ink-600 leading-snug">
              {desc}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 07 — HEURES SUPPLÉMENTAIRES
   ════════════════════════════════════════════════════════════════ */
export function Chapter07HeuresSup() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-07">
        <SectionTitle
          step="07"
          eyebrow="Configuration HS avancée"
          title="Heures supplémentaires sur mesure"
          description="Au-delà des règles légales standard (+25 % / +50 %), vous pouvez définir vos propres tranches, plafonds et conditions d'éligibilité pour les heures supplémentaires."
          Icon={Clock}
          gradient="linear-gradient(135deg, #60A5FA 0%, #0891B2 100%)"
        />

        <div className="doc-prose">
          <p>
            Le module dispose d'un bloc de configuration dédié aux heures
            supplémentaires. Il vit en parallèle de la configuration générale et
            offre une finesse supplémentaire pour les entreprises ayant des
            conventions collectives particulières (BTP, hôtellerie, transports…).
          </p>
        </div>

        {/* Modes de tarification */}
        <div>
          <div className="label-micro mb-3">
            Trois modes de tarification au choix
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <TarifCard
              code="taux_horaire_base"
              title="Taux horaire de base"
              desc="Le moteur calcule automatiquement le taux à partir du salaire et des heures théoriques mensuelles, puis applique les majorations."
            />
            <TarifCard
              code="fixe"
              title="Montant fixe"
              desc="Un tarif unique en FCFA par heure supplémentaire, indépendant du salaire. Idéal pour des barèmes négociés."
            />
            <TarifCard
              code="pourcentage"
              title="Pourcentage"
              desc="Chaque tranche d'heures sup reçoit son propre pourcentage par rapport au taux horaire de base."
            />
          </div>
        </div>

        <Callout
          variant="example"
          title="Exemple de configuration HS par tranches"
        >
          <CodeBlock
            title="Configuration HS — mode pourcentage"
            code={`{
    "heures_normales_semaine": 40,
    "mode_tarif_hs": "pourcentage",
    "tranches_hs": [
      {
        "libelle": "HS 25%",
        "de_heure": 1,
        "a_heure": 8,
        "pourcentage": 125.0,
        "plafond_fcfa": null
      },
      {
        "libelle": "HS 50%",
        "de_heure": 9,
        "a_heure": null,
        "pourcentage": 150.0,
        "plafond_fcfa": null
      }
    ],
    "plafond_hs_par_mois_h": 40,
    "plafond_hs_montant_fcfa": 200000,
    "conditions": {
      "types_contrat_eligibles": ["CDI"],
      "hors_periode_essai": true
    },
    "imposable": true,
    "exonere_css": false
  }`}
          />
          <p className="mt-3">
            Cette configuration accorde une majoration de <strong>+25 %</strong>{' '}
            sur les 8 premières heures supplémentaires du mois, et{' '}
            <strong>+50 %</strong> au-delà. Maximum <strong>40 h</strong> et
            <strong> 200 000 FCFA</strong> par mois. Réservée aux{' '}
            <strong>CDI hors période d'essai</strong>.
          </p>
        </Callout>

        <Callout variant="tip" title="Pourquoi des plafonds ?">
          <p>
            Les plafonds protègent l'entreprise contre des erreurs de saisie de
            pointage (un employé qui aurait été marqué présent 18 heures par jour,
            par exemple). Au-delà du plafond, le moteur écrête automatiquement.
          </p>
        </Callout>

        <Callout variant="info" title="Conditions d'éligibilité HS">
          <p>Vous pouvez exclure certains profils des heures supplémentaires :</p>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-[13px]">
            <KV label="types_contrat_eligibles" value="CDI, CDD…" />
            <KV label="anciennete_min_mois" value="Ex: 3 mois" />
            <KV label="hors_periode_essai" value="Oui / Non" />
            <KV label="departements_exclus" value='Ex: ["Stagiaires"]' />
            <KV label="postes_exclus" value="Liste de postes" />
            <KV label="exonere_css" value="HS exonérées CSS" />
          </div>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function TarifCard({
  code,
  title,
  desc,
}: {
  code: string
  title: string
  desc: string
}) {
  return (
    <div className="panel p-4 relative">
      <code className="font-mono text-[10px] font-bold text-ink-500 uppercase">
        {code}
      </code>
      <div className="font-display text-base font-bold text-ink-900 leading-tight mt-1">
        {title}
      </div>
      <p className="mt-1.5 text-[12.5px] text-ink-600 leading-relaxed">
        {desc}
      </p>
    </div>
  )
}
