import {
  KeyRound, LayoutDashboard, Fingerprint, CalendarDays, Users, BookUser, IdCard, DatabaseZap,
  Plane, FileQuestion, Gavel, Mail, Bell, Video, Building, FileScan, Wallet, Building2,
  Smartphone, Gauge, Boxes } from
'lucide-react';
import { Chapter16Acces } from './ChapterAcces';
import { Chapter17Dashboard } from './ChapterDashboard';
import { Chapter18Pointage, Chapter19Calendrier } from './ChapterPresence';
import { Chapter20Employes, Chapter21FicheRepertoire } from './ChapterEmployes';
import { Chapter22Badges } from './ChapterBadges';
import { Chapter23Import } from './ChapterImport';
import { Chapter24Conges } from './ChapterConges';
import { Chapter25Demandes } from './ChapterDemandes';
import { Chapter26Disciplinaire } from './ChapterDisciplinaire';
import { Chapter27Messagerie } from './ChapterMessagerie';
import { Chapter28Notifications } from './ChapterNotifications';
import { Chapter29Visio } from './ChapterVisio';
import { Chapter30Structures, Chapter31Digitalisation } from './ChapterStructures';
import { Chapter32ConsolePaie } from './ChapterConsolePaie';
import { Chapter33Compte, Chapter34Applications } from './ChapterCompte';
import { Chapter35Gouvernance, Chapter36OutilsTemplates } from './ChapterGouvernance';

/* Entrées à AJOUTER à la fin du tableau ENTRIES de TableOfContents.tsx */
export const NEW_TOC_ENTRIES = [
{ id: 'ch-16', n: '16', title: 'Accès au logiciel', Icon: KeyRound },
{ id: 'ch-17', n: '17', title: 'Tableau de bord', Icon: LayoutDashboard },
{ id: 'ch-18', n: '18', title: 'Pointage', Icon: Fingerprint },
{ id: 'ch-19', n: '19', title: 'Calendrier & agenda', Icon: CalendarDays },
{ id: 'ch-20', n: '20', title: 'Employés', Icon: Users },
{ id: 'ch-21', n: '21', title: 'Fiche & répertoire', Icon: BookUser },
{ id: 'ch-22', n: '22', title: 'Badges', Icon: IdCard },
{ id: 'ch-23', n: '23', title: 'Import de données', Icon: DatabaseZap },
{ id: 'ch-24', n: '24', title: 'Congés', Icon: Plane },
{ id: 'ch-25', n: '25', title: 'Demandes RH', Icon: FileQuestion },
{ id: 'ch-26', n: '26', title: 'Disciplinaire', Icon: Gavel },
{ id: 'ch-27', n: '27', title: 'Messagerie', Icon: Mail },
{ id: 'ch-28', n: '28', title: 'Notifications', Icon: Bell },
{ id: 'ch-29', n: '29', title: 'Visio', Icon: Video },
{ id: 'ch-30', n: '30', title: 'Directions & Services', Icon: Building },
{ id: 'ch-31', n: '31', title: 'Digitalisation documents', Icon: FileScan },
{ id: 'ch-32', n: '32', title: 'Console paie', Icon: Wallet },
{ id: 'ch-33', n: '33', title: 'Profil & abonnement', Icon: Building2 },
{ id: 'ch-34', n: '34', title: 'Applications', Icon: Smartphone },
{ id: 'ch-35', n: '35', title: 'Gouvernance IT', Icon: Gauge },
{ id: 'ch-36', n: '36', title: 'Outils & kits de rôle', Icon: Boxes }];


/* Chapitres à monter, dans l'ordre, après Chapter15Parametres */
export const NEW_CHAPTERS = [
Chapter16Acces, Chapter17Dashboard, Chapter18Pointage, Chapter19Calendrier,
Chapter20Employes, Chapter21FicheRepertoire, Chapter22Badges, Chapter23Import,
Chapter24Conges, Chapter25Demandes, Chapter26Disciplinaire, Chapter27Messagerie,
Chapter28Notifications, Chapter29Visio, Chapter30Structures, Chapter31Digitalisation,
Chapter32ConsolePaie, Chapter33Compte, Chapter34Applications, Chapter35Gouvernance,
Chapter36OutilsTemplates];