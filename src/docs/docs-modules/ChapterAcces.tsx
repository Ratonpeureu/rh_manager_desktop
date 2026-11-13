import React from 'react';
import {
  KeyRound,
  Building2,
  Shield,
  LogIn,
  LifeBuoy,
  Globe } from
'lucide-react';
import {
  ChapterShell,
  SectionTitle,
  Callout,
  KV,
  Pill,
  StepList } from
'@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  FieldTable,
  ActionTable,
  Procedure,
  Messages,
  EnumList } from
'./DocBlocks';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 16 — ACCÈS AU LOGICIEL
   Inscription entreprise · Connexion · Mot de passe oublié · Pages publiques
   ════════════════════════════════════════════════════════════════ */
export function Chapter16Acces() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-16">
        <SectionTitle
          step="16"
          eyebrow={tt("Premiers pas")}
          title={tt("Créer son entreprise, se connecter, récupérer son accès")}
          description={tt("Tout commence ici : l'inscription de votre entreprise en 4 étapes, la connexion quotidienne et la procédure de récupération si vous perdez votre mot de passe. Chaque écran est détaillé champ par champ.")}
          Icon={KeyRound}
          gradient={GRAD.yellow} />
        

        <div className="doc-prose">
          <p>{tt("RH Manager est un logiciel réservé au")}{" "}<strong>{tt("responsable RH")}</strong>{" "}{tt("de l'entreprise. Un compte = une entreprise. Lors de l'inscription, vous définissez trois secrets distincts qui protègent l'ensemble de vos données : un")}{" "}<strong>{tt("mot de passe")}</strong>{" "}{tt("(connexion quotidienne), une")}{" "}<strong>{tt("phrase secrète")}</strong>{" "}{tt("(actions sensibles) et vous recevez")}{" "}<strong>{tt("8 clés de récupération")}</strong>{" "}{tt("à usage unique (secours).")}</p>
        </div>

        <EnumList
          title={tt("Les 3 secrets de votre compte — à ne pas confondre")}
          columns={3}
          items={[
          {
            label: tt("Mot de passe"),
            tone: 'accent',
            desc: tt("Minimum 6 caractères. Sert à se connecter chaque jour. Réinitialisable via la phrase secrète ou une clé de récupération.")
          },
          {
            label: tt("Phrase secrète"),
            tone: 'info',
            desc: tt("Minimum 8 caractères. Exigée pour modifier le profil, gérer les IP, faire tourner les clés de chiffrement, envoyer un message sécurisé, réinitialiser le mot de passe.")
          },
          {
            label: tt("Clés de récupération"),
            tone: 'danger',
            desc: tt("8 clés au format XXXX-XXXX-XXXX, affichées une seule fois après l'inscription. Chaque clé ne fonctionne qu'une fois.")
          }]
          } />
        

        {/* ─────────── A. INSCRIPTION ─────────── */}
        <DocSection
          letter="A"
          Icon={Building2}
          eyebrow={tt("Page Inscription")}
          title={tt("Inscrire votre entreprise — assistant en 4 étapes")}
          gradient={GRAD.yellow}
          intro={
          <>{tt("L'assistant affiche à gauche une barre d'étapes :")}{" "}<Ui>{tt("Informations")}</Ui>,{' '}
              <Ui>{tt("Sécurité")}</Ui>, <Ui>{tt("Localisation")}</Ui>, <Ui>{tt("Confirmation")}</Ui>{tt(". Vous ne pouvez cliquer que sur une étape déjà complétée ou en cours. Naviguez avec")}{" "}<Ui>{tt("Précédent")}</Ui> et <Ui>{tt("Suivant")}</Ui>.
            </>
          }>
          
          <WhereToFind path={['Page d’accueil', 'Démarrer l’essai gratuit', 'Inscription']} route="/signup" />

          <FieldTable
            title={tt("Étape 1 — Informations (identité de l'entreprise)")}
            rows={[
            { field: "Nom de l'entreprise", type: 'Texte', required: true, detail: <>{tt("Raison sociale affichée partout (bulletins, badges, messagerie). Message si vide : « Nom requis ».")}</> },
            { field: "Secteur d'activité", type: 'Liste', detail: 'Technologies, Finance & Banque, Santé, Education, Commerce & Retail, Industrie, Services, Transport & Logistique, Immobilier, Autre.' },
            { field: 'Email de contact', type: 'Email', required: true, detail: <>{tt("Doit être un email valide (« Email requis » / « Email invalide »).")}{" "}<strong>{tt("Doit être vérifié par un code")}</strong>{" "}{tt("reçu par email avant de pouvoir continuer. Modifier l'email annule la vérification.")}</> },
            { field: 'Téléphone', type: 'Texte', detail: 'Numéro de contact de l’entreprise, format international conseillé (+221…).' },
            { field: 'Adresse du siège', type: 'Texte', detail: 'Adresse postale complète.' },
            { field: 'Site web', type: 'URL', detail: 'Ex. https://www.entreprise.com' },
            { field: 'Description', type: 'Texte long', detail: 'Courte présentation de l’entreprise.' }]
            } />
          

          <FieldTable
            title={tt("Étape 2 — Sécurité")}
            rows={[
            { field: 'Mot de passe', type: 'Mot de passe', required: true, detail: <>{tt("Minimum 6 caractères. L'icône œil affiche/masque la saisie. Un indicateur de force s'affiche :")}{" "}<Pill tone="danger">{tt("Faible")}</Pill> <Pill tone="accent">{tt("Moyen")}</Pill> <Pill tone="info">{tt("Bon")}</Pill> <Pill tone="success">{tt("Excellent")}</Pill>{" "}{tt("selon la longueur, les majuscules, chiffres et caractères spéciaux.")}</> },
            { field: 'Confirmer le mot de passe', type: 'Mot de passe', required: true, detail: <>{tt("Doit être identique. Confirmation affichée : « Les mots de passe correspondent ».")}</> },
            { field: 'Phrase secrète', type: 'Texte', required: true, detail: <>{tt("Minimum 8 caractères. Préférez une phrase longue et mémorisable, par exemple « Le soleil brille sur les montagnes enneigées ».")}{" "}<strong>{tt("Elle n'est jamais affichée de nouveau.")}</strong></> }]
            } />
          

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Étape 3 — Localisation (facultative)")}</div>
              <div className="space-y-1.5">
                <KV label={tt("Utiliser ma position actuelle")} value="Géolocalisation du navigateur" bold />
                <KV label={tt("Clic sur la carte")} value="Définit latitude / longitude" />
                <KV label={tt("Bouton ✕")} value="Efface les coordonnées" />
                <KV label={tt("Badges d'état")} value="Géolocalisation activée / refusée" />
              </div>
              <p className="mt-3 text-[13px] text-ink-600">{tt("La position du siège est la")}{" "}<strong>{tt("référence du pointage géolocalisé")}</strong>{" "}{tt("et du périmètre de sécurité IP (40 km). Vous pourrez la définir plus tard dans")}{" "}<em>{tt("Paramètres")}</em>.
              </p>
            </div>
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Étape 4 — Confirmation")}</div>
              <div className="space-y-1.5">
                <KV label={tt("Informations")} value="Nom, secteur, email ✓, téléphone" />
                <KV label={tt("Sécurité")} value="Mot de passe défini · Phrase secrète définie" />
                <KV label={tt("Localisation")} value="Coordonnées ou « Non défini (optionnel) »" />
              </div>
              <p className="mt-3 text-[13px] text-ink-600">{tt("Deux encarts vous informent :")}{" "}<strong>{tt("Alerte de connexion")}</strong>{" "}{tt("(email à chaque connexion depuis un appareil inconnu, sans blocage) et")}{" "}<strong>{tt("Après l'inscription")}</strong>{" "}{tt("(8 clés de récupération + téléchargement unique de la clé Fernet).")}</p>
            </div>
          </div>

          <Procedure
            title={tt("Exemple : inscrire la société « Teranga Services SARL »")}
            context="Vous êtes la DRH et vous ouvrez le logiciel pour la première fois."
            steps={[
            <>{tt("Sur la page d'accueil, cliquez")}{" "}<Ui>{tt("Démarrer l'essai gratuit")}</Ui>.</>,
            <>{tt("Étape")}{" "}<Ui>{tt("Informations")}</Ui>{" "}{tt(": saisissez le nom, choisissez")}{" "}<em>{tt("Services")}</em>{tt(", entrez")}{" "}<code>contact@teranga.sn</code>{tt(", puis validez le code reçu par email.")}</>,
            <>{tt("Cliquez")}{" "}<Ui>{tt("Suivant")}</Ui>{tt(". Étape")}{" "}<Ui>{tt("Sécurité")}</Ui>{" "}{tt(": créez un mot de passe noté")}{" "}<Pill tone="success">{tt("Excellent")}</Pill>{tt(", confirmez-le, puis saisissez une phrase secrète de plus de 8 caractères.")}</>,
            <>{tt("Étape")}{" "}<Ui>{tt("Localisation")}</Ui> : cliquez <Ui>{tt("Utiliser ma position actuelle")}</Ui>{" "}{tt("depuis les locaux, ou cliquez sur la carte à l'emplacement du siège.")}</>,
            <>{tt("Étape")}{" "}<Ui>{tt("Confirmation")}</Ui>{" "}{tt(": relisez le récapitulatif puis cliquez")}{" "}<Ui>{tt("Créer mon compte")}</Ui>{" "}{tt("(le bouton affiche « Création en cours... »).")}</>,
            <>{tt("L'écran « Inscription réussie » affiche vos")}{" "}<strong>{tt("clés de récupération")}</strong>{tt(", l'email RH interne, le slug de l'entreprise et l'URL de l'espace employé. Copiez les clés dans un coffre ou imprimez-les.")}</>,
            <>{tt("Cliquez")}{" "}<Ui>{tt("Accéder à la connexion")}</Ui>.</>]
            }
            result="votre entreprise est créée, votre boîte RH interne est active et vous pouvez vous connecter." />
          

          <Callout variant="warning" title={tt("Les clés de récupération ne seront plus jamais affichées")}>
            <p>{tt("Si vous quittez l'écran de succès sans les noter, vous ne pourrez récupérer votre compte qu'avec la phrase secrète. Téléchargez aussi votre")}{" "}<strong>{tt("clé Fernet")}</strong>{" "}{tt("depuis votre espace : elle n'est proposée qu'une fois.")}</p>
          </Callout>
        </DocSection>

        {/* ─────────── B. CONNEXION ─────────── */}
        <DocSection
          letter="B"
          Icon={LogIn}
          eyebrow={tt("Page Connexion")}
          title={tt("Se connecter chaque jour")}
          gradient={GRAD.ink}
          intro="Écran partagé : à gauche la présentation de RH_Manager, à droite le formulaire.">
          
          <WhereToFind path={['Page d’accueil', 'Se connecter']} route="/login" />
          <FieldTable
            rows={[
            { field: 'Email professionnel', type: 'Email', required: true, detail: 'L’email de contact utilisé à l’inscription (ex. contact@entreprise.com).' },
            { field: 'Mot de passe', type: 'Mot de passe', required: true, detail: 'Votre mot de passe de connexion.' }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Se connecter', effect: <>{tt("Vérifie vos identifiants. En cas de succès : message « Connecté » et ouverture du")}{" "}<strong>{tt("Tableau de bord")}</strong>{" "}{tt("(/app).")}</> },
            { action: 'Mot de passe oublié ?', effect: 'Ouvre la procédure de réinitialisation (section C).' },
            { action: 'Créer une entreprise', effect: 'Ouvre l’assistant d’inscription.' }]
            } />
          
          <Messages
            items={[
            { tone: 'success', text: tt("Connecté"), when: 'Identifiants valides, redirection automatique.' },
            { tone: 'error', text: tt("Échec de la connexion"), when: 'Email ou mot de passe incorrect. Vérifiez la casse puis réessayez, ou utilisez « Mot de passe oublié ? ».' },
            { tone: 'info', text: tt("Session expirée — veuillez vous reconnecter."), when: 'Votre session a expiré par inactivité. Reconnectez-vous simplement, aucune donnée n’est perdue.' }]
            } />
          
        </DocSection>

        {/* ─────────── C. MOT DE PASSE OUBLIÉ ─────────── */}
        <DocSection
          letter="C"
          Icon={LifeBuoy}
          eyebrow={tt("Page Mot de passe oublié")}
          title={tt("Récupérer l'accès en 4 étapes")}
          gradient={GRAD.red}
          intro={<>{tt("Le bouton")}{" "}<Ui>{tt("Retour")}</Ui>{" "}{tt("permet de revenir à l'étape précédente à tout moment.")}</>}>
          
          <WhereToFind path={['Connexion', 'Mot de passe oublié ?']} route="/forgot_password" />
          <StepList
            steps={[
            { title: tt("Saisissez votre email"), body: <>{tt("Champ « Adresse email professionnelle », puis")}{" "}<Ui>{tt("Continuer")}</Ui>{tt(". Par sécurité, la réponse est identique que le compte existe ou non : personne ne peut deviner quels emails sont inscrits.")}</> },
            { title: tt("Choisissez une méthode"), body: <>{tt("Deux cartes :")}{" "}<Ui>{tt("Via la phrase secrète")}</Ui>{" "}{tt("(celle définie à l'inscription) ou")}{" "}<Ui>{tt("Via une clé de récupération")}</Ui>{" "}{tt("(une des 8 clés).")}</> },
            { title: tt("Prouvez votre identité"), body: <>{tt("Saisissez la phrase secrète")}{" "}<em>ou</em>{" "}{tt("la clé (format XXXX-XXXX-XXXX, majuscules automatiques), puis le")}{" "}<strong>{tt("nouveau mot de passe (min. 6 caractères)")}</strong>{tt(". Cliquez")}{" "}<Ui>{tt("Réinitialiser le mot de passe")}</Ui>.</> },
            { title: tt("Confirmation"), body: <>{tt("Écran « Mot de passe réinitialisé ». Avec une clé, le nombre de clés restantes est indiqué, ex. « (7 clé(s) restante(s)) ». Cliquez")}{" "}<Ui>{tt("Se connecter")}</Ui>.</> }]
            } />
          
          <Messages
            items={[
            { tone: 'error', text: tt("Veuillez saisir votre adresse email"), when: 'Étape 1 validée sans email.' },
            { tone: 'error', text: tt("La phrase secrète est obligatoire"), when: 'Méthode phrase secrète, champ vide.' },
            { tone: 'error', text: tt("La clé de récupération est obligatoire"), when: 'Méthode clé, champ vide.' },
            { tone: 'error', text: tt("Le nouveau mot de passe doit comporter au moins 6 caractères"), when: 'Mot de passe trop court.' },
            { tone: 'error', text: tt("Échec de la réinitialisation"), when: 'Phrase ou clé incorrecte / déjà utilisée. Essayez une autre clé.' },
            { tone: 'success', text: tt("Mot de passe réinitialisé"), when: 'Vous pouvez vous connecter avec le nouveau mot de passe.' }]
            } />
          
          <Callout variant="tip" title={tt("Une clé utilisée est définitivement consommée")}>
            <p>{tt("Rayez la clé utilisée de votre liste papier. Quand il vous en reste peu, privilégiez la phrase secrète pour les prochaines réinitialisations.")}</p>
          </Callout>
        </DocSection>

        {/* ─────────── D. PAGES PUBLIQUES ─────────── */}
        <DocSection
          letter="D"
          Icon={Globe}
          eyebrow={tt("Avant connexion")}
          title={tt("Les pages publiques")}
          gradient={GRAD.blue}>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="panel p-4">
              <div className="font-display text-[15px] text-ink-900">{tt("Accueil ( / )")}</div>
              <p className="text-[13px] text-ink-600 mt-1 leading-relaxed">{tt("Présentation des modules, du moteur de paie conforme Sénégal, démonstration de l'")}<strong>{tt("Espace Employé (SIRH)")}</strong>{" "}{tt("— un outil complémentaire distinct du logiciel RH —, marketplace d'extensions et tarifs. Boutons")}{" "}<Ui>{tt("Démarrer l'essai gratuit")}</Ui> et{' '}
                <Ui>{tt("Découvrir les modules")}</Ui>.
              </p>
            </div>
            <div className="panel p-4">
              <div className="font-display text-[15px] text-ink-900">{tt("Tarifs")}</div>
              <div className="mt-2 space-y-1">
                <KV label={tt("Forfait illimité")} value="25 000 FCFA / mois" bold />
                <KV label={tt("Par employé")} value="2 000 FCFA / employé / mois" />
                <KV label={tt("Sur mesure")} value="On-premise, sur devis" />
                <KV label={tt("Engagement")} value="1, 3, 6 ou 12 mois" />
              </div>
              <p className="text-[12px] text-ink-600 mt-2">{tt("Des mois sont offerts sur les engagements de 6 et 12 mois.")}</p>
            </div>
            <div className="panel p-4">
              <div className="font-display text-[15px] text-ink-900">{tt("Page introuvable (404)")}</div>
              <p className="text-[13px] text-ink-600 mt-1 leading-relaxed">{tt("« Cette page n'existe pas. » — boutons")}{" "}<Ui>{tt("Retour à l'accueil")}</Ui> et{' '}
                <Ui>{tt("Page précédente")}</Ui>{tt(". Vérifiez l'adresse saisie ou repassez par le menu.")}</p>
            </div>
          </div>
        </DocSection>

        <Callout variant="security" title={tt("Bonnes pratiques d'accès")} Icon={Shield}>
          <ul className="space-y-1 text-[13.5px]">
            <li>{tt("• Ne partagez jamais votre phrase secrète par email ou messagerie.")}</li>
            <li>{tt("• Conservez les clés de récupération hors ligne (papier, coffre physique).")}</li>
            <li>{tt("• Un email d'alerte vous prévient de toute connexion depuis un nouvel appareil : si ce n'est pas vous, changez immédiatement votre mot de passe.")}</li>
          </ul>
        </Callout>
      </ChapterShell>
    </div>);

}