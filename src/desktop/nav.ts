import {
  LayoutDashboard, Clock, Users, CalendarCheck, Wallet, Calendar, Mail, Bell, Video, BookUser,
  ShieldCheck, IdCard, Upload, BriefcaseBusiness, Building2, FileStack, Inbox, Gavel, Receipt, Zap,
  Puzzle, BookOpen, Wrench, User, Settings, CreditCard, GraduationCap, Percent, Layers,BarChart3,
  SlidersHorizontal, FileText, PiggyBank, Plus, Pencil, type LucideIcon,
} from 'lucide-react'
import { tt } from '@/i18n/translate';
//import { getExtension } from '../front_extension_last_v/src/data/extensions'
export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  group: string
  keywords?: string
  shortcut?: string
  hidden?: boolean
  badge?: 'notifs' | 'mails'
}

export const NAV_GROUPS = [
  'Principal', 'Personnel & Temps', 'Paie & Finance', 'Organisation',
  'Communication', 'Outils & Données', 'Administration',
]

export const basePath = (p: string) => p.split('?')[0].split('#')[0]

export const NAV: NavItem[] = [
  { id: 'dashboard', label: tt("Tableau de bord"), path: '/app', icon: LayoutDashboard, group: 'Principal', shortcut: 'Alt+1', keywords: 'accueil home présence' },
  { id: 'pointage', label: tt("Pointage"), path: '/app/pointage', icon: Clock, group: 'Principal', shortcut: 'Alt+2', keywords: 'badge arrivée départ pause' },
  { id: 'calendrier', label: tt("Calendrier & agenda"), path: '/app/calendrier', icon: Calendar, group: 'Principal', shortcut: 'Alt+6', keywords: 'événements rendez-vous' },
  { id: 'notifications', label: tt("Notifications"), path: '/app/notifications', icon: Bell, group: 'Principal', shortcut: 'Alt+8', badge: 'notifs', keywords: 'alertes règles' },

  { id: 'employes', label: tt("Employés"), path: '/app/employes', icon: Users, group: 'Personnel & Temps', shortcut: 'Alt+3', keywords: 'planning sanctions suivi notes de service' },
  { id: 'conges', label: tt("Congés & absences"), path: '/app/conges', icon: CalendarCheck, group: 'Personnel & Temps', shortcut: 'Alt+4', keywords: 'soldes vacances' },
  { id: 'repertoire', label: tt("Répertoire"), path: '/app/repertoire', icon: BookUser, group: 'Personnel & Temps', keywords: 'annuaire contacts' },
  { id: 'badge', label: tt("Designer de badges"), path: '/app/badge', icon: IdCard, group: 'Personnel & Temps', keywords: 'carte impression' },
  { id: 'demandes', label: tt("Demandes RH"), path: '/app/manage_demande', icon: Inbox, group: 'Personnel & Temps', keywords: 'attestation justificatif' },
  { id: 'disciplinaire', label: tt("Disciplinaire"), path: '/app/displinaire', icon: Gavel, group: 'Personnel & Temps', keywords: 'sanctions mise à pied' },
  { id: 'recrutement', label: tt("Recrutement"), path: '/app/recrutement', icon: BriefcaseBusiness, group: 'Personnel & Temps', keywords: 'candidats campagnes cv' },

  { id: 'paie', label: tt("Paie"), path: '/app/paie', icon: Wallet, group: 'Paie & Finance', shortcut: 'Alt+5', keywords: 'salaire bulletin' },
  { id: 'bulletins', label: tt("Bulletins de paie"), path: '/app/paie/bulletins', icon: FileText, group: 'Paie & Finance' },
  { id: 'regles', label: tt("Règles de paie"), path: '/app/paie/regles', icon: Percent, group: 'Paie & Finance' },
  { id: 'regimes', label: tt("Régimes de paiement"), path: '/app/paie/regimes', icon: Layers, group: 'Paie & Finance' },
  { id: 'elements', label: tt("Éléments manuels"), path: '/app/paie/elements', icon: Receipt, group: 'Paie & Finance', keywords: 'avances rappels' },
  { id: 'masse', label: tt("Masse salariale"), path: '/app/paie/masse', icon: PiggyBank, group: 'Paie & Finance' },
  { id: 'paieconfig', label: tt("Configuration paie"), path: '/app/paie/config', icon: SlidersHorizontal, group: 'Paie & Finance', keywords: 'ipres css trimf ir' },
  { id: 'facturation', label: tt("Facturation"), path: '/app/facturation', icon: Receipt, group: 'Paie & Finance', keywords: 'factures tiers' },
  { id: 'automation', label: tt("Automatisation paie"), path: '/app/automation', icon: Zap, group: 'Paie & Finance' },

  { id: 'dac', label: tt("Directions & Services"), path: '/app/dac', icon: Building2, group: 'Organisation', keywords: 'dac carte structures' },
  { id: 'gouvernance', label: tt("Gouvernance IT"), path: '/app/gouvernance', icon: ShieldCheck, group: 'Organisation', keywords: 'licences accès coffre-fort' },
  //{ id: 'ecole', label: 'Module École', path: '/app/ecole', icon: GraduationCap, group: 'Organisation', keywords: 'élèves classes' },

  { id: 'emails', label: tt("Messagerie"), path: '/app/emails', icon: Mail, group: 'Communication', shortcut: 'Alt+7', badge: 'mails', keywords: 'emails sécurisé' },
  { id: 'visio', label: tt("Visioconférence"), path: '/app/visio', icon: Video, group: 'Communication', shortcut: 'Alt+9', keywords: 'réunion meet appel' },

  { id: 'digitalisation', label: tt("Digitalisation documents"), path: '/app/digitalisation', icon: FileStack, group: 'Outils & Données', keywords: 'templates modèles' },
  { id: 'import', label: tt("Import de données"), path: '/app/import', icon: Upload, group: 'Outils & Données', keywords: 'mysql postgres mongodb excel' },
  { id: 'outils', label: tt("Outils RH"), path: '/app/outils', icon: Wrench, group: 'Outils & Données', keywords: 'formulaires rapports tableaux' },
  { id: 'usage', label: tt("Rapport d'utilisation"), path: '/app/usage', icon: BarChart3, group: 'Outils & Données', keywords: 'reporting usage temps gagné activité rapport ia' },
  //{ id: 'extensions', label: 'Extensions', path: '/app/extensions', icon: Puzzle, group: 'Outils & Données', keywords: 'marketplace' },
  { id: 'docs', label: tt("Documentation"), path: '/app/docs', icon: BookOpen, group: 'Outils & Données', keywords: 'aide' },

  { id: 'profil', label: tt("Profil entreprise"), path: '/app/profil', icon: User, group: 'Administration' },
  { id: 'parametres', label: tt("Paramètres entreprise"), path: '/app/parametres', icon: Settings, group: 'Administration', keywords: 'localisation planning' },
  { id: 'abonnement', label: tt("Abonnement"), path: '/app/abonnement', icon: CreditCard, group: 'Administration', keywords: 'paiement facture' },

  // Pages « internes » (non listées dans la barre latérale)
  { id: 'newtab', label: tt("Nouvel onglet"), path: '/app/__nouvel-onglet', icon: Plus, group: 'Principal', hidden: true },
  { id: 'newemp', label: tt("Nouvel employé"), path: '/app/employes/nouveau', icon: Plus, group: 'Personnel & Temps', hidden: true },
]

