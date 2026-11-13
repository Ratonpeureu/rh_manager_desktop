import {
  BanknoteIcon,
  CalculatorIcon,
  ClockIcon,
  GitBranchIcon,
  LayersIcon,
  PercentIcon,
  ReceiptIcon,
  ScaleIcon } from
'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { tt } from '@/i18n/translate';

export interface PayrollStep {
  n: string;
  title: string;
  desc: string;
  icon: LucideIcon;
}

export const payrollSteps: PayrollStep[] = [
{
  n: '01',
  title: tt("Analyse du temps"),
  desc: tt("Lecture des pointages, jours travaillés, absences, congés et taux de présence du mois."),
  icon: ClockIcon
},
{
  n: '02',
  title: tt("Salaire de base"),
  desc: tt("Mode fixe (proratisé sur les jours travaillés) ou mode horaire (taux × heures réelles)."),
  icon: BanknoteIcon
},
{
  n: '03',
  title: tt("Heures supplémentaires"),
  desc: tt("Application des tranches HS et des plafonds définis dans la configuration dédiée."),
  icon: PercentIcon
},
{
  n: '04',
  title: tt("Évaluation des règles"),
  desc: tt("Chaque règle est testée séparément : conditions vérifiées, montants éligibles produits."),
  icon: LayersIcon
},
{
  n: '05',
  title: tt("Calcul du brut"),
  desc: tt("Salaire de base − retenues retards + primes HS + primes imposables − retenues règles."),
  icon: CalculatorIcon
},
{
  n: '06',
  title: tt("Cotisations"),
  desc: tt("IPRES (A & B), CSS (maladie + AT/PF), TRIMF et IR calculés selon les barèmes légaux."),
  icon: ScaleIcon
},
{
  n: '07',
  title: tt("Net à payer"),
  desc: tt("Brut − cotisations salariales + indemnités exonérées + rappels − avances − retenues."),
  icon: ReceiptIcon
},
{
  n: '↻',
  title: tt("Recalculable à volonté"),
  desc: tt("Tant que le bulletin est en brouillon, relancez le calcul autant de fois que nécessaire."),
  icon: GitBranchIcon
}];


export interface WorkflowStep {
  n: string;
  label: string;
  title: string;
  desc: string;
  color: string;
  locked: boolean;
}

export const payrollWorkflow: WorkflowStep[] = [
{
  n: '1',
  label: 'brouillon',
  title: tt("Brouillon"),
  desc: tt("Calculé, modifiable, recalculable, supprimable."),
  color: '#D97706',
  locked: false
},
{
  n: '2',
  label: 'valide_rh',
  title: tt("Validé RH"),
  desc: tt("Validé par le RH. Rejetable avec commentaire."),
  color: '#2563EB',
  locked: false
},
{
  n: '3',
  label: 'valide_compta',
  title: tt("Validé Compta"),
  desc: tt("Contrôlé par la comptabilité. Verrouillé."),
  color: '#059669',
  locked: true
},
{
  n: '4',
  label: 'paye',
  title: tt("Payé"),
  desc: tt("Date de paiement enregistrée. État final."),
  color: '#047857',
  locked: true
}];


export const ruleConditions: string[] = [
'Ancienneté min.',
'Type de contrat',
'Hors période d’essai',
'KPI atteint',
'Présence min. %',
'Invalide si sanction',
'Départements / postes',
'Prorata présence'];