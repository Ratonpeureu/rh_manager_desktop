import React from 'react'
import { PageModule } from './PageModule'// src/components/SectionModulShowcase.tsx
import { useState, useEffect } from 'react';

interface ImageInfo {
  src: string;
  name: string;
}


import allConfigCompilPaiImg from '../../../assets/images_home/all_config_compil_pai.webp';
import calandarImg from '../../../assets/images_home/calandar.webp';
import calandar2Img from '../../../assets/images_home/calandar_2.webp';
import calandar3Img from '../../../assets/images_home/calandar_3.webp';
import chiffrementMessagerieImg from '../../../assets/images_home/chiffrement_messagerie.webp';
import configPaiImg from '../../../assets/images_home/config_pai.webp';
import creerBulletinImg from '../../../assets/images_home/creer_bulletin.webp';
import displinarieConfigImg from '../../../assets/images_home/displinarie_config.webp';
import documentationPaiImg from '../../../assets/images_home/documentation_pai.webp';
import finalBulletinPaiImg from '../../../assets/images_home/final_bulletin_pai.webp';
import messageri1Img from '../../../assets/images_home/messageri_1.webp';
import notificationImg from '../../../assets/images_home/notification.webp';
import notifEngine from '../../../assets/images_home/notif_engine.webp';
import pointageImg from '../../../assets/images_home/pointage.webp';
import pointage1Img from '../../../assets/images_home/pointage1.webp';
import pointage2Img from '../../../assets/images_home/pointage2.webp';
import pointage3Img from '../../../assets/images_home/pointage_3.webp';
import qrCodeMachineImg from '../../../assets/images_home/qr_code_machine.webp';
import regimeReglesImg from '../../../assets/images_home/regime_regles.webp';
import visioCallImg from '../../../assets/images_home/visio_call.webp';
import visioEngine1Img from '../../../assets/images_home/visio_engine1.webp';
import visioEngine2Img from '../../../assets/images_home/visio_engine2.webp';


import createDocumentImg from '../../../assets/last/create_document.webp';
import designerBadgeImg from '../../../assets/last/designer_badge.webp';
import importDbMysqlImg from '../../../assets/last/import_db_mysql.webp';
import sondagaImg from '../../../assets/last/sondaga.webp';
import tableaurExelImg from '../../../assets/last/tableaur_exel.webp';
import detailSond from '../../../assets/last/detail_sondage.webp';
import toolsDocsImg from '../../../assets/last/tools_docs.webp';