const FALLBACK: NavItem = { id: 'page', label: tt("Page"), path: '/app', icon: FileText, group: 'Principal', hidden: true }

export function resolveNav(path: string): NavItem {
  const p = basePath(path)
  const exact = NAV.find((n) => n.path === p)
  if (exact) return exact
  if (/^\/app\/employes\/[^/]+\/modifier$/.test(p)) return { ...FALLBACK, id: 'editemp', label: tt("Modifier l'employé"), icon: Pencil }
  if (/^\/app\/employes\/[^/]+$/.test(p)) return { ...FALLBACK, id: 'fiche', label: tt("Fiche employé"), icon: User }
  if (/^\/app\/paie\/bulletins\/[^/]+$/.test(p)) return { ...FALLBACK, id: 'bulletin', label: tt("Bulletin de paie"), icon: FileText }
  //const extFrame = /^\/app\/extensions\/([^/]+)\/ouvrir$/.exec(p)
  //if (extFrame) return { ...FALLBACK, id: 'extframe', label: getExtension(extFrame[1])?.name ?? extFrame[1], icon: Puzzle }
  let best: NavItem | null = null
  for (const n of NAV) {
    if (n.path === '/app' || n.hidden) continue
    if (p.startsWith(n.path + '/') && (!best || n.path.length > best.path.length)) best = n
  }
  return best ?? FALLBACK
}