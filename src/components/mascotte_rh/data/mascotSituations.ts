import type { MascotSituation } from '../types/mascot';
import { tt } from '@/i18n/translate';

export const MASCOT_NAME = 'Mor';

export const heroPose = {
  name: 'Mor Accueil',
  image: "/mascote_mor/b41c215b-9d87-4b31-bd74-697e1f7d9026.webp",

  reference: "/mascote.webp"
};

export const toolSituations: MascotSituation[] = [
{
  id: 'salaire',
  name: 'Mor Calculateur',
  tool: 'Calculateur de salaire brut / net',
  description:
  tt("Pose de référence pour les écrans de calcul : calculatrice en main, pièces qui tournent autour de lui. À utiliser en en-tête de formulaire et sur l’état vide du simulateur."),
  image: "/mascote_mor/5c6ce91b-aad0-4fbf-9a97-f1e7bf3f3ba5.webp",

  motion: 'tap',
  accent: 'brand',
  loop: 'Frappe sur les touches · boucle 2,4 s'
},
{
  id: 'ipres',
  name: 'Mor Épargne',
  tool: 'Calculateur IPRES',
  description:
  tt("Cotisation retraite : la pièce tombe dans la tirelire. Idéale pour illustrer la projection de pension et les récapitulatifs de cotisations annuelles."),
  image: "/mascote_mor/d9471052-53ee-4ceb-97b2-481e2e6d8ab0.webp",

  motion: 'drop',
  accent: 'leaf',
  loop: 'Pièce qui tombe · boucle 2,8 s'
},
{
  id: 'css',
  name: 'Mor Protection',
  tool: 'Calculateur CSS',
  description:
  tt("Bouclier de couverture sociale, posture rassurante. Pensée pour les modules prestations familiales et pour les messages de conformité."),
  image: "/mascote_mor/b95355ce-df04-46cf-909d-c60095f56d79.webp",

  motion: 'guard',
  accent: 'brand',
  loop: 'Respiration du bouclier · boucle 2,6 s'
},
{
  id: 'indemnite',
  name: 'Mor Arbitre',
  tool: 'Calculateur d’indemnités',
  description:
  tt("Balance de justice et contrat scellé : la posture la plus sérieuse du kit. À réserver aux fins de contrat, préavis et indemnités de licenciement."),
  image: "/mascote_mor/54faa918-aa8a-4852-8c43-30391a1a97e8.webp",

  motion: 'weigh',
  accent: 'violet',
  loop: 'Balance qui oscille · boucle 3,6 s'
},
{
  id: 'conges',
  name: 'Mor Vacances',
  tool: 'Calculateur de congés',
  description:
  tt("Serviette, ballon et planning au mur : le ton le plus léger du kit. Pour le solde de congés, la validation d’une demande et les absences approuvées."),
  image: "/mascote_mor/c9ca4cb7-68e6-434b-bb6d-fc5e4d23d7c3.webp",

  motion: 'lounge',
  accent: 'mane',
  loop: 'Balancement détendu · boucle 4,2 s'
},
{
  id: 'facture',
  name: 'Mor Facturier',
  tool: 'Générateur de factures',
  description:
  tt("Le reçu se déroule dans ses pattes, stylo prêt à signer. Pour l’aperçu de facture, la confirmation d’envoi et les modèles de documents."),
  image: "/mascote_mor/0f344793-d41d-4962-9c14-116f28f0c03b.webp",

  motion: 'unroll',
  accent: 'berry',
  loop: 'Reçu qui se déroule · boucle 3 s'
},
{
  id: 'dashboard',
  name: 'Mor Guide',
  tool: 'Tableau de bord & onboarding',
  description:
  tt("Il présente un panneau de données flottant. La pose de narration : visite guidée, nouveautés produit, info-bulles d’aide contextuelle."),
  image: "/mascote_mor/cfa1ef8f-d91c-4342-aba0-7db8b43620b8.webp",

  motion: 'present',
  accent: 'brand',
  loop: 'Geste de présentation · boucle 3,4 s'
}];


export const roleSituations: MascotSituation[] = [
{
  id: 'rh',
  name: 'Mor Gestionnaire RH',
  tool: 'Gestion des ressources humaines',
  description:
  tt("Presse-papiers, checklist et fiches employés qui flottent autour de lui : la pose du métier lui-même. Pour l’annuaire du personnel, les dossiers salariés et les workflows de validation."),
  image: "/mascote_mor/42a35060-1556-45ee-aab1-474582619cf6.webp",

  motion: 'brief',
  accent: 'brand',
  loop: 'Fiches qui flottent · boucle 3 s'
},
{
  id: 'dg',
  name: 'Mor Directeur Général',
  tool: 'Direction & pilotage',
  description:
  tt("Costume, cravate et parapheur sous le bras : la version la plus formelle de Mor. À réserver aux espaces de direction, rapports consolidés et validations de haut niveau."),
  image: "/mascote_mor/076e7284-d1e5-4047-bbee-ab4b6f7bd706.webp",

  motion: 'stand',
  accent: 'violet',
  loop: 'Posture assurée · boucle 4 s'
},
{
  id: 'don',
  name: 'Mor Merci',
  tool: 'Remerciement après un don',
  description:
  tt("Cœur serré contre lui, petite révérence : la seule pose du kit tournée vers la gratitude. Écran de confirmation de don et e-mail de remerciement."),
  image: "/mascote_mor/f0d3fd07-a2fb-4f73-8c58-1753d7d67745.webp",

  motion: 'heart',
  accent: 'berry',
  loop: 'Battement de cœur · boucle 2,2 s'
},
{
  id: 'compte',
  name: 'Mor Invitation',
  tool: 'Création de compte',
  description:
  tt("Clé en patte, il désigne un formulaire d’inscription flottant. La pose de conversion : mur d’inscription, fonctionnalité verrouillée, fin d’essai gratuit."),
  image: "/mascote_mor/fffcece4-8a9e-405b-99a9-7fac847f2e9e.webp",

  motion: 'invite',
  accent: 'leaf',
  loop: 'Geste d’invitation · boucle 2,9 s'
}];


export const stateSituations: MascotSituation[] = [
{
  id: 'thinking',
  name: 'Mor Réflexion',
  tool: 'Chargement & état vide',
  description:
  tt("Patte au menton, bulle d’interrogation : à afficher pendant un calcul en cours ou quand aucune donnée n’a encore été saisie."),
  image: "/mascote_mor/f65bf6ee-38e3-4941-b5da-e1e09e9367cc.webp",

  motion: 'ponder',
  accent: 'mane',
  loop: 'Bascule pensive · boucle 3,8 s'
},
{
  id: 'celebrate',
  name: 'Mor Bravo',
  tool: 'Succès & confirmation',
  description:
  tt("Saut, confettis, pattes en l’air. Réservée aux moments de réussite : paie clôturée, facture envoyée, congé validé."),
  image: "/mascote_mor/7e12669b-7937-4423-93c6-5800d7249bc0.webp",

  motion: 'cheer',
  accent: 'leaf',
  loop: 'Saut de joie · boucle 1,6 s'
},
{
  id: 'welcome',
  name: 'Mor Accueil',
  tool: 'Connexion & bienvenue',
  description:
  tt("La pose canonique, patte levée. Écran de connexion, première ouverture de compte et fiche d’identité de la marque."),
  image: "/mascote_mor/b41c215b-9d87-4b31-bd74-697e1f7d9026.webp",

  motion: 'wave',
  accent: 'brand',
  loop: 'Salut de la patte · boucle 3,2 s'
}];