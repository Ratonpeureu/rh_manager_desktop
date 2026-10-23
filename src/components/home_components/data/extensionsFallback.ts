import type { Extension, ExtensionKey } from '../types/extension';
import { extensionLogoUrl, extensionLottieUrl } from '../lib/extensionsEndpoints';

/**
 * Métadonnées de repli.
 *
 * rh_manager reste l'unique source de vérité : `lib/extensionsApi.ts` remplace
 * ces valeurs dès que `/api/extensions/{key}/content` et `/guide` répondent.
 * Ce fichier garantit que la vitrine publique reste affichable (branding, logo,
 * guide) même sans backend joignable — jamais de section vide sur la home.
 */
export const EXTENSION_KEYS: ExtensionKey[] = ['collabo', 'koodo', 'interfacio', 'fleetcar'];

export const extensionsFallback: Extension[] = [
{
  key: 'collabo',
  slug: 'collabo',
  name: 'Collabo',
  tagline: 'La collaboration qui reste lisible',
  category: 'Collaboration',
  family: 'human',
  logoSrc: extensionLogoUrl('collabo'),
  lottieSrc: extensionLottieUrl('collabo'),
  signature: '#4338CA',
  signatureSoft: '#EEF0FF',
  onSignature: '#FFFFFF',
  palette: [
  { name: 'Indigo signature', hex: '#4338CA', role: 'Actions primaires' },
  { name: 'Indigo voile', hex: '#EEF0FF', role: 'Fonds de marque' },
  { name: 'Encre', hex: '#171714', role: 'Texte' }],

  typography: { display: 'Instrument Serif', sans: 'Inter', mono: 'JetBrains Mono' },
  shortDescription:
  'Espaces de travail, tâches partagées et fils de discussion rattachés aux dossiers RH — sans quitter rh_manager.',
  longDescription:
  'Collabo transforme les échanges dispersés en dossiers traçables : chaque tâche, chaque décision et chaque pièce jointe reste attachée au collaborateur ou au projet concerné.',
  keywords: ['tâches', 'espaces', 'discussions', 'décisions'],
  features: [
  { title: 'Espaces par équipe', description: 'Un espace par service, avec droits hérités du répertoire employés.' },
  { title: 'Tâches assignables', description: 'Échéances, responsables et rappels automatiques.' },
  { title: 'Fils rattachés aux dossiers', description: 'Chaque discussion pointe vers un employé ou un contrat.' },
  { title: 'Journal de décisions', description: 'Historique horodaté, exportable en PDF.' }],

  version: '2.4.0',
  publisher: 'rh_manager',
  updated: 'Juin 2026',
  guide: {
    intro:
    'Ce guide couvre la prise en main complète de Collabo : création d’un espace, invitation des membres, gestion des tâches et archivage des décisions.',
    readingTime: '8 min de lecture',
    sections: [
    {
      id: 'collabo-demarrage',
      index: 1,
      title: 'Créer votre premier espace',
      body: [
      'Un **espace** regroupe les membres, les tâches et les discussions d’une même équipe. Créez-en un par service plutôt qu’un espace général : les droits sont alors hérités automatiquement du répertoire employés.',
      '1. Ouvrez Collabo depuis le marketplace, puis **Nouvel espace**.',
      '2. Nommez l’espace d’après le service (ex. « Paie & Comptabilité »).',
      '3. Sélectionnez le service source : les membres actifs sont ajoutés.',
      '> Un employé sorti de l’effectif perd immédiatement l’accès à l’espace, sans action manuelle.'].
      join('\n\n')
    },
    {
      id: 'collabo-taches',
      index: 2,
      title: 'Gérer les tâches',
      body: [
      'Chaque tâche porte un responsable, une échéance et un statut. Les rappels partent la veille de l’échéance dans le centre de notifications rh_manager.',
      '- **À faire** : créée, non commencée.',
      '- **En cours** : un responsable a démarré.',
      '- **Bloquée** : motif obligatoire, remonté au responsable d’espace.',
      '- **Terminée** : horodatée, non modifiable.'].
      join('\n\n')
    },
    {
      id: 'collabo-decisions',
      index: 3,
      title: 'Journal de décisions',
      body: [
      'Toute décision consignée devient une entrée immuable du journal : auteur, date, contexte et pièces jointes.',
      '| Élément | Modifiable | Exportable |',
      '| Décision | Non | PDF |',
      '| Commentaire | 15 min | PDF |',
      '| Pièce jointe | Non | ZIP |'].
      join('\n\n')
    },
    {
      id: 'collabo-droits',
      index: 4,
      title: 'Droits et confidentialité',
      body: [
      'Les rôles Collabo se calquent sur ceux de rh_manager. Un membre ne voit jamais un espace auquel il n’appartient pas, et les pièces jointes héritent du chiffrement du coffre-fort documents.',
      '> Les administrateurs de la base ne peuvent pas lire les pièces jointes : elles sont chiffrées avant stockage.'].
      join('\n\n')
    }],

    faq: [
    {
      question: 'Faut-il un compte séparé pour Collabo ?',
      answer: 'Non. Collabo utilise la session rh_manager et les rôles déjà définis pour vos collaborateurs.'
    },
    {
      question: 'Peut-on archiver un espace sans le supprimer ?',
      answer:
      'Oui. Un espace archivé reste consultable en lecture seule et son journal de décisions demeure exportable.'
    }]

  }
},
{
  key: 'koodo',
  slug: 'koodo',
  name: 'Koodo',
  tagline: 'Vos processus RH, en règles claires',
  category: 'Automatisation',
  family: 'technical',
  logoSrc: extensionLogoUrl('koodo'),
  lottieSrc: extensionLottieUrl('koodo'),
  signature: '#0E7490',
  signatureSoft: '#E3F5F9',
  onSignature: '#FFFFFF',
  palette: [
  { name: 'Cyan profond', hex: '#0E7490', role: 'Actions primaires' },
  { name: 'Cyan voile', hex: '#E3F5F9', role: 'Fonds de marque' }],

  typography: { display: 'Instrument Serif', sans: 'Inter', mono: 'JetBrains Mono' },
  shortDescription:
  'Automatisez les enchaînements RH : déclencheur, condition, action — sans écrire une ligne de code.',
  longDescription:
  'Koodo écoute les évènements rh_manager (pointage, contrat, congé, sanction) et déclenche les actions que vous décrivez en règles lisibles.',
  keywords: ['automatisation', 'règles', 'déclencheurs'],
  features: [
  { title: 'Déclencheurs natifs', description: 'Fin de contrat, absence répétée, seuil d’heures sup.' },
  { title: 'Conditions combinables', description: 'Service, ancienneté, type de contrat, KPI.' },
  { title: 'Actions chaînées', description: 'Notification, email, tâche Collabo, marquage dossier.' },
  { title: 'Simulateur à blanc', description: 'Rejouez une règle sur le mois écoulé avant activation.' }],

  version: '1.9.2',
  publisher: 'rh_manager',
  updated: 'Mai 2026',
  guide: {
    intro:
    'Apprenez à construire une règle Koodo de bout en bout : choisir un déclencheur, poser des conditions sûres, puis activer sans risque grâce au simulateur.',
    readingTime: '6 min de lecture',
    sections: [
    {
      id: 'koodo-anatomie',
      index: 1,
      title: 'Anatomie d’une règle',
      body: [
      'Une règle Koodo se lit comme une phrase : **quand** ceci arrive, **si** ces conditions sont vraies, **alors** faire cela.',
      '- **Déclencheur** : l’évènement rh_manager observé.',
      '- **Conditions** : filtres évalués au moment du déclenchement.',
      '- **Actions** : exécutées dans l’ordre, avec journal d’exécution.'].
      join('\n\n')
    },
    {
      id: 'koodo-simulateur',
      index: 2,
      title: 'Simuler avant d’activer',
      body: [
      'Le simulateur rejoue la règle sur une période passée et liste ce qui **aurait** été déclenché, sans rien envoyer.',
      '1. Enregistrez la règle en **brouillon**.',
      '2. Choisissez une période de référence (30 jours conseillés).',
      '3. Lisez le rapport : déclenchements, conditions rejetées et motif exact.',
      '> Activez uniquement après un rapport lu. Une règle mal filtrée peut notifier tout l’effectif.'].
      join('\n\n')
    },
    {
      id: 'koodo-journal',
      index: 3,
      title: 'Journal et reprise sur erreur',
      body: [
      'Chaque exécution est tracée : horodatage, employé concerné, actions réussies et échouées. Une action en échec est réessayée trois fois, puis signalée au responsable de la règle.'].
      join('\n\n')
    }],

    faq: [
    {
      question: 'Une règle peut-elle modifier un bulletin de paie ?',
      answer:
      'Non. Koodo peut créer une tâche ou une alerte, jamais écrire dans un bulletin : le moteur de paie reste seul maître du calcul.'
    },
    {
      question: 'Combien de règles peut-on activer ?',
      answer: 'Il n’y a pas de limite fonctionnelle ; les règles sont évaluées séquentiellement par déclencheur.'
    }]

  }
},
{
  key: 'interfacio',
  slug: 'interfacio',
  name: 'Interfacio',
  tagline: 'Vos outils, une seule passerelle',
  category: 'Intégrations',
  family: 'technical',
  logoSrc: extensionLogoUrl('interfacio'),
  lottieSrc: extensionLottieUrl('interfacio'),
  signature: '#B45309',
  signatureSoft: '#FBF0DF',
  onSignature: '#FFFFFF',
  palette: [
  { name: 'Ambre brûlé', hex: '#B45309', role: 'Actions primaires' },
  { name: 'Ambre voile', hex: '#FBF0DF', role: 'Fonds de marque' }],

  typography: { display: 'Instrument Serif', sans: 'Inter', mono: 'JetBrains Mono' },
  shortDescription:
  'Connecteurs SQL, MongoDB, SSH et fichiers chiffrés pour synchroniser rh_manager avec vos systèmes existants.',
  longDescription:
  'Interfacio orchestre les échanges avec votre SI : mapping de champs, planification, journal de synchronisation et reprise sur incident.',
  keywords: ['intégration', 'migration', 'synchronisation'],
  features: [
  { title: 'Connecteurs multiples', description: 'PostgreSQL, MySQL, MongoDB, SFTP/SSH, CSV chiffré.' },
  { title: 'Mapping visuel', description: 'Associez vos colonnes aux champs rh_manager.' },
  { title: 'Planification', description: 'Synchronisation horaire, quotidienne ou à la demande.' },
  { title: 'Journal réversible', description: 'Chaque import est annulable tant qu’il n’est pas validé.' }],

  version: '3.1.0',
  publisher: 'rh_manager',
  updated: 'Avril 2026',
  guide: {
    intro:
    'Ce guide décrit la mise en place d’une synchronisation Interfacio : déclaration de la source, mapping des champs, exécution à blanc puis planification.',
    readingTime: '7 min de lecture',
    sections: [
    {
      id: 'interfacio-source',
      index: 1,
      title: 'Déclarer une source',
      body: [
      'Les identifiants de connexion sont chiffrés avant stockage et ne sont jamais réaffichés en clair.',
      '1. **Nouvelle source**, puis choisissez le type de connecteur.',
      '2. Renseignez l’hôte, le port et les identifiants dédiés (compte en lecture seule recommandé).',
      '3. Lancez **Tester la connexion** : Interfacio ne lit aucune donnée à cette étape.'].
      join('\n\n')
    },
    {
      id: 'interfacio-mapping',
      index: 2,
      title: 'Mapper les champs',
      body: [
      'Le mapping associe chaque colonne source à un champ rh_manager. Les champs obligatoires sont signalés ; un mapping incomplet bloque l’exécution.',
      '| Champ rh_manager | Obligatoire | Exemple source |',
      '| Matricule | Oui | emp_id |',
      '| Nom complet | Oui | full_name |',
      '| Date d’embauche | Non | hired_at |'].
      join('\n\n')
    },
    {
      id: 'interfacio-execution',
      index: 3,
      title: 'Exécution à blanc et planification',
      body: [
      'Une exécution à blanc produit un rapport ligne à ligne : créations, mises à jour, doublons et rejets motivés. Rien n’est écrit avant validation explicite.',
      '> Planifiez la synchronisation en heures creuses : un import volumineux verrouille brièvement l’écriture sur le répertoire employés.'].
      join('\n\n')
    }],

    faq: [
    {
      question: 'Peut-on annuler un import déjà validé ?',
      answer:
      'Un import validé reste réversible pendant 24 h via le journal de synchronisation ; passé ce délai, seule une nouvelle synchronisation corrige les données.'
    }]

  }
},
{
  key: 'fleetcar',
  slug: 'fleetcar',
  name: 'FleetCar',
  tagline: 'La flotte, en temps réel',
  category: 'Flotte & mobilité',
  family: 'technical',
  logoSrc: extensionLogoUrl('fleetcar'),
  lottieSrc: extensionLottieUrl('fleetcar'),
  signature: '#047857',
  signatureSoft: '#E4F4EC',
  onSignature: '#FFFFFF',
  palette: [
  { name: 'Vert flotte', hex: '#047857', role: 'Actions primaires' },
  { name: 'Vert voile', hex: '#E4F4EC', role: 'Fonds de marque' }],

  typography: { display: 'Instrument Serif', sans: 'Inter', mono: 'JetBrains Mono' },
  shortDescription:
  'Véhicules, affectations, carburant et entretiens rattachés aux collaborateurs et aux notes de frais.',
  longDescription:
  'FleetCar suit chaque véhicule de sa mise en service à sa sortie de flotte : affectations, kilométrage, consommation, entretiens et incidents.',
  keywords: ['flotte', 'véhicules', 'entretien', 'carburant'],
  features: [
  { title: 'Affectations nominatives', description: 'Un véhicule, un conducteur, une période.' },
  { title: 'Suivi carburant', description: 'Relevés, coût au kilomètre et dérives signalées.' },
  { title: 'Entretiens planifiés', description: 'Alertes par kilométrage ou par échéance.' },
  { title: 'Incidents documentés', description: 'Constats, photos et suites données.' }],

  version: '1.3.4',
  publisher: 'rh_manager',
  updated: 'Juin 2026',
  guide: {
    intro:
    'Prise en main de FleetCar : enregistrer un véhicule, l’affecter à un collaborateur, suivre le carburant et anticiper les entretiens.',
    readingTime: '5 min de lecture',
    sections: [
    {
      id: 'fleetcar-vehicule',
      index: 1,
      title: 'Enregistrer un véhicule',
      body: [
      'Un véhicule est identifié par son immatriculation et son kilométrage d’entrée en flotte. Ces deux valeurs conditionnent tous les calculs ultérieurs.',
      '- Immatriculation, marque, modèle, année.',
      '- Kilométrage initial et date de mise en service.',
      '- Périodicité d’entretien (en kilomètres ou en mois).'].
      join('\n\n')
    },
    {
      id: 'fleetcar-affectation',
      index: 2,
      title: 'Affecter à un collaborateur',
      body: [
      'Une affectation lie un véhicule à un employé du répertoire pour une période donnée. Les affectations ne peuvent pas se chevaucher sur un même véhicule.',
      '> À la fin d’un contrat, FleetCar signale les véhicules encore affectés au collaborateur sortant.'].
      join('\n\n')
    },
    {
      id: 'fleetcar-entretien',
      index: 3,
      title: 'Carburant et entretiens',
      body: [
      'Chaque relevé de carburant met à jour le coût au kilomètre. Un écart durable au-delà du seuil défini déclenche une alerte dans le centre de notifications.',
      '1. Saisissez le relevé : date, litres, montant, kilométrage.',
      '2. FleetCar recalcule la consommation moyenne du véhicule.',
      '3. Les entretiens dus apparaissent en tête du tableau de bord flotte.'].
      join('\n\n')
    }],

    faq: [
    {
      question: 'Les coûts remontent-ils dans la paie ?',
      answer:
      'Non. FleetCar produit des coûts de flotte ; toute retenue éventuelle reste saisie manuellement dans les éléments de paie.'
    }]

  }
}];