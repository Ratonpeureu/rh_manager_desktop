import {
  BusIcon,
  CalendarCheckIcon,
  CalendarClockIcon,
  GraduationCapIcon,
  HeartPulseIcon,
  HomeIcon,
  IdCardIcon,
  LandmarkIcon,
  LibraryIcon,
  MegaphoneIcon,
  NotebookPenIcon,
  PenLineIcon,
  PresentationIcon,
  SchoolIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldAlertIcon,
  TrendingUpIcon,
  UserPlusIcon,
  FileSpreadsheetIcon,
  UsersIcon,
  WalletIcon } from
"lucide-react";
import type { LucideIcon } from "lucide-react";
import { tt } from '@/i18n/translate';

export interface ModuleDef {
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
  pinned: boolean;
}

export const modules: ModuleDef[] = [
  { path: "/app/ecole",                    label: tt("Accueil"),           description: tt("Vue d'ensemble de l'établissement"), icon: HomeIcon,           color: "#0067C0", pinned: true  },
  { path: "/app/ecole/eleves",             label: tt("Élèves"),            description: tt("Dossiers, inscriptions et suivi"),   icon: GraduationCapIcon,  color: "#0F7B6C", pinned: true  },
  { path: "/app/ecole/classes",            label: tt("Classes"),           description: tt("Classes, matières et matériel"),     icon: SchoolIcon,         color: "#4F6BED", pinned: true  },
  { path: "/app/ecole/enseignants",        label: tt("Enseignants"),       description: tt("Équipe pédagogique et affectations"),icon: PresentationIcon,   color: "#8764B8", pinned: true  },
  { path: "/app/ecole/parents",            label: tt("Parents"),           description: tt("Comptes et liens familiaux"),        icon: UsersIcon,          color: "#C239B3", pinned: true  },
  { path: "/app/ecole/emploi-du-temps",    label: tt("Emploi du temps"),   description: tt("Créneaux et plannings"),             icon: CalendarClockIcon,  color: "#0099BC", pinned: true  },
  { path: "/app/ecole/notes",              label: tt("Notes"),             description: tt("Évaluations et appréciations"),      icon: PenLineIcon,        color: "#CA5010", pinned: true  },
  { path: "/app/ecole/bulletins",          label: tt("Bulletins"),         description: tt("Publication et classements"),        icon: ScrollTextIcon,     color: "#E3008C", pinned: false },
  { path: "/app/ecole/presences",          label: tt("Présences"),         description: tt("Appels et absences"),                icon: CalendarCheckIcon,  color: "#107C10", pinned: true  },
  { path: "/app/ecole/devoirs",            label: tt("Devoirs"),           description: tt("Travail à la maison"),               icon: NotebookPenIcon,    color: "#B146C2", pinned: false },
  { path: "/app/ecole/finance",            label: tt("Finance"),           description: tt("Paiements, frais et dépenses"),      icon: WalletIcon,         color: "#1B7F3B", pinned: true  },
  { path: "/app/ecole/admissions",         label: tt("Admissions"),        description: tt("Candidatures et places"),            icon: UserPlusIcon,       color: "#DA3B01", pinned: false },
  { path: "/app/ecole/vie-scolaire",       label: tt("Vie scolaire"),      description: tt("Événements, réunions, convocations"),icon: MegaphoneIcon,      color: "#E74856", pinned: true  },
  { path: "/app/ecole/infirmerie",         label: tt("Infirmerie"),        description: tt("Visites, protocoles, vaccins"),      icon: HeartPulseIcon,     color: "#D13438", pinned: false },
  { path: "/app/ecole/discipline",         label: tt("Discipline"),        description: tt("Sanctions disciplinaires"),          icon: ShieldAlertIcon,    color: "#9A0089", pinned: false },
  { path: "/app/ecole/bibliotheque",       label: tt("Bibliothèque"),      description: tt("Ouvrages et emprunts"),              icon: LibraryIcon,        color: "#8E562E", pinned: false },
  { path: "/app/ecole/transport",          label: tt("Transport"),         description: tt("Véhicules, circuits, pointage"),     icon: BusIcon,            color: "#C19C00", pinned: false },
  { path: "/app/ecole/patrimoine",         label: tt("Patrimoine"),        description: tt("Salles et matériel"),                icon: LandmarkIcon,       color: "#486860", pinned: false },
  { path: "/app/ecole/cartes",             label: tt("Cartes scolaires"),  description: tt("Modèles et impression"),             icon: IdCardIcon,         color: "#005B70", pinned: false },
  { path: "/app/ecole/analyses",           label: tt("Analyses"),          description: tt("Classements et statistiques"),       icon: TrendingUpIcon,     color: "#3A5BD9", pinned: false },
  { path: "/app/ecole/parametres",         label: tt("Paramètres"),        description: tt("Années, matières, barèmes"),         icon: SettingsIcon,       color: "#5A6472", pinned: true  },
  { path: "/app/ecole/registres",          label: tt("Registres"),         description: tt("Classeurs Excel des classes"),       icon: FileSpreadsheetIcon, color: "#217346", pinned: false },
];