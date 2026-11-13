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
import { tt } from '@/i18n/translate';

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
  title: tt("Configuration de Paie"),
  icon: CalculatorIcon,
  color: 'text-violet-600',
  bg: 'bg-violet-50',
  desc: tt("Paramétrez les taux légaux sénégalais : IPRES (tranches A & B), CSS maladie + AT/PF, barèmes TRIMF & IR, heures normales et majorations HS — modifiable à tout moment."),
  tags: [tt("IPRES & CSS"), tt("Barèmes TRIMF/IR"), tt("Régime par défaut")]
},
{
  title: tt("Masse Salariale"),
  icon: ReceiptIcon,
  color: 'text-rose-600',
  bg: 'bg-rose-50',
  desc: tt("Vue comptable agrégée par période (brut, net versé, cotisations, coût total entreprise) et saisie d’avances, acomptes, rappels ou retenues exceptionnelles par employé."),
  tags: [tt("Coût employeur"), tt("Avances & rappels"), tt("Workflow par statut")]
},
{
  title: tt("Pointage & Présence"),
  icon: ClockIcon,
  color: 'text-emerald-600',
  bg: 'bg-emerald-50',
  desc: tt("Station de badgeage temps réel, pointage rapide ou manuel, statistiques et calendrier de présence consolidé."),
  tags: [tt("Arrivée/Départ"), tt("Pauses"), tt("Vue journalière")]
},
{
  title: tt("Gestion des Congés"),
  icon: CalendarCheckIcon,
  color: 'text-teal-600',
  bg: 'bg-teal-50',
  desc: tt("Demandes de congés, RTT et absences avec workflow d’approbation. Les soldes alimentent automatiquement le moteur de paie."),
  tags: [tt("Soldes & compteurs"), tt("Validation RH"), tt("Impact paie auto")]
},
{
  title: tt("Contrats de Travail"),
  icon: FileSignatureIcon,
  color: 'text-sky-600',
  bg: 'bg-sky-50',
  desc: tt("Cycle de vie complet : CDI, CDD, période d’essai, avenants et fin de contrat, avec conditionnement des règles de paie."),
  tags: [tt("CDI / CDD"), tt("Période d’essai"), tt("Alertes d’échéance")]
},
{
  title: tt("Suivi & Planning"),
  icon: CalendarDaysIcon,
  color: 'text-blue-600',
  bg: 'bg-blue-50',
  desc: tt("Plannings mensuels et hebdomadaires, avec comparaison automatique présence réelle contre planning prévu."),
  tags: [tt("Taux de présence"), tt("Retards cumulés"), tt("Heures sup")]
},
{
  title: tt("Répertoire Employés"),
  icon: UsersIcon,
  color: 'text-accent-600',
  bg: 'bg-accent-50',
  desc: tt("Fiches complètes, gestion des régimes de paie et moyens de paiement chiffrés avant stockage."),
  tags: [tt("Score d’évaluation"), tt("KPI mensuel"), tt("Export Excel")]
},
{
  title: tt("Documents & Formulaires"),
  icon: FileTextIcon,
  color: 'text-amber-600',
  bg: 'bg-amber-50',
  desc: tt("Coffre-fort chiffré et formulaires (NPS, humeur) avec rapports et graphiques générés automatiquement."),
  tags: [tt("Sondages anonymes"), tt("Upload sécurisé")]
},
{
  title: tt("Discipline RH"),
  icon: ScaleIcon,
  color: 'text-rose-600',
  bg: 'bg-rose-50',
  desc: tt("Demandes d’explication, sanctions avec effet sur la paie, jours de mise à pied et gestion des recours."),
  tags: [tt("Avertissements"), tt("Retenues"), tt("Tableau de bord")]
},
{
  title: tt("Communication"),
  icon: MessageSquareIcon,
  color: 'text-cyan-600',
  bg: 'bg-cyan-50',
  desc: tt("Messagerie interne chiffrée, visioconférence intégrée et assistant conversationnel pour les questions RH."),
  tags: [tt("Emails RH"), tt("Entretiens vidéo"), tt("Chat IA")]
},
{
  title: tt("Notifications"),
  icon: BellIcon,
  color: 'text-orange-600',
  bg: 'bg-orange-50',
  desc: tt("Règles automatiques : absences consécutives, anniversaires, retards répétés, fin de contrat imminente."),
  tags: [tt("Évaluation planifiée"), tt("Centre de notifs")]
},
{
  title: tt("Génération de Badges"),
  icon: BadgeIcon,
  color: 'text-purple-600',
  bg: 'bg-purple-50',
  desc: tt("Générez et exportez les badges employés (PDF/PNG) avec le logo et les couleurs de votre entreprise."),
  tags: [tt("Aperçu temps réel"), tt("Configuration")]
},
{
  title: tt("Import & Migration"),
  icon: DatabaseIcon,
  color: 'text-slate-600',
  bg: 'bg-slate-100',
  desc: tt("Connectez vos sources externes : SQL, MongoDB, SSH ou import de fichiers chiffrés, avec journal réversible."),
  tags: [tt("Migration fluide"), tt("Import chiffré")]
}];