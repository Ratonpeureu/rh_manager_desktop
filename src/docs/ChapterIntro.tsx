import React from 'react'
import {
  Sparkles,
  Scale,
  Users2,
  SlidersHorizontal,
  Receipt,
  PiggyBank,
  Zap,
  Play,
  ArrowRight,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  FeatureCard,
  StepList,
  KV,
  Pill,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 01 — BIENVENUE
   ════════════════════════════════════════════════════════════════ */
export function Chapter01Welcome() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-01">
        <SectionTitle
          step="01"
          eyebrow={tt("Mise en route")}
          title={tt("Bienvenue dans votre module Paie")}
          description={tt("Une plateforme conçue pour les entreprises sénégalaises, qui transforme le calcul des salaires en un processus simple, traçable et entièrement personnalisable — sans rien laisser au hasard.")}
          Icon={Sparkles}
          gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
        />

        <div className="doc-prose">
          <p>{tt("Ce guide est écrit pour vous,")}{" "}<strong>{tt("responsable RH")}</strong>{tt(". Il vous accompagne dans la prise en main d'un outil qui calcule chaque mois")}{" "}<strong>{tt("bulletin par bulletin")}</strong>{" "}{tt("les salaires de vos collaborateurs, en appliquant automatiquement les taux légaux (")}<code>IPRES</code>, <code>CSS</code>, <code>TRIMF</code>,{' '}
            <code>IR</code>{tt("), mais aussi")}{" "}<strong>{tt("vos propres règles")}</strong>{" "}{tt(": primes, indemnités, retenues, conditions d'attribution.")}</p>
          <p>{tt("Tout ce que vous configurez ici reste")}{" "}<strong>{tt("chiffré côté serveur")}</strong>{tt(", et conforme au droit du travail sénégalais. Vous ne touchez à aucune ligne de code — tout passe par des formulaires guidés.")}</p>
        </div>

        {/* Les 6 outils du module */}
        <div>
          <div className="label-micro mb-3 mt-2">{tt("Vos 6 outils, en un coup d'œil")}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <FeatureCard
              Icon={Receipt}
              gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
              title={tt("Bulletins")}
              description={tt("Calcul individuel ou en masse pour toute l'entreprise. Un workflow de validation en 4 étapes.")}
            />
            <FeatureCard
              Icon={Scale}
              gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
              title={tt("Règles")}
              description={tt("Primes, indemnités, retenues — entièrement paramétrables avec conditions sur mesure.")}
            />
            <FeatureCard
              Icon={Users2}
              gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
              title={tt("Régimes")}
              description={tt("Regroupez vos règles par profil : Cadre, Junior, Stagiaire. Assignez à chaque employé.")}
            />
            <FeatureCard
              Icon={SlidersHorizontal}
              gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
              title={tt("Configuration")}
              description={tt("Taux IPRES, CSS, barèmes TRIMF & IR, heures normales et majorations — modifiables à tout moment.")}
            />
            <FeatureCard
              Icon={PiggyBank}
              gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
              title={tt("Masse salariale")}
              description={tt("Vue comptable agrégée : brut total, net, cotisations, coût employeur, ventilations.")}
            />
            <FeatureCard
              Icon={Zap}
              gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
              title={tt("Automatisations")}
              description={tt("Bulletins générés automatiquement chaque mois, export Excel envoyé à la comptabilité.")}
            />
          </div>
        </div>

        <Callout
          variant="security"
          title={tt("Le principe : votre paie reste vôtre")}
          Icon={ShieldCheck}
        >
          <p>{tt("Toutes les données sensibles (numéros de compte, IBAN, mobile money, bulletins en PDF) sont")}<strong>{" "}{tt("chiffrées avec une clé propre à votre entreprise")}</strong>{tt(", elle-même protégée par une seconde clé dérivée du serveur. Même un accès à la base de données ne suffit pas à lire vos chiffres. Le chapitre 13 détaille tout cela en langage clair.")}</p>
        </Callout>

        {/* Parcours recommandé */}
        <div>
          <div className="label-micro mb-3">{tt("Votre parcours recommandé")}</div>
          <StepList
            steps={[
              {
                title: tt("Initialisez le module (1 fois)"),
                body: (
                  <>{tt("Un clic sur")}{" "}<Pill tone="accent">{tt("Initialiser")}</Pill>{" "}{tt("et nous créons pour vous le régime Standard, les règles légales sénégalaises et la configuration par défaut.")}</>
                ),
              },
              {
                title: tt("Personnalisez vos règles et régimes"),
                body: (
                  <>{tt("Activez, désactivez, ajustez les primes selon vos pratiques internes. Aucune règle n'est figée — tout est modifiable.")}</>
                ),
              },
              {
                title: tt("Saisissez les moyens de paiement"),
                body: (
                  <>{tt("Virement bancaire, mobile money (")}<Pill tone="info">{tt("Wave")}</Pill>{' '}
                    <Pill tone="info">{tt("Orange Money")}</Pill>{' '}
                    <Pill tone="info">{tt("Free Money")}</Pill>{' '}
                    <Pill tone="info">{tt("Expresso")}</Pill>{tt("), espèces ou chèque. Stockage chiffré.")}</>
                ),
              },
              {
                title: tt("Lancez le premier calcul"),
                body: (
                  <>{tt("Bulletin individuel pour tester, puis calcul en masse pour la période complète. Workflow brouillon → validation RH → validation Compta → payé.")}</>
                ),
              },
              {
                title: tt("Automatisez la suite"),
                body: (
                  <>{tt("Programmez la génération mensuelle, l'export Excel et les rapports comparatifs. Tout part en email aux bons destinataires.")}</>
                ),
              },
            ]}
          />
        </div>
      </ChapterShell>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 02 — INITIALISATION
   ════════════════════════════════════════════════════════════════ */
export function Chapter02Init() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-02">
        <SectionTitle
          step="02"
          eyebrow={tt("Première étape")}
          title={tt("Initialiser le module paie")}
          description={tt("Une opération unique, effectuée une seule fois, qui prépare l'ensemble du système avec les valeurs légales sénégalaises par défaut.")}
          Icon={Play}
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
        />

        <div className="doc-prose">
          <p>{tt("Lors de votre première visite sur la page Paie, une")}{" "}<strong>{tt("bannière jaune")}</strong>{" "}{tt("vous invite à initialiser le module. Cliquez simplement sur")}{" "}<Pill tone="accent">{tt("Initialiser")}</Pill>{tt(". Trois choses se produisent automatiquement :")}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <InitCard
            number="1"
            title={tt("Les règles légales")}
            items={[
              'Prime de transport (26 000 FCFA, exonérée)',
              'Prime de compétence — Senior (15 % du base)',
              'Prime de compétence — Junior (8 % du base)',
              'Prime de résultat (10 % du brut)',
              'Bonus excellence (50 000 FCFA, trimestriel)',
            ]}
          />
          <InitCard
            number="2"
            title={tt("Le régime Standard")}
            items={[
              'Régime par défaut nommé « STANDARD »',
              'Inclut toutes les règles créées',
              'Appliqué à tous les employés sans régime spécifique',
              'Modifiable et duplicable ensuite',
            ]}
          />
          <InitCard
            number="3"
            title={tt("La configuration")}
            items={[
              'Taux IPRES Tranche A (5,6 % salarié / 8,4 % patronal)',
              'Taux IPRES Tranche B (cadres)',
              'CSS Maladie + AT/PF',
              'Barème TRIMF (5 tranches)',
              'Barème IR (5 tranches mensuelles)',
            ]}
          />
        </div>

        <Callout variant="warning" title={tt("Opération unique")}>
          <p>{tt("L'initialisation ne doit être lancée")}{" "}<strong>{tt("qu'une seule fois")}</strong>{tt(". Si vous l'exécutez à nouveau, aucune règle existante n'est écrasée — le système ignore simplement les codes déjà présents. Vous pouvez modifier ou supprimer chaque élément après coup, sans rien réinitialiser.")}</p>
        </Callout>

        <Callout variant="tip" title={tt("Et après ?")}>
          <p>{tt("Une fois initialisé, le module passe en mode opérationnel. La bannière disparaît, et vous accédez aux 6 sections principales depuis la page d'accueil de la paie. Le bouton")}{" "}<Pill tone="accent">{tt("Seed Sénégal")}</Pill>{tt("reste disponible dans la page")}{" "}<em>{tt("Règles")}</em>{" "}{tt("pour réinjecter les règles légales si vous les avez supprimées.")}</p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function InitCard({
  number,
  title,
  items,
}: {
  number: string
  title: string
  items: string[]
}) {
  return (
    <div className="panel panel-hover p-5 relative overflow-hidden">
      <div
        className="absolute -top-10 -end-10 h-24 w-24 rounded-full pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(245,197,24,0.45) 0%, transparent 70%)',
        }}
      />
      <div className="relative flex items-center gap-3 mb-3">
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center font-display text-xl font-bold text-white shadow-raise"
          style={{
            background: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)',
          }}
        >
          {number}
        </div>
        <div className="font-display text-lg font-bold text-ink-900 leading-tight">
          {title}
        </div>
      </div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[13px] text-ink-700 leading-relaxed"
          >
            <ArrowRight
              className="h-3 w-3 mt-1 text-accent-600 shrink-0"
              strokeWidth={3}
            />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
