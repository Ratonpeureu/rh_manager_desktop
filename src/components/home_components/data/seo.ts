import { tt } from '@/i18n/translate';
export type Funnel = "TOFU" | "MOFU" | "BOFU";

export const KEYWORDS: Record<Funnel, string[]> = {
  // Large audience, intention informationnelle
  TOFU: [
    "qu'est-ce qu'un SIRH",
    "gestion des RH en Afrique",
    "digitalisation des ressources humaines",
    "gestion du personnel PME",
    "suivi du temps de travail",
    "calcul IPRES CSS Sénégal",
  ],
  // Comparaison / évaluation d'une solution
  MOFU: [
    "comparatif des logiciels SIRH",
    "logiciel de paie pour PME",
    "logiciel de paie Sénégal",
    "logiciel de gestion des congés",
    "logiciel de pointage des employés",
    "logiciel de recrutement Afrique",
    "SIRH on-premise",
  ],
  // Intention d'achat
  BOFU: [
    "prix solution SIRH",
    "tarif logiciel de paie FCFA",
    "essai gratuit SIRH",
    "demander une démo SIRH",
    "logiciel SIRH sur devis",
  ],
};

export type PageSeo = {
  /** Mot-clé principal → <h1> */
  h1: string;
  /** Mots-clés secondaires → un par <h2> */
  h2: string[];
  title: string;
  description: string;
  funnel: Funnel;
};

export const SEO: Record<string, PageSeo> = {
  home: {
    h1: "Logiciel SIRH et paie conforme Sénégal",
    h2: [
      "Moteur de paie conforme Sénégal (IPRES, CSS, TRIMF, IR)",
      "Pointage et suivi du temps de travail",
      "Gestion des congés et absences",
      "Documents RH chiffrés et messagerie sécurisée",
      "Tarifs du logiciel SIRH en FCFA",
    ],
    title: tt("RH Manager — Logiciel SIRH & paie conforme Sénégal pour PME"),
    description:
      tt("RH Manager centralise la paie conforme Sénégal (IPRES, CSS, TRIMF, IR), le pointage temps réel, les congés et les documents RH chiffrés. SIRH pensé pour les PME d'Afrique francophone."),
    funnel: "TOFU",
  },
  modules: {
    h1: "Modules du logiciel SIRH RH Manager",
    h2: [
      "Module paie et bulletins",
      "Module pointage et présence",
      "Module congés et absences",
      "Module recrutement et discipline RH",
    ],
    title: tt("Modules SIRH : paie, pointage, congés, recrutement | RH Manager"),
    description:
      tt("Détail des modules RH Manager : configuration de paie, masse salariale, pointage, congés, contrats, discipline RH, documents et rapports."),
    funnel: "MOFU",
  },
  portfolio: {
    h1: "Réalisations et cas d'usage RH Manager",
    h2: ["Projets déployés", "Secteurs accompagnés", "Résultats obtenus"],
    title: tt("Réalisations & cas d'usage SIRH | RH Manager"),
    description:
      tt("Découvrez les réalisations et cas d'usage de RH Manager : déploiements SIRH, paie et gestion du personnel en Afrique francophone."),
    funnel: "MOFU",
  },
  extensions: {
    h1: "Extensions et intégrations du SIRH RH Manager",
    h2: ["Extensions de paie", "Extensions de gestion du temps", "Intégrations métier"],
    title: tt("Extensions & intégrations SIRH | RH Manager"),
    description:
      tt("Étendez votre SIRH avec les extensions RH Manager : paie, temps de travail, documents et intégrations métier."),
    funnel: "MOFU",
  },
  blog: {
    h1: "Actualités RH, paie et digitalisation",
    h2: [
      "Réglementation de la paie au Sénégal",
      "Gestion des ressources humaines en PME",
      "Digitalisation RH en Afrique",
    ],
    title: tt("Actualités RH, paie et digitalisation | RH Manager"),
    description:
      tt("Guides et actualités sur la gestion des ressources humaines, la réglementation de la paie et la digitalisation RH en Afrique francophone."),
    funnel: "TOFU",
  },
  politique: {
    h1: "Politique de confidentialité",
    h2: ["Données collectées", "Durée de conservation", "Vos droits"],
    title: tt("Politique de confidentialité | RH Manager"),
    description:
      tt("Politique de confidentialité de RH Manager : données collectées, finalités, durées de conservation et exercice de vos droits."),
    funnel: "TOFU",
  },
  guideConfigPaie: {
    h1: "Guide de configuration de la paie",
    h2: [
      "Paramétrer les taux IPRES et CSS",
      "Barèmes TRIMF et impôt sur le revenu",
      "Heures normales et majorations d'heures supplémentaires",
    ],
    title: tt("Guide de configuration de la paie (IPRES, CSS, TRIMF, IR) | RH Manager"),
    description:
      tt("Pas à pas pour configurer la paie dans RH Manager : tranches IPRES A et B, CSS maladie et AT/PF, barèmes TRIMF et IR, heures supplémentaires."),
    funnel: "MOFU",
  },
  guideMessagerie: {
    h1: "Guide de la messagerie RH sécurisée",
    h2: [
      "Envoyer un message chiffré de bout en bout",
      "Révocation et expiration des accès",
      "Bonnes pratiques de sécurité",
    ],
    title: tt("Guide de la messagerie RH chiffrée | RH Manager"),
    description:
      tt("Utiliser la messagerie chiffrée de bout en bout de RH Manager : envoi sécurisé, révocation d'accès, expiration et bonnes pratiques."),
    funnel: "MOFU",
  },
};