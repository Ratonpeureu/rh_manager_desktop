import {
  ActivityIcon,
  BookOpenIcon,
  BotIcon,
  BrainIcon,
  BriefcaseIcon,
  CalculatorIcon,
  ClipboardCheckIcon,
  CloudIcon,
  CodeIcon,
  CompassIcon,
  ContainerIcon,
  DatabaseIcon,
  FileTextIcon,
  FlaskConicalIcon,
  GavelIcon,
  GraduationCapIcon,
  HandshakeIcon,
  HeadphonesIcon,
  HeartHandshakeIcon,
  ImageIcon,
  LanguagesIcon,
  LayersIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  LinkIcon,
  LockIcon,
  MailIcon,
  MegaphoneIcon,
  MonitorIcon,
  NetworkIcon,
  PaletteIcon,
  PenToolIcon,
  ReceiptIcon,
  RepeatIcon,
  RocketIcon,
  ScaleIcon,
  SearchIcon,
  ServerIcon,
  Share2Icon,
  ShieldCheckIcon,
  ShieldIcon,
  SparklesIcon,
  TargetIcon,
  TerminalIcon,
  UsersIcon,
  VideoIcon,
  WorkflowIcon,
  WrenchIcon } from
'lucide-react';
import type { RoleCategory } from '../types/portfolio';
import { tt } from '@/i18n/translate';

// portofolio/src/data/roles.ts
const ILLUSTRATIONS = {
  pilotage: "/illustrations/e7829490-ab29-460e-8133-196e57d23dad.webp",
  backend: "/illustrations/c0d5bc0a-5c01-49ed-ace8-a73943da5d98.webp",
  frontend: "/illustrations/87bb195d-1eb8-4386-9ed9-f14b9db28cfb.webp",
  infra: "/illustrations/e97ff923-42db-4c5f-a70a-a9d76df35838.webp",
  dataia: "/illustrations/41495a8f-3671-4d16-9d9c-fc8f379b63f1.webp",
  qa: "/illustrations/e5d0b6c3-414e-4ebe-a110-282c20c99a37.webp",
  metier: "/illustrations/b79971cf-2b38-455d-be85-67cf6dddc35e.webp",
  design: "/illustrations/d9f69e75-ac69-4957-a321-735113c5deb1.webp",
  marketing: "/illustrations/bd492b8d-7cee-45d6-898e-1f096a14ecd5.webp",
  vente: "/illustrations/6fcae58f-f693-4ea2-a7f7-8eecbc77900c.webp",
  support: "/illustrations/b4074140-4e11-4125-8840-08601bc14075.webp",
  operations: "/illustrations/2331d3ad-b472-4085-990d-a74319dab9a4.webp"
};