export function ModulesShowcase() {
  return (
    <div id="modules" className="bg-white border-y border-ink-200">
      {/* ─── Module : Bulletins de salaire ─── */}
      <PageModule
        id="module-bulletins"
        eyebrow="Module · Bulletins de paie"
        title="Calculez, suivez et envoyez vos"
        highlight="bulletins"
        description="Un poste de pilotage complet pour la paie : calcul individuel ou en masse, suivi du workflow de validation, détection des rejets, envoi aux employés et archive ZIP de la période — le tout sur une seule page."
        features={[
          {
            label: 'Calcul individuel',
            desc: "calcul d'un bulletin avec contexte du mois (KPI, sanctions, période d'essai, absences).",
          },
          {
            label: 'Calcul en masse',
            desc: 'lancez tous les employés actifs ou une sélection précise en un clic.',
          },
          {
            label: 'Workflow & statuts',
            desc: 'brouillons, validés RH, validés compta, payés — et vue dédiée aux rejetés.',
          },
          {
            label: 'Envoi & archive',
            desc: 'envoi aux employés avec message RH, et export ZIP de toute la période.',
          },
        ]}
        images={[
          {
            src: finalBulletinPaiImg,
            alt: 'Liste des bulletins de paie',
          },
          {
            src: allConfigCompilPaiImg,
            alt: 'Détail du calcul d’un bulletin',
          },
        ]}
        ctaLabel="Découvrir les bulletins"
        ctaHref="/app/paie/bulletins"
      />

      {/* ─── Module : Configuration & Masse salariale ─── */}
      <PageModule
        id="module-paie"
        eyebrow="Module · Configuration & masse salariale"
        title="Paramétrez votre paie avec une"
        highlight="précision légale"
        description="Trois espaces en un : configuration des taux et barèmes conformes Sénégal, vue comptable agrégée de la masse salariale, et saisie des éléments manuels par employé. Modifiable à tout moment."
        features={[
          {
            label: 'Configuration légale',
            desc: 'taux IPRES & CSS, barèmes TRIMF et IR, heures normales et majorations.',
          },
          {
            label: 'Masse salariale',
            desc: 'vue agrégée par période : brut, net versé, cotisations et coût total entreprise.',
          },
          {
            label: 'Éléments manuels',
            desc: 'avances, acomptes, rappels et retenues exceptionnelles par employé et période.',
          },
          {
            label: 'Régime par défaut',
            desc: "définissez le régime appliqué quand un employé n'en a pas de spécifique.",
          },
        ]}
        reversed
        images={[
          {
            src: configPaiImg,
            alt: 'Configuration de la paie',
          },
          {
            src: regimeReglesImg,
            alt: 'Vue masse salariale',
          },
        ]}
        ctaLabel="Découvrir la configuration"
        ctaHref="/app/paie"
      />

      {/* ─── Module : Éléments manuels (avances & rappels) ─── */}
      <PageModule
        id="module-elements-manuels"
        eyebrow="Module · Éléments manuels"
        title="Saisissez avances, acomptes et"
        highlight="rappels"
        description="Une saisie ponctuelle, par employé et par période, des avances, acomptes, rappels et retenues exceptionnelles. Recherchez un employé, choisissez le mois (AAAA-MM), et suivez en temps réel l'impact sur le net avec un solde calculé automatiquement."
        features={[
          {
            label: 'Sélection par employé & période',
            desc: 'recherche par nom, prénom ou matricule, puis choix du mois ciblé pour isoler les éléments de la période exacte.',
          },
          {
            label: "Cinq types d'éléments",
            desc: 'avance, acompte, rappel, retenue exceptionnelle ou autre — chacun marqué comme retenue (déduit du net) ou ajout, et imposable ou non.',
          },
          {
            label: 'Solde net en direct',
            desc: 'trois compteurs synthétisent les ajouts (rappels), les retenues/avances et le solde net pour la période sélectionnée.',
          },
          {
            label: 'Liste détaillée & suppression',
            desc: "tableau type, libellé, montant, nature et date de création, avec suppression d'un élément en un clic.",
          },
        ]}
        images={[
          {
            src: creerBulletinImg,
            alt: 'Saisie des éléments manuels',
          },
          {
            src: documentationPaiImg,
            alt: 'Historique des avances',
          },
        ]}
        ctaLabel="Découvrir les éléments manuels"
        ctaHref="/app/paie"
      />



      {/* ─── Module : Messagerie interne & Secure Send ─── */}
      <PageModule
        id="module-messagerie"
        eyebrow="Module · Messagerie interne"
        title="Échangez en interne avec un envoi"
        highlight="chiffré"
        description="Une boîte RH isolée pour vos échanges internes, doublée d'un envoi sécurisé chiffré de bout en bout (modèle Tutanota). Dossiers, recherche, réponses, transferts et pièces jointes — plus une boîte sécurisée séparée avec code de déchiffrement transmis hors-bande."
        features={[
          {
            label: 'Boîte RH & dossiers',
            desc: 'boîte de réception, non lus, envoyés et tous les messages, avec compteurs (reçus, non lus, envoyés, total) et recherche instantanée.',
          },
          {
            label: 'Composer & répondre',
            desc: 'destinataire avec autocomplétion des contacts, sujet, corps, réponse et transfert, pièces jointes chiffrées (50 Mo/fichier, 100 Mo cumulés).',
          },
          {
            label: 'Secure Send (E2E)',
            desc: "chiffrement AES-256-GCM, phrase secrète d'entreprise locale, expiration en heures, nombre d'ouvertures max et code de déchiffrement à transmettre hors-bande.",
          },
          {
            label: 'Boîte sécurisée',
            desc: 'paquets reçus et envoyés, ouverture par code (5 tentatives avant verrouillage), statuts ouvert/révoqué/expiré/verrouillé/épuisé et révocation.',
          },
        ]}
        images={[
          {
            src:messageri1Img,
            alt: 'Boîte de réception RH',
          },
          {
            src:chiffrementMessagerieImg,
            alt: 'Envoi sécurisé Secure Send',
          },
        ]}
        ctaLabel="Découvrir la messagerie"
        ctaHref="/app/messagerie"
      />

      {/* ─── Module : Import & Migration de données ─── */}
      <PageModule
        id="module-import"
        eyebrow="Module · Import & migration"
        title="Importez vos employés depuis n'importe quelle & Configuration Badge "
        highlight="source"
        description="Un assistant en deux étapes pour migrer vos données : choisissez la source, puis connectez-vous ou téléversez un fichier. Fichiers Excel/CSV/JSON, bases relationnelles, MongoDB ou tunnel SSH — la source choisie est préservée tout au long du processus."
        features={[
          {
            label: 'Huit sources',
            desc: 'fichier Excel/CSV/JSON, MySQL, PostgreSQL, MariaDB, SQL Server, Oracle, MongoDB et connexion via tunnel SSH.',
          },
          {
            label: 'Téléversement de fichier',
            desc: "glisser-déposer ou parcourir, détection de l'extension et retour du nombre de lignes importées.",
          },
          {
            label: 'Connexions bases SQL',
            desc: 'hôte, port, identifiants, base, table ou requête SQL libre, avec test de connexion, aperçu et import.',
          },
          {
            label: 'MongoDB & SSH',
            desc: 'URI MongoDB (base/collection) et tunnel SSH avec base distante, chacun avec test de connexion et import.',
          },
          {
            label:"Configuration de badge d'entreprise pour vos employe",
            desc:'Configuration du badge , Simple ,intuitif et rapide a impremier, personnalible ajout,logo,photo employe, code barre'
          }
        ]}
        reversed
        images={[
          {
            src:importDbMysqlImg,
            alt: 'Sélection de la source de données',
          },
          {
            src:designerBadgeImg,
            alt: 'Configuration Badge',
          },
        ]}
        ctaLabel="Découvrir l'import"
        ctaHref="/app/import"
      />

      {/* ─── Module : Discipline & sanctions ─── */}
      <PageModule
        id="module-disciplinaire"
        eyebrow="Module · Discipline & sanctions"
        title="Pilotez vos procédures"
        highlight="disciplinaires"
        description="Quatre espaces en un : un tableau de bord consolidé, l'envoi de demandes RH formelles, le suivi des jours de mise à pied consultés par la paie et le pointage."
        features={[
          {
            label: 'Tableau de bord consolidé',
            desc: 'synthèse en lecture seule des demandes (total, en attente, répondu, ignoré, clôturé), des sanctions (en attente paie, appliquées, annulées, total retenu) et des jours de mise à pied actifs par période.',
          },
          {
            label: 'Demandes RH formelles',
            desc: "justifications d'absence ou de retard, demandes d'explication, avertissements et mises en demeure, avec objet, message, délai de réponse et notification email interne.",
          },
          {
            label: 'Sanctions & retenues',
            desc: 'avertissement, blâme, mise à pied, retenue sur salaire ou licenciement — mode de retenue fixe, pourcentage, prorata jours ou horaire, avec effet paie et effet planning.',
          },
          {
            label: 'Recours & jours suspendus',
            desc: 'décision sur le recours (maintenu, annulé, allégé), marquage appliquée, annulation, et consultation des jours de mise à pied par période.',
          },
        ]}
        reversed
        images={[
          {
            src:displinarieConfigImg,
            alt: 'Tableau de bord disciplinaire',
          },
          {
            alt: "Création d'une sanction",
          },
        ]}
        ctaLabel="Découvrir le disciplinaire"
        ctaHref="/app/disciplinaire"
      />

      {/* ─── Module : Notifications & moteur de règles ─── */}
      <PageModule
        id="module-notifications"
        eyebrow="Module · Notifications"
        title="Centralisez vos alertes avec un"
        highlight="moteur de règles"
        description="Un centre de notifications en deux vues : un flux des notifications générées avec compteurs lus/non lus."
        features={[
          {
            label: 'Flux & compteurs',
            desc: 'notifications par priorité (info, attention, critique, succès), filtre toutes/non lues, marquage lu individuel ou global, évaluation des règles et purge au-delà de 30 jours.',
          },
          {
            label: 'Règles de notification',
            desc: "douze types — absences consécutives, cumul de retards, KPI, score d'évaluation, fin de contrat, anniversaire, formulaires, bulletin rejeté, document expiré — activables et désactivables.",
          },
          {
            label: 'Conditions typées',
            desc: 'champs de déclenchement adaptés à chaque type (jours, minutes, dates, booléens)',
          },
          {
            label: 'Ciblage sélectionnable',
            desc: "cible tous, employés, département, poste ou formulaires, avec sélecteurs d'employés et de formulaires chargés depuis l'API — aucun identifiant saisi à la main.",
          },
        ]}
        images={[
          {
            src:notificationImg,
            alt: 'Flux de notifications',
          },
          {
            src:notifEngine,
            alt: "Configuration d'une règle",
          },
        ]}
        ctaLabel="Découvrir les notifications"
        ctaHref="/app/notifications"
      />

      {/* ─── Module Visio : avec vidéo + une image ─── */}
      <PageModule
        id="module-visio"
        eyebrow="Module · Visioconférence"
        title="Créez, planifiez et rejoignez vos"
        highlight="réunions vidéo"
        description="Des salles vidéo privées et sécurisées, créées en quelques secondes : planifiez ou lancez une réunion immédiate, invitez vos employés, et continuez à naviguer dans l'app sans couper l'appel grâce à l'overlay persistant."
        features={[
          {
            label: 'Création & planification',
            desc: 'titre, date/heure de planification (ou réunion immédiate), durée prévue et sélection des participants par recherche nom, prénom, matricule ou poste.',
          },
          {
            label: 'Suivi des réunions',
            desc: 'compteurs total, planifiées, en direct et terminées, recherche par titre ou identifiant, et filtre par statut.',
          },
          {
            label: 'Rôles & invitations',
            desc: 'modérateur identifié, invitation de participants supplémentaires aux réunions planifiées et avatars des invités sur chaque carte.',
          },
          {
            label: 'Appel persistant',
            desc: "rejoignez en un clic, terminez la réunion pour tous, et reprenez l'appel en cours sans interrompre votre navigation.",
          },
        ]}
        videoSrc="https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        images={[
          {
            src:visioEngine1Img,
            alt: 'Démonstration vidéo de la visio',
          },
          {
            src: visioCallImg,
            alt: 'Liste des réunions planifiées',
          },
        ]}
        reversed
        ctaLabel="Découvrir la visio"
        ctaHref="/app/visio"
      />

      {/* ─── Module : Pointage temps réel ─── */}
      <PageModule
        id="module-pointage"
        eyebrow="Module · Pointage"
        title="Badgez vos employés en"
        highlight="temps réel"
        description="Une station de badgeage en deux étapes : choisissez l'action, puis sélectionnez l'employé. Arrivée, pause, fin de pause et départ, avec raccourcis clavier, confirmation animée et statistiques de présence en direct."
        features={[
          {
            label: 'Quatre actions',
            desc: 'arrivée, pause, fin de pause et départ, sélectionnables au clic ou via les raccourcis clavier 1/2/3/4.',
          },
          {
            label: 'Sélection rapide',
            desc: "recherche par nom, prénom ou matricule, grille d'employés avec avatar et pointage en un clic.",
          },
          {
            label: 'Stats en direct',
            desc: 'effectif, en service, en pause et absents',
          },
          {
            label: 'Confirmation & secours',
            desc: 'overlay de confirmation animé après chaque pointage, saisie manuelle par matricule en secours et mise en veille après inactivité.',
          },
        ]}
        reversed
        images={[
          {
            src:pointageImg,
            alt: 'Station de badgeage',
          },
          {
            src:pointage3Img,
            alt: 'Statistiques de présence',
          },
        ]}
        ctaLabel="Découvrir le pointage"
        ctaHref="/app/pointage"
      />

      {/* ─── Module : Paramètres de l'entreprise ─── */}
      <PageModule
        id="module-parametres"
        eyebrow="Module · Paramètres entreprise"
        title="Configurez votre entreprise en"
        highlight="cinq étapes"
        description="Un espace d'administration complet protégé par phrase secrète : profil entreprise, localisation du siège avec zone de sécurité, adresses IP autorisées, planning hebdomadaire importé et recherche du planning par matricule."
        features={[
          {
            label: 'Profil & localisation',
            desc: 'nom, secteur, contacts, adresse et description, plus le siège positionné sur carte définissant une zone de sécurité de 40 km.',
          },
          {
            label: 'Sécurité IP',
            desc: "liste des adresses IP autorisées (jusqu'à 10), ajout et suppression — chaque modification protégée par la phrase secrète.",
          },
          {
            label: 'Planning hebdomadaire',
            desc: 'import de fichier Excel/CSV, statistiques de reconnaissance (total, reconnus, inconnus) et alertes de cohérence avec la base employés.',
          },
          {
            label: 'Recherche & import avancé',
            desc: "consultation de la semaine type d'un employé par matricule, et accès direct à l'import depuis une base externe.",
          },
        ]}
        images={[
          {
            alt: "Profil de l'entreprise",
          },
          {
            alt: 'Configuration de sécurité IP',
          },
        ]}
        ctaLabel="Découvrir les paramètres"
        ctaHref="/app/parametres"
      />

      {/* ─── Module : Gestion documentaire ─── */}
      <PageModule
        id="module-documents"
        eyebrow="Module · Gestion documentaire"
        title="Centralisez et envoyez vos"
        highlight="documents"
        description="Un coffre-fort documentaire pour toute l'entreprise : factures, CV, fiches de paie, documents RH, formulaires et rapports. Importez par glisser-déposer, prévisualisez, organisez et envoyez par email — le tout sur une seule page."
        features={[
          {
            label: 'Import & types',
            desc: 'glisser-déposer ou sélection de fichiers (PDF, images, Word, Excel, CSV, TXT) classés par type : facture, CV, fiche de paie, document RH, formulaire ou rapport, avec compteur par type.',
          },
          {
            label: 'Aperçu & édition',
            desc: 'prévisualisation intégrée des images, PDF, HTML et fichiers texte (modifiables et enregistrables), avec métadonnées, tags, statut (brouillon, validé, archivé) et remplacement de fichier.',
          },
          {
            label: 'Recherche & tri',
            desc: 'recherche par nom, catégorie, employé ou tags, filtre par statut, tri par date, nom ou taille, et bascule entre vue liste et vue grille.',
          },
          {
            label: 'Envoi par email',
            desc: "envoi à tous les employés avec pièces jointes, ou envoi d'un document précis à une sélection de destinataires avec téléchargement automatique du fichier et suivi des envois en temps réel.",
          },
        ]}
        reversed
        images={[
          {
            src:tableaurExelImg,
            alt: 'Coffre-fort documentaire',
          },
          {
            src:createDocumentImg,
            alt: "Aperçu d'un document",
          },
        ]}
        ctaLabel="Découvrir les documents"
        ctaHref="/app/documents"
      />

      {/* ─── Module : Formulaires RH ─── */}
      <PageModule
        id="module-formulaires"
        eyebrow="Module · Formulaires RH"
        title="Gérez et analysez vos"
        highlight="formulaires"
        description="Un espace de gestion des formulaires RH avec une liste consolidée et un rapport détaillé par formulaire, consultable à la demande dans une fenêtre dédiée."
        features={[
          {
            label: 'Liste des formulaires',
            desc: 'tableau consolidé de vos formulaires RH affichés sur une seule page.',
          },
          {
            label: 'Rapport par formulaire',
            desc: "ouverture d'un rapport détaillé propre à chaque formulaire dans une fenêtre dédiée.",
          },
          {
            label: 'Données ',
            desc: "le rapport est récupér à l'ouverture",
          },
        ]}
        images={[
          {
            src:sondagaImg,
            alt: 'Liste des formulaires',
          },
          {
            src:detailSond,
            alt: 'Rapport détaillé',
          },
        ]}
        ctaLabel="Découvrir les formulaires"
        ctaHref="/app/formulaires"
      />


    </div>
  )
}
