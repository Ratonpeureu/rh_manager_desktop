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
  label: 'Direction produit & pilotage',
  short: 'Pilotage',
  color: '#F5C518',
  illustration: ILLUSTRATIONS.pilotage,
  icon: CompassIcon,
  roles: [
  {
    title: 'Product Owner / Product Manager',
    detail: 'Priorise la roadmap, arbitre entre modules (paie, recrutement, extensions...)',
    icon: TargetIcon
  },
  {
    title: 'Chef de projet technique (Tech Lead / CTO)',
    detail: 'Architecture globale, cohérence entre les services (FastAPI, Celery, extensions)',
    icon: NetworkIcon
  },
  {
    title: 'Scrum Master',
    detail: 'Si méthode agile en équipe — facultatif si équipe réduite',
    icon: RepeatIcon,
    optional: true
  }]

},
{
  id: 'backend',
  label: 'Ingénierie backend',
  short: 'Backend',
  color: '#2F7A4A',
  illustration: ILLUSTRATIONS.backend,
  icon: ServerIcon,
  roles: [
  {
    title: 'Développeur Backend Python/FastAPI (Senior)',
    detail: 'Cœur métier : services, modèles SQLModel, endpoints',
    icon: CodeIcon
  },
  {
    title: 'Développeur Backend Python (confirmé/junior)',
    detail: 'Modules secondaires, corrections, tâches Celery',
    icon: TerminalIcon
  },
  {
    title: 'Ingénieur base de données / DBA',
    detail: 'PostgreSQL, migrations Alembic, performance des requêtes multi-tenant',
    icon: DatabaseIcon
  },
  {
    title: 'Ingénieur spécialisé sécurité applicative (AppSec)',
    detail:
    'Chiffrement Fernet, JWT, isolation entreprise_id, audit des endpoints — des failles déjà corrigées manuellement, ce rôle les aurait anticipées',
    icon: ShieldIcon
  }]

},
{
  id: 'frontend',
  label: 'Ingénierie frontend',
  short: 'Frontend',
  color: '#2E7DA8',
  illustration: ILLUSTRATIONS.frontend,
  icon: LayoutDashboardIcon,
  roles: [
  {
    title: 'Développeur Frontend React/TypeScript (Senior)',
    detail: 'SPA principale, contexte auth, state management',
    icon: MonitorIcon
  },
  {
    title: 'Développeur Frontend (confirmé/junior)',
    detail: 'Composants, formulaires, intégration API',
    icon: LayersIcon
  },
  {
    title: 'Intégrateur UI / Frontend créatif',
    detail: 'Design system (branding.yml), animations, responsive',
    icon: SparklesIcon
  }]

},
{
  id: 'infra',
  label: 'Infrastructure & DevOps',
  short: 'Infra & DevOps',
  color: '#4C8C7A',
  illustration: ILLUSTRATIONS.infra,
  icon: CloudIcon,
  roles: [
  {
    title: 'Ingénieur DevOps / SRE',
    detail: 'Docker Compose, Nginx, déploiement, CI/CD, gestion VPS',
    icon: ContainerIcon
  },
  {
    title: 'Ingénieur Monitoring & Observabilité',
    detail: 'Prometheus, Grafana, alerting, logs',
    icon: ActivityIcon
  },
  {
    title: 'Administrateur systèmes / Mailcow & messagerie',
    detail: 'Gestion domaines mail, SMTP/IMAP, DNS/MX',
    icon: MailIcon
  },
  {
    title: 'Ingénieur sécurité infrastructure',
    detail: 'Pare-feu, secrets, rotation de clés, conformité serveur',
    icon: LockIcon
  }]

},
{
  id: 'data-ia',
  label: 'Data, IA & automatisation',
  short: 'Data & IA',
  color: '#7C4DBE',
  illustration: ILLUSTRATIONS.dataia,
  icon: BrainIcon,
  roles: [
  {
    title: 'Data Scientist / Ingénieur ML',
    detail: 'Scoring CV, moteur de matching candidats',
    icon: BrainIcon
  },
  {
    title: 'Ingénieur IA / LLM (Prompt & intégration)',
    detail:
    'Extraction de critères, OCR/Docling, édition de documents par IA, classification OHADA',
    icon: BotIcon
  },
  {
    title: 'Ingénieur Data / ETL',
    detail: 'Imports Excel/CSV/DB externes, connecteurs SSH/Mongo',
    icon: WorkflowIcon
  }]

},
{
  id: 'qa',
  label: 'Qualité & tests',
  short: 'Qualité',
  color: '#C2557A',
  illustration: ILLUSTRATIONS.qa,
  icon: FlaskConicalIcon,
  roles: [
  {
    title: 'Ingénieur QA / Test automation',
    detail:
    'Tests end-to-end, non-régression sur la paie et la facturation (zones à haut risque d’erreur financière)',
    icon: FlaskConicalIcon
  },
  {
    title: 'Testeur fonctionnel métier',
    detail: 'Validation des règles de paie sénégalaises, congés, sanctions',
    icon: ClipboardCheckIcon
  }]

},
{
  id: 'metier',
  label: 'Domaine métier',
  short: 'Métier',
  color: '#A8323F',
  illustration: ILLUSTRATIONS.metier,
  icon: ScaleIcon,
  roles: [
  {
    title: 'Expert paie / droit du travail sénégalais',
    detail: 'Valide les barèmes IPRES, CSS, TRIMF, IR, conventions collectives',
    icon: CalculatorIcon
  },
  {
    title: 'Expert comptable OHADA',
    detail: 'Valide la structuration des factures, plan comptable SYSOHADA',
    icon: BookOpenIcon
  },
  {
    title: 'Juriste spécialisé RGPD / droit des données (Sénégal + international)',
    detail: 'Chiffrement, conservation, droits d’accès/suppression',
    icon: GavelIcon
  },
  {
    title: 'Consultant RH fonctionnel',
    detail: 'Valide les workflows (sanctions, demandes, entretiens, organigramme PRODAC-like)',
    icon: UsersIcon
  }]

},
{
  id: 'design',
  label: 'Design',
  short: 'Design',
  color: '#E0603A',
  illustration: ILLUSTRATIONS.design,
  icon: PaletteIcon,
  roles: [
  {
    title: 'UI/UX Designer',
    detail:
    'Parcours utilisateur, wireframes, ergonomie des modules complexes (paie, organigramme)',
    icon: PenToolIcon
  },
  {
    title: 'Designer graphique / Brand designer',
    detail: 'Logos des extensions, charte RH Manager, illustrations Lottie',
    icon: ImageIcon
  }]

},
{
  id: 'marketing',
  label: 'Marketing',
  short: 'Marketing',
  color: '#E08A00',
  illustration: ILLUSTRATIONS.marketing,
  icon: MegaphoneIcon,
  roles: [
  {
    title: 'Responsable Marketing / CMO',
    detail: 'Stratégie globale d’acquisition',
    icon: MegaphoneIcon
  },
  {
    title: 'Content Manager / Rédacteur SEO',
    detail: 'Articles du blog /actualites, fiches produit, storytelling des extensions',
    icon: FileTextIcon
  },
  {
    title: 'Spécialiste SEO / SEO Technique',
    detail: 'Sitemap, prerendering, indexation, netlinking',
    icon: SearchIcon
  },
  {
    title: 'Growth Marketer',
    detail: 'Campagnes d’acquisition, funnel d’inscription/essai/conversion',
    icon: RocketIcon
  },
  {
    title: 'Community Manager',
    detail: 'Réseaux sociaux, présence en ligne',
    icon: Share2Icon
  },
  {
    title: 'Motion Designer / Vidéaste',
    detail: 'Vidéos de démonstration (comme celles servies par extension_media_service)',
    icon: VideoIcon
  },
  {
    title: 'Traducteur / Localisateur',
    detail: 'Si expansion hors zone francophone',
    icon: LanguagesIcon,
    optional: true
  }]

},
{
  id: 'vente',
  label: 'Vente & partenariats',
  short: 'Vente',
  color: '#57813A',
  illustration: ILLUSTRATIONS.vente,
  icon: HandshakeIcon,
  roles: [
  {
    title: 'Commercial B2B / Business Developer',
    detail: 'Démarchage entreprises, démonstrations',
    icon: BriefcaseIcon
  },
  {
    title: 'Responsable Partenariats',
    detail: 'Intégrations avec les extensions tierces (Collabo, Koodo, Fleet Car, Interfacio)',
    icon: LinkIcon
  },
  {
    title: 'Account Manager / Customer Success Manager',
    detail: 'Accompagnement post-vente, upsell abonnement',
    icon: HeartHandshakeIcon
  }]

},
{
  id: 'support',
  label: 'Support & assistance',
  short: 'Support',
  color: '#2A8F9E',
  illustration: ILLUSTRATIONS.support,
  icon: LifeBuoyIcon,
  roles: [
  {
    title: 'Agent Support Niveau 1',
    detail: 'Réponses via la boîte support@, tickets simples',
    icon: HeadphonesIcon
  },
  {
    title: 'Agent Support Niveau 2 / Technique',
    detail: 'Bugs, erreurs de sync extensions, incidents paie',
    icon: WrenchIcon
  },
  {
    title: 'Responsable Assistance / Onboarding',
    detail:
    'Accompagne les nouvelles entreprises dans la prise en main (guide utilisateur, guide.yaml)',
    icon: GraduationCapIcon
  },
  {
    title: 'Rédacteur documentation technique / Knowledge Base',
    detail: 'FAQ, guides d’utilisation, tutoriels',
    icon: BookOpenIcon
  }]

},
{
  id: 'operations',
  label: 'Opérations & administratif',
  short: 'Opérations',
  color: '#6A6657',
  illustration: ILLUSTRATIONS.operations,
  icon: BriefcaseIcon,
  roles: [
  {
    title: 'Responsable Facturation / Finance',
    detail: 'Suivi des paiements manuels, relances, conformité fiscale',
    icon: ReceiptIcon
  },
  {
    title: 'Office Manager / Administratif',
    detail: 'Gestion courante, contrats fournisseurs (Mailcow, hébergement)',
    icon: BriefcaseIcon
  },
  {
    title: 'Data Protection Officer (DPO)',
    detail: 'Point de contact RGPD obligatoire selon la taille et la juridiction',
    icon: ShieldCheckIcon
  }]

}];


export const totalRoles = roleCategories.reduce((sum, c) => sum + c.roles.length, 0);

export function findCategory(categoryId: string) {
  return roleCategories.find((c) => c.id === categoryId);
}