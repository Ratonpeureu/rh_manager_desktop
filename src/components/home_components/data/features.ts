import {
  BadgeIcon,
  BellIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalculatorIcon,
  ClockIcon,
  DatabaseIcon,
  FileSignatureIcon,
  FileTextIcon,
  MessageSquareIcon,
  ReceiptIcon,
  ScaleIcon,
  UsersIcon } from
'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface FeatureEntry {
  title: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  desc: string;
  tags: string[];
}

export const features: FeatureEntry[] = [
{
  title: 'Configuration de Paie',
  icon: CalculatorIcon,
  color: 'text-violet-600',
  bg: 'bg-violet-50',
  desc: 'Paramétrez les taux légaux sénégalais : IPRES (tranches A & B), CSS maladie + AT/PF, barèmes TRIMF & IR, heures normales et majorations HS — modifiable à tout moment.',
  tags: ['IPRES & CSS', 'Barèmes TRIMF/IR', 'Régime par défaut']
},
{
  title: 'Masse Salariale',
  icon: ReceiptIcon,
  color: 'text-rose-600',
  bg: 'bg-rose-50',
  desc: 'Vue comptable agrégée par période (brut, net versé, cotisations, coût total entreprise) et saisie d’avances, acomptes, rappels ou retenues exceptionnelles par employé.',
  tags: ['Coût employeur', 'Avances & rappels', 'Workflow par statut']
},
{
  title: 'Pointage & Présence',
  icon: ClockIcon,
  color: 'text-emerald-600',
  bg: 'bg-emerald-50',
  desc: 'Station de badgeage temps réel, pointage rapide ou manuel, statistiques et calendrier de présence consolidé.',
  tags: ['Arrivée/Départ', 'Pauses', 'Vue journalière']
},
{
  title: 'Gestion des Congés',
  icon: CalendarCheckIcon,
  color: 'text-teal-600',
  bg: 'bg-teal-50',
  desc: 'Demandes de congés, RTT et absences avec workflow d’approbation. Les soldes alimentent automatiquement le moteur de paie.',
  tags: ['Soldes & compteurs', 'Validation RH', 'Impact paie auto']
},
{
  title: 'Contrats de Travail',
  icon: FileSignatureIcon,
  color: 'text-sky-600',
  bg: 'bg-sky-50',
  desc: 'Cycle de vie complet : CDI, CDD, période d’essai, avenants et fin de contrat, avec conditionnement des règles de paie.',
  tags: ['CDI / CDD', 'Période d’essai', 'Alertes d’échéance']
},
{
  title: 'Suivi & Planning',
  icon: CalendarDaysIcon,
  color: 'text-blue-600',
  bg: 'bg-blue-50',
  desc: 'Plannings mensuels et hebdomadaires, avec comparaison automatique présence réelle contre planning prévu.',
  tags: ['Taux de présence', 'Retards cumulés', 'Heures sup']
},
{
  title: 'Répertoire Employés',
  icon: UsersIcon,
  color: 'text-accent-600',
  bg: 'bg-accent-50',
  desc: 'Fiches complètes, gestion des régimes de paie et moyens de paiement chiffrés avant stockage.',
  tags: ['Score d’évaluation', 'KPI mensuel', 'Export Excel']
},
{
  title: 'Documents & Formulaires',
  icon: FileTextIcon,
  color: 'text-amber-600',
  bg: 'bg-amber-50',
  desc: 'Coffre-fort chiffré et formulaires (NPS, humeur) avec rapports et graphiques générés automatiquement.',
  tags: ['Sondages anonymes', 'Upload sécurisé']
},
{
  title: 'Discipline RH',
  icon: ScaleIcon,
  color: 'text-rose-600',
  bg: 'bg-rose-50',
  desc: 'Demandes d’explication, sanctions avec effet sur la paie, jours de mise à pied et gestion des recours.',
  tags: ['Avertissements', 'Retenues', 'Tableau de bord']
},
{
  title: 'Communication',
  icon: MessageSquareIcon,
  color: 'text-cyan-600',
  bg: 'bg-cyan-50',
  desc: 'Messagerie interne chiffrée, visioconférence intégrée et assistant conversationnel pour les questions RH.',
  tags: ['Emails RH', 'Entretiens vidéo', 'Chat IA']
},
{
  title: 'Notifications',
  icon: BellIcon,
  color: 'text-orange-600',
  bg: 'bg-orange-50',
  desc: 'Règles automatiques : absences consécutives, anniversaires, retards répétés, fin de contrat imminente.',
  tags: ['Évaluation planifiée', 'Centre de notifs']
},
{
  title: 'Génération de Badges',
  icon: BadgeIcon,
  color: 'text-purple-600',
  bg: 'bg-purple-50',
  desc: 'Générez et exportez les badges employés (PDF/PNG) avec le logo et les couleurs de votre entreprise.',
  tags: ['Aperçu temps réel', 'Configuration']
},
{
  title: 'Import & Migration',
  icon: DatabaseIcon,
  color: 'text-slate-600',
  bg: 'bg-slate-100',
  desc: 'Connectez vos sources externes : SQL, MongoDB, SSH ou import de fichiers chiffrés, avec journal réversible.',
  tags: ['Migration fluide', 'Import chiffré']
}];