export const roleCategories: RoleCategory[] = [
{
  id: 'pilotage',
  label: tt("Direction produit & pilotage"),
  short: tt("Pilotage"),
  color: '#F5C518',
  illustration: ILLUSTRATIONS.pilotage,
  icon: CompassIcon,
  roles: [
  {
    title: tt("Product Owner / Product Manager"),
    detail: 'Priorise la roadmap, arbitre entre modules (paie, recrutement, extensions...)',
    icon: TargetIcon
  },
  {
    title: tt("Chef de projet technique (Tech Lead / CTO)"),
    detail: 'Architecture globale, cohérence entre les services (FastAPI, Celery, extensions)',
    icon: NetworkIcon
  },
  {
    title: tt("Scrum Master"),
    detail: 'Si méthode agile en équipe — facultatif si équipe réduite',
    icon: RepeatIcon,
    optional: true
  }]

},
{
  id: 'backend',
  label: tt("Ingénierie backend"),
  short: tt("Backend"),
  color: '#2F7A4A',
  illustration: ILLUSTRATIONS.backend,
  icon: ServerIcon,
  roles: [
  {
    title: tt("Développeur Backend Python/FastAPI (Senior)"),
    detail: 'Cœur métier : services, modèles SQLModel, endpoints',
    icon: CodeIcon
  },
  {
    title: tt("Développeur Backend Python (confirmé/junior)"),
    detail: 'Modules secondaires, corrections, tâches Celery',
    icon: TerminalIcon
  },
  {
    title: tt("Ingénieur base de données / DBA"),
    detail: 'PostgreSQL, migrations Alembic, performance des requêtes multi-tenant',
    icon: DatabaseIcon
  },
  {
    title: tt("Ingénieur spécialisé sécurité applicative (AppSec)"),
    detail:
    'Chiffrement Fernet, JWT, isolation entreprise_id, audit des endpoints — des failles déjà corrigées manuellement, ce rôle les aurait anticipées',
    icon: ShieldIcon
  }]

},
{
  id: 'frontend',
  label: tt("Ingénierie frontend"),
  short: tt("Frontend"),
  color: '#2E7DA8',
  illustration: ILLUSTRATIONS.frontend,
  icon: LayoutDashboardIcon,
  roles: [
  {
    title: tt("Développeur Frontend React/TypeScript (Senior)"),
    detail: 'SPA principale, contexte auth, state management',
    icon: MonitorIcon
  },
  {
    title: tt("Développeur Frontend (confirmé/junior)"),
    detail: 'Composants, formulaires, intégration API',
    icon: LayersIcon
  },
  {
    title: tt("Intégrateur UI / Frontend créatif"),
    detail: 'Design system (branding.yml), animations, responsive',
    icon: SparklesIcon
  }]

},
{
  id: 'infra',
  label: tt("Infrastructure & DevOps"),
  short: tt("Infra & DevOps"),
  color: '#4C8C7A',
  illustration: ILLUSTRATIONS.infra,
  icon: CloudIcon,
  roles: [
  {
    title: tt("Ingénieur DevOps / SRE"),
    detail: 'Docker Compose, Nginx, déploiement, CI/CD, gestion VPS',
    icon: ContainerIcon
  },
  {
    title: tt("Ingénieur Monitoring & Observabilité"),
    detail: 'Prometheus, Grafana, alerting, logs',
    icon: ActivityIcon
  },
  {
    title: tt("Administrateur systèmes / Mailcow & messagerie"),
    detail: 'Gestion domaines mail, SMTP/IMAP, DNS/MX',
    icon: MailIcon
  },
  {
    title: tt("Ingénieur sécurité infrastructure"),
    detail: 'Pare-feu, secrets, rotation de clés, conformité serveur',
    icon: LockIcon
  }]

},
{
  id: 'data-ia',
  label: tt("Data, IA & automatisation"),
  short: tt("Data & IA"),
  color: '#7C4DBE',
  illustration: ILLUSTRATIONS.dataia,
  icon: BrainIcon,
  roles: [
  {
    title: tt("Data Scientist / Ingénieur ML"),
    detail: 'Scoring CV, moteur de matching candidats',
    icon: BrainIcon
  },
  {
    title: tt("Ingénieur IA / LLM (Prompt & intégration)"),
    detail:
    'Extraction de critères, OCR/Docling, édition de documents par IA, classification OHADA',
    icon: BotIcon
  },
  {
    title: tt("Ingénieur Data / ETL"),
    detail: 'Imports Excel/CSV/DB externes, connecteurs SSH/Mongo',
    icon: WorkflowIcon
  }]

},
{
  id: 'qa',
  label: tt("Qualité & tests"),
  short: tt("Qualité"),
  color: '#C2557A',
  illustration: ILLUSTRATIONS.qa,
  icon: FlaskConicalIcon,
  roles: [
  {
    title: tt("Ingénieur QA / Test automation"),
    detail:
    'Tests end-to-end, non-régression sur la paie et la facturation (zones à haut risque d’erreur financière)',
    icon: FlaskConicalIcon
  },
  {
    title: tt("Testeur fonctionnel métier"),
    detail: 'Validation des règles de paie sénégalaises, congés, sanctions',
    icon: ClipboardCheckIcon
  }]

},
{
  id: 'metier',
  label: tt("Domaine métier"),
  short: tt("Métier"),
  color: '#A8323F',
  illustration: ILLUSTRATIONS.metier,
  icon: ScaleIcon,
  roles: [
  {
    title: tt("Expert paie / droit du travail sénégalais"),
    detail: 'Valide les barèmes IPRES, CSS, TRIMF, IR, conventions collectives',
    icon: CalculatorIcon
  },
  {
    title: tt("Expert comptable OHADA"),
    detail: 'Valide la structuration des factures, plan comptable SYSOHADA',
    icon: BookOpenIcon
  },
  {
    title: tt("Juriste spécialisé RGPD / droit des données (Sénégal + international)"),
    detail: 'Chiffrement, conservation, droits d’accès/suppression',
    icon: GavelIcon
  },
  {
    title: tt("Consultant RH fonctionnel"),
    detail: 'Valide les workflows (sanctions, demandes, entretiens, organigramme PRODAC-like)',
    icon: UsersIcon
  }]

},
{
  id: 'design',
  label: tt("Design"),
  short: tt("Design"),
  color: '#E0603A',
  illustration: ILLUSTRATIONS.design,
  icon: PaletteIcon,
  roles: [
  {
    title: tt("UI/UX Designer"),
    detail:
    'Parcours utilisateur, wireframes, ergonomie des modules complexes (paie, organigramme)',
    icon: PenToolIcon
  },
  {
    title: tt("Designer graphique / Brand designer"),
    detail: 'Logos des extensions, charte RH Manager, illustrations Lottie',
    icon: ImageIcon
  }]

},
{
  id: 'marketing',
  label: tt("Marketing"),
  short: tt("Marketing"),
  color: '#E08A00',
  illustration: ILLUSTRATIONS.marketing,
  icon: MegaphoneIcon,
  roles: [
  {
    title: tt("Responsable Marketing / CMO"),
    detail: 'Stratégie globale d’acquisition',
    icon: MegaphoneIcon
  },
  {
    title: tt("Content Manager / Rédacteur SEO"),
    detail: 'Articles du blog /actualites, fiches produit, storytelling des extensions',
    icon: FileTextIcon
  },
  {
    title: tt("Spécialiste SEO / SEO Technique"),
    detail: 'Sitemap, prerendering, indexation, netlinking',
    icon: SearchIcon
  },
  {
    title: tt("Growth Marketer"),
    detail: 'Campagnes d’acquisition, funnel d’inscription/essai/conversion',
    icon: RocketIcon
  },
  {
    title: tt("Community Manager"),
    detail: 'Réseaux sociaux, présence en ligne',
    icon: Share2Icon
  },
  {
    title: tt("Motion Designer / Vidéaste"),
    detail: 'Vidéos de démonstration (comme celles servies par extension_media_service)',
    icon: VideoIcon
  },
  {
    title: tt("Traducteur / Localisateur"),
    detail: 'Si expansion hors zone francophone',
    icon: LanguagesIcon,
    optional: true
  }]

},
{
  id: 'vente',
  label: tt("Vente & partenariats"),
  short: tt("Vente"),
  color: '#57813A',
  illustration: ILLUSTRATIONS.vente,
  icon: HandshakeIcon,
  roles: [
  {
    title: tt("Commercial B2B / Business Developer"),
    detail: 'Démarchage entreprises, démonstrations',
    icon: BriefcaseIcon
  },
  {
    title: tt("Responsable Partenariats"),
    detail: 'Intégrations avec les extensions tierces (Collabo, Koodo, Fleet Car, Interfacio)',
    icon: LinkIcon
  },
  {
    title: tt("Account Manager / Customer Success Manager"),
    detail: 'Accompagnement post-vente, upsell abonnement',
    icon: HeartHandshakeIcon
  }]

},
{
  id: 'support',
  label: tt("Support & assistance"),
  short: tt("Support"),
  color: '#2A8F9E',
  illustration: ILLUSTRATIONS.support,
  icon: LifeBuoyIcon,
  roles: [
  {
    title: tt("Agent Support Niveau 1"),
    detail: 'Réponses via la boîte support@, tickets simples',
    icon: HeadphonesIcon
  },
  {
    title: tt("Agent Support Niveau 2 / Technique"),
    detail: 'Bugs, erreurs de sync extensions, incidents paie',
    icon: WrenchIcon
  },
  {
    title: tt("Responsable Assistance / Onboarding"),
    detail:
    'Accompagne les nouvelles entreprises dans la prise en main (guide utilisateur, guide.yaml)',
    icon: GraduationCapIcon
  },
  {
    title: tt("Rédacteur documentation technique / Knowledge Base"),
    detail: 'FAQ, guides d’utilisation, tutoriels',
    icon: BookOpenIcon
  }]

},
{
  id: 'operations',
  label: tt("Opérations & administratif"),
  short: tt("Opérations"),
  color: '#6A6657',
  illustration: ILLUSTRATIONS.operations,
  icon: BriefcaseIcon,
  roles: [
  {
    title: tt("Responsable Facturation / Finance"),
    detail: 'Suivi des paiements manuels, relances, conformité fiscale',
    icon: ReceiptIcon
  },
  {
    title: tt("Office Manager / Administratif"),
    detail: 'Gestion courante, contrats fournisseurs (Mailcow, hébergement)',
    icon: BriefcaseIcon
  },
  {
    title: tt("Data Protection Officer (DPO)"),
    detail: 'Point de contact RGPD obligatoire selon la taille et la juridiction',
    icon: ShieldCheckIcon
  }]

}];


export const totalRoles = roleCategories.reduce((sum, c) => sum + c.roles.length, 0);

export function findCategory(categoryId: string) {
  return roleCategories.find((c) => c.id === categoryId);
}