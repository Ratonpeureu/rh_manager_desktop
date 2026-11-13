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
import { tt } from '@/i18n/translate';

export function ModulesShowcase() {
  return (
    <div id="modules" className="bg-white border-y border-ink-200">
      {/* ─── Module : Bulletins de salaire ─── */}
      <PageModule
        id="module-bulletins"
        eyebrow={tt("Module · Bulletins de paie")}
        title={tt("Calculez, suivez et envoyez vos")}
        highlight="bulletins"
        description={tt("Un poste de pilotage complet pour la paie : calcul individuel ou en masse, suivi du workflow de validation, détection des rejets, envoi aux employés et archive ZIP de la période — le tout sur une seule page.")}
        features={[
          {
            label: tt("Calcul individuel"),
            desc: tt("calcul d'un bulletin avec contexte du mois (KPI, sanctions, période d'essai, absences)."),
          },
          {
            label: tt("Calcul en masse"),
            desc: tt("lancez tous les employés actifs ou une sélection précise en un clic."),
          },
          {
            label: tt("Workflow & statuts"),
            desc: tt("brouillons, validés RH, validés compta, payés — et vue dédiée aux rejetés."),
          },
          {
            label: tt("Envoi & archive"),
            desc: tt("envoi aux employés avec message RH, et export ZIP de toute la période."),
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
        ctaLabel={tt("Découvrir les bulletins")}
        ctaHref="/app/paie/bulletins"
      />

      {/* ─── Module : Configuration & Masse salariale ─── */}
      <PageModule
        id="module-paie"
        eyebrow={tt("Module · Configuration & masse salariale")}
        title={tt("Paramétrez votre paie avec une")}
        highlight={tt("précision légale")}
        description={tt("Trois espaces en un : configuration des taux et barèmes conformes Sénégal, vue comptable agrégée de la masse salariale, et saisie des éléments manuels par employé. Modifiable à tout moment.")}
        features={[
          {
            label: tt("Configuration légale"),
            desc: tt("taux IPRES & CSS, barèmes TRIMF et IR, heures normales et majorations."),
          },
          {
            label: tt("Masse salariale"),
            desc: tt("vue agrégée par période : brut, net versé, cotisations et coût total entreprise."),
          },
          {
            label: tt("Éléments manuels"),
            desc: tt("avances, acomptes, rappels et retenues exceptionnelles par employé et période."),
          },
          {
            label: tt("Régime par défaut"),
            desc: tt("définissez le régime appliqué quand un employé n'en a pas de spécifique."),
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
        ctaLabel={tt("Découvrir la configuration")}
        ctaHref="/app/paie"
      />

      {/* ─── Module : Éléments manuels (avances & rappels) ─── */}
      <PageModule
        id="module-elements-manuels"
        eyebrow={tt("Module · Éléments manuels")}
        title={tt("Saisissez avances, acomptes et")}
        highlight="rappels"
        description={tt("Une saisie ponctuelle, par employé et par période, des avances, acomptes, rappels et retenues exceptionnelles. Recherchez un employé, choisissez le mois (AAAA-MM), et suivez en temps réel l'impact sur le net avec un solde calculé automatiquement.")}
        features={[
          {
            label: tt("Sélection par employé & période"),
            desc: tt("recherche par nom, prénom ou matricule, puis choix du mois ciblé pour isoler les éléments de la période exacte."),
          },
          {
            label: tt("Cinq types d'éléments"),
            desc: tt("avance, acompte, rappel, retenue exceptionnelle ou autre — chacun marqué comme retenue (déduit du net) ou ajout, et imposable ou non."),
          },
          {
            label: tt("Solde net en direct"),
            desc: tt("trois compteurs synthétisent les ajouts (rappels), les retenues/avances et le solde net pour la période sélectionnée."),
          },
          {
            label: tt("Liste détaillée & suppression"),
            desc: tt("tableau type, libellé, montant, nature et date de création, avec suppression d'un élément en un clic."),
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
        ctaLabel={tt("Découvrir les éléments manuels")}
        ctaHref="/app/paie"
      />



      {/* ─── Module : Messagerie interne & Secure Send ─── */}
      <PageModule
        id="module-messagerie"
        eyebrow={tt("Module · Messagerie interne")}
        title={tt("Échangez en interne avec un envoi")}
        highlight={tt("chiffré")}
        description={tt("Une boîte RH isolée pour vos échanges internes, doublée d'un envoi sécurisé chiffré de bout en bout (modèle Tutanota). Dossiers, recherche, réponses, transferts et pièces jointes — plus une boîte sécurisée séparée avec code de déchiffrement transmis hors-bande.")}
        features={[
          {
            label: tt("Boîte RH & dossiers"),
            desc: tt("boîte de réception, non lus, envoyés et tous les messages, avec compteurs (reçus, non lus, envoyés, total) et recherche instantanée."),
          },
          {
            label: tt("Composer & répondre"),
            desc: tt("destinataire avec autocomplétion des contacts, sujet, corps, réponse et transfert, pièces jointes chiffrées (50 Mo/fichier, 100 Mo cumulés)."),
          },
          {
            label: tt("Secure Send (E2E)"),
            desc: tt("chiffrement AES-256-GCM, phrase secrète d'entreprise locale, expiration en heures, nombre d'ouvertures max et code de déchiffrement à transmettre hors-bande."),
          },
          {
            label: tt("Boîte sécurisée"),
            desc: tt("paquets reçus et envoyés, ouverture par code (5 tentatives avant verrouillage), statuts ouvert/révoqué/expiré/verrouillé/épuisé et révocation."),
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
        ctaLabel={tt("Découvrir la messagerie")}
        ctaHref="/app/messagerie"
      />

      {/* ─── Module : Import & Migration de données ─── */}
      <PageModule
        id="module-import"
        eyebrow={tt("Module · Import & migration")}
        title={tt("Importez vos employés depuis n'importe quelle & Configuration Badge ")}
        highlight="source"
        description={tt("Un assistant en deux étapes pour migrer vos données : choisissez la source, puis connectez-vous ou téléversez un fichier. Fichiers Excel/CSV/JSON, bases relationnelles, MongoDB ou tunnel SSH — la source choisie est préservée tout au long du processus.")}
        features={[
          {
            label: tt("Huit sources"),
            desc: tt("fichier Excel/CSV/JSON, MySQL, PostgreSQL, MariaDB, SQL Server, Oracle, MongoDB et connexion via tunnel SSH."),
          },
          {
            label: tt("Téléversement de fichier"),
            desc: tt("glisser-déposer ou parcourir, détection de l'extension et retour du nombre de lignes importées."),
          },
          {
            label: tt("Connexions bases SQL"),
            desc: tt("hôte, port, identifiants, base, table ou requête SQL libre, avec test de connexion, aperçu et import."),
          },
          {
            label: tt("MongoDB & SSH"),
            desc: tt("URI MongoDB (base/collection) et tunnel SSH avec base distante, chacun avec test de connexion et import."),
          },
          {
            label:tt("Configuration de badge d'entreprise pour vos employe"),
            desc:tt("Configuration du badge , Simple ,intuitif et rapide a impremier, personnalible ajout,logo,photo employe, code barre")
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
        ctaLabel={tt("Découvrir l'import")}
        ctaHref="/app/import"
      />

      {/* ─── Module : Discipline & sanctions ─── */}
      <PageModule
        id="module-disciplinaire"
        eyebrow={tt("Module · Discipline & sanctions")}
        title={tt("Pilotez vos procédures")}
        highlight="disciplinaires"
        description={tt("Quatre espaces en un : un tableau de bord consolidé, l'envoi de demandes RH formelles, le suivi des jours de mise à pied consultés par la paie et le pointage.")}
        features={[
          {
            label: tt("Tableau de bord consolidé"),
            desc: tt("synthèse en lecture seule des demandes (total, en attente, répondu, ignoré, clôturé), des sanctions (en attente paie, appliquées, annulées, total retenu) et des jours de mise à pied actifs par période."),
          },
          {
            label: tt("Demandes RH formelles"),
            desc: tt("justifications d'absence ou de retard, demandes d'explication, avertissements et mises en demeure, avec objet, message, délai de réponse et notification email interne."),
          },
          {
            label: tt("Sanctions & retenues"),
            desc: tt("avertissement, blâme, mise à pied, retenue sur salaire ou licenciement — mode de retenue fixe, pourcentage, prorata jours ou horaire, avec effet paie et effet planning."),
          },
          {
            label: tt("Recours & jours suspendus"),
            desc: tt("décision sur le recours (maintenu, annulé, allégé), marquage appliquée, annulation, et consultation des jours de mise à pied par période."),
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
        ctaLabel={tt("Découvrir le disciplinaire")}
        ctaHref="/app/disciplinaire"
      />

      {/* ─── Module : Notifications & moteur de règles ─── */}
      <PageModule
        id="module-notifications"
        eyebrow={tt("Module · Notifications")}
        title={tt("Centralisez vos alertes avec un")}
        highlight={tt("moteur de règles")}
        description={tt("Un centre de notifications en deux vues : un flux des notifications générées avec compteurs lus/non lus.")}
        features={[
          {
            label: tt("Flux & compteurs"),
            desc: tt("notifications par priorité (info, attention, critique, succès), filtre toutes/non lues, marquage lu individuel ou global, évaluation des règles et purge au-delà de 30 jours."),
          },
          {
            label: tt("Règles de notification"),
            desc: tt("douze types — absences consécutives, cumul de retards, KPI, score d'évaluation, fin de contrat, anniversaire, formulaires, bulletin rejeté, document expiré — activables et désactivables."),
          },
          {
            label: tt("Conditions typées"),
            desc: tt("champs de déclenchement adaptés à chaque type (jours, minutes, dates, booléens)"),
          },
          {
            label: tt("Ciblage sélectionnable"),
            desc: tt("cible tous, employés, département, poste ou formulaires, avec sélecteurs d'employés et de formulaires chargés depuis l'API — aucun identifiant saisi à la main."),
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
        ctaLabel={tt("Découvrir les notifications")}
        ctaHref="/app/notifications"
      />

      {/* ─── Module Visio : avec vidéo + une image ─── */}
      <PageModule
        id="module-visio"
        eyebrow={tt("Module · Visioconférence")}
        title={tt("Créez, planifiez et rejoignez vos")}
        highlight={tt("réunions vidéo")}
        description={tt("Des salles vidéo privées et sécurisées, créées en quelques secondes : planifiez ou lancez une réunion immédiate, invitez vos employés, et continuez à naviguer dans l'app sans couper l'appel grâce à l'overlay persistant.")}
        features={[
          {
            label: tt("Création & planification"),
            desc: tt("titre, date/heure de planification (ou réunion immédiate), durée prévue et sélection des participants par recherche nom, prénom, matricule ou poste."),
          },
          {
            label: tt("Suivi des réunions"),
            desc: tt("compteurs total, planifiées, en direct et terminées, recherche par titre ou identifiant, et filtre par statut."),
          },
          {
            label: tt("Rôles & invitations"),
            desc: tt("modérateur identifié, invitation de participants supplémentaires aux réunions planifiées et avatars des invités sur chaque carte."),
          },
          {
            label: tt("Appel persistant"),
            desc: tt("rejoignez en un clic, terminez la réunion pour tous, et reprenez l'appel en cours sans interrompre votre navigation."),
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
        ctaLabel={tt("Découvrir la visio")}
        ctaHref="/app/visio"
      />

      {/* ─── Module : Pointage temps réel ─── */}
      <PageModule
        id="module-pointage"
        eyebrow={tt("Module · Pointage")}
        title={tt("Badgez vos employés en")}
        highlight={tt("temps réel")}
        description={tt("Une station de badgeage en deux étapes : choisissez l'action, puis sélectionnez l'employé. Arrivée, pause, fin de pause et départ, avec raccourcis clavier, confirmation animée et statistiques de présence en direct.")}
        features={[
          {
            label: tt("Quatre actions"),
            desc: tt("arrivée, pause, fin de pause et départ, sélectionnables au clic ou via les raccourcis clavier 1/2/3/4."),
          },
          {
            label: tt("Sélection rapide"),
            desc: tt("recherche par nom, prénom ou matricule, grille d'employés avec avatar et pointage en un clic."),
          },
          {
            label: tt("Stats en direct"),
            desc: tt("effectif, en service, en pause et absents"),
          },
          {
            label: tt("Confirmation & secours"),
            desc: tt("overlay de confirmation animé après chaque pointage, saisie manuelle par matricule en secours et mise en veille après inactivité."),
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
        ctaLabel={tt("Découvrir le pointage")}
        ctaHref="/app/pointage"
      />

      {/* ─── Module : Paramètres de l'entreprise ─── */}
      <PageModule
        id="module-parametres"
        eyebrow={tt("Module · Paramètres entreprise")}
        title={tt("Configurez votre entreprise en")}
        highlight={tt("cinq étapes")}
        description={tt("Un espace d'administration complet protégé par phrase secrète : profil entreprise, localisation du siège avec zone de sécurité, adresses IP autorisées, planning hebdomadaire importé et recherche du planning par matricule.")}
        features={[
          {
            label: tt("Profil & localisation"),
            desc: tt("nom, secteur, contacts, adresse et description, plus le siège positionné sur carte définissant une zone de sécurité de 40 km."),
          },
          {
            label: tt("Sécurité IP"),
            desc: tt("liste des adresses IP autorisées (jusqu'à 10), ajout et suppression — chaque modification protégée par la phrase secrète."),
          },
          {
            label: tt("Planning hebdomadaire"),
            desc: tt("import de fichier Excel/CSV, statistiques de reconnaissance (total, reconnus, inconnus) et alertes de cohérence avec la base employés."),
          },
          {
            label: tt("Recherche & import avancé"),
            desc: tt("consultation de la semaine type d'un employé par matricule, et accès direct à l'import depuis une base externe."),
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
        ctaLabel={tt("Découvrir les paramètres")}
        ctaHref="/app/parametres"
      />

      {/* ─── Module : Gestion documentaire ─── */}
      <PageModule
        id="module-documents"
        eyebrow={tt("Module · Gestion documentaire")}
        title={tt("Centralisez et envoyez vos")}
        highlight="documents"
        description={tt("Un coffre-fort documentaire pour toute l'entreprise : factures, CV, fiches de paie, documents RH, formulaires et rapports. Importez par glisser-déposer, prévisualisez, organisez et envoyez par email — le tout sur une seule page.")}
        features={[
          {
            label: tt("Import & types"),
            desc: tt("glisser-déposer ou sélection de fichiers (PDF, images, Word, Excel, CSV, TXT) classés par type : facture, CV, fiche de paie, document RH, formulaire ou rapport, avec compteur par type."),
          },
          {
            label: tt("Aperçu & édition"),
            desc: tt("prévisualisation intégrée des images, PDF, HTML et fichiers texte (modifiables et enregistrables), avec métadonnées, tags, statut (brouillon, validé, archivé) et remplacement de fichier."),
          },
          {
            label: tt("Recherche & tri"),
            desc: tt("recherche par nom, catégorie, employé ou tags, filtre par statut, tri par date, nom ou taille, et bascule entre vue liste et vue grille."),
          },
          {
            label: tt("Envoi par email"),
            desc: tt("envoi à tous les employés avec pièces jointes, ou envoi d'un document précis à une sélection de destinataires avec téléchargement automatique du fichier et suivi des envois en temps réel."),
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
        ctaLabel={tt("Découvrir les documents")}
        ctaHref="/app/documents"
      />

      {/* ─── Module : Formulaires RH ─── */}
      <PageModule
        id="module-formulaires"
        eyebrow={tt("Module · Formulaires RH")}
        title={tt("Gérez et analysez vos")}
        highlight="formulaires"
        description={tt("Un espace de gestion des formulaires RH avec une liste consolidée et un rapport détaillé par formulaire, consultable à la demande dans une fenêtre dédiée.")}
        features={[
          {
            label: tt("Liste des formulaires"),
            desc: tt("tableau consolidé de vos formulaires RH affichés sur une seule page."),
          },
          {
            label: tt("Rapport par formulaire"),
            desc: tt("ouverture d'un rapport détaillé propre à chaque formulaire dans une fenêtre dédiée."),
          },
          {
            label: tt("Données "),
            desc: tt("le rapport est récupér à l'ouverture"),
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
        ctaLabel={tt("Découvrir les formulaires")}
        ctaHref="/app/formulaires"
      />


    </div>
  )
}
