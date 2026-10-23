import React from 'react'
import {
  Settings,
  Building2,
  MapPin,
  Wifi,
  FileSpreadsheet,
  Search,
  Database,
  Server,
  Upload,
  KeyRound,
  Shield,
  Globe,
  FileUp,
  Plug,
  Eye,
  ArrowRight,
  Lock,
  Clock,
  Calendar,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  Pill,
  IconTile,
  KV,
  CodeBlock,
  LabelMicro,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 15 — PARAMÈTRES & IMPORT DE DONNÉES
   ════════════════════════════════════════════════════════════════ */
export function Chapter15Parametres() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-15">
        <SectionTitle
          step="15"
          eyebrow="Administration · Configuration"
          title="Paramètres de l'entreprise"
          description="Un seul écran centralise tout ce qui définit votre entreprise dans le système : identité, géolocalisation du siège, sécurité IP, planning hebdomadaire, recherche par matricule et import de vos employés depuis n'importe quelle source."
          Icon={Settings}
          gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
        />

        <div className="doc-prose">
          <p>
            La page <strong>Paramètres</strong> est le point d'entrée pour
            configurer l'environnement de votre entreprise. Toute action sensible
            (modification du profil, IP autorisée, géolocalisation) demande la{' '}
            <Pill tone="accent">phrase secrète</Pill> que vous avez définie à
            l'inscription — c'est votre sceau d'approbation personnel.
          </p>
        </div>

        {/* ═══ Sceau commun : phrase secrète ═══ */}
        <Callout
          variant="security"
          title="Phrase secrète — obligatoire pour toute modification"
          Icon={Shield}
        >
          <p>
            Chaque section de cette page partage un même garde-fou : la{' '}
            <strong>phrase secrète</strong>. Elle vous est demandée pour
            enregistrer le profil, ajouter ou retirer une IP autorisée,
            enregistrer la position du siège. Sans elle, aucune écriture n'est
            acceptée — même si vous êtes connecté.
          </p>
        </Callout>

        {/* ════════ SECTION 1 — PROFIL ENTREPRISE ════════ */}
        <ParametreSection
          num="1"
          Icon={Building2}
          eyebrow="Identité"
          title="Profil entreprise"
          gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
        >
          <p className="doc-prose">
            Décrivez votre entreprise : c'est ce nom et ces coordonnées qui
            apparaîtront sur vos bulletins de paie, vos rapports Excel et vos
            communications SecureSend.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FieldDoc
              label="Nom de l'entreprise"
              required
              hint="Ex. EmploiDakar SARL"
            />
            <FieldDoc label="Secteur d'activité" hint="Ex. Services, BTP, Tech" />
            <FieldDoc label="Téléphone" hint="Format international +221 ..." />
            <FieldDoc label="Site web" hint="URL complète https://..." />
            <FieldDoc
              label="Adresse"
              wide
              hint="Adresse postale complète du siège"
            />
            <FieldDoc
              label="Description"
              wide
              hint="Brève présentation — apparaît dans certains exports"
            />
          </div>
          <Callout
            variant="tip"
            title="Le bouton Enregistrer est verrouillé sans la phrase secrète"
            Icon={KeyRound}
          >
            <p>
              Saisissez d'abord votre phrase secrète en haut de section, puis
              modifiez ce que vous voulez. Une seule saisie suffit pour la session
              de modification en cours.
            </p>
          </Callout>
        </ParametreSection>

        {/* ════════ SECTION 2 — LOCALISATION ════════ */}
        <ParametreSection
          num="2"
          Icon={MapPin}
          eyebrow="Géographie"
          title="Localisation du siège"
          gradient="linear-gradient(135deg, #F87171 0%, #B91C1C 100%)"
        >
          <p className="doc-prose">
            Cliquez directement sur la carte pour positionner votre siège social.
            Les coordonnées <strong>latitude / longitude</strong> apparaissent en
            temps réel sous la carte.
          </p>

          <div
            className="panel p-5 relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 100%)',
            }}
          >
            <div className="flex items-start gap-3">
              <IconTile
                Icon={MapPin}
                gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
                size="md"
              />
              <div>
                <div className="font-display text-lg text-ink-900 leading-tight">
                  Zone de sécurité géographique
                </div>
                <p className="text-[13.5px] text-ink-600 leading-relaxed mt-1.5">
                  La position du siège définit un{' '}
                  <strong>périmètre de 40 km</strong> autour duquel les connexions
                  provenant d'IPs publiques sont considérées comme cohérentes. Une
                  connexion depuis un autre continent déclenchera une alerte de
                  sécurité, même avec les bons identifiants.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KvCard
              label="Champ stocké"
              value="siege_lat"
              sub="Latitude, 6 décimales"
            />
            <KvCard
              label="Champ stocké"
              value="siege_lon"
              sub="Longitude, 6 décimales"
            />
            <KvCard
              label="Rayon de tolérance"
              value="40 km"
              sub="Périmètre de cohérence IP"
            />
          </div>
        </ParametreSection>

        {/* ════════ SECTION 3 — IP ALLOWLIST ════════ */}
        <ParametreSection
          num="3"
          Icon={Wifi}
          eyebrow="Sécurité réseau"
          title="Adresses IP autorisées"
          gradient="linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)"
        >
          <p className="doc-prose">
            Restreignez l'accès à votre espace RH Manager à une liste de{' '}
            <strong>10 adresses IP maximum</strong>. Toute connexion depuis une IP
            non listée — même avec les bons identifiants — sera refusée à la
            racine.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KvCard label="Capacité" value="10 IPs" sub="Limite par entreprise" />
            <KvCard
              label="Formats acceptés"
              value="IPv4 / IPv6"
              sub="Validation côté serveur"
            />
            <KvCard
              label="Champs"
              value="ip_address · label"
              sub="L'étiquette est libre, optionnelle"
            />
          </div>

          <Callout
            variant="warning"
            title="Activez la whitelist uniquement après avoir testé"
            Icon={Globe}
          >
            <p>
              Si vous ajoutez une IP erronée et qu'aucune IP correcte ne couvre
              votre connexion actuelle, vous risquez de{' '}
              <strong>vous bloquer vous-même</strong>. Ajoutez d'abord l'IP de
              votre poste actuel, vérifiez l'accès, puis ajoutez les autres
              (bureaux distants, VPN d'entreprise).
            </p>
          </Callout>

          <CodeBlock
            title="Forme d'une IP autorisée enregistrée"
            language="json"
            code={`{
    "ip_address": "196.207.123.45",
    "label": "Bureau Dakar — fibre principale"
  }`}
          />
        </ParametreSection>

        {/* ════════ SECTION 4 — PLANNING ════════ */}
        <ParametreSection
          num="4"
          Icon={FileSpreadsheet}
          eyebrow="Données opérationnelles"
          title="Planning hebdomadaire"
          gradient="linear-gradient(135deg, #34D399 0%, #047857 100%)"
        >
          <p className="doc-prose">
            Téléversez un fichier Excel/CSV décrivant les horaires hebdomadaires
            de vos employés. Le système rapproche chaque ligne avec un{' '}
            <strong>matricule existant</strong>. Les matricules reconnus
            enrichissent leur fiche ; les inconnus sont signalés pour
            vérification.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KvCard
              label="Formats acceptés"
              value=".xlsx · .xls · .csv"
              sub="Détection automatique"
            />
            <KvCard
              label="Stat — reconnus"
              value="recognized"
              sub="Matricules trouvés"
            />
            <KvCard
              label="Stat — inconnus"
              value="unknown"
              sub="À vérifier manuellement"
            />
          </div>

          <Callout
            variant="info"
            title="Recherche par matricule — consultation rapide"
            Icon={Search}
          >
            <p>
              Une fois le planning chargé, saisissez un matricule dans le champ de
              recherche pour obtenir la semaine type d'un employé : début, fin,
              pause par jour, et une indication visuelle des jours de repos.
              Aucune modification ici — c'est une vue de consultation.
            </p>
          </Callout>
        </ParametreSection>

        {/* ════════ SECTION 5 — IMPORT DB (intégré) ════════ */}
        <div
          className="panel p-6 lg:p-8 space-y-6 relative overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 50%, #FFFDF2 100%)',
          }}
        >
          <div
            className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(245,197,24,0.28) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[3px]"
            style={{
              background:
                'linear-gradient(90deg, #F5C518 0%, #B88800 60%, transparent 100%)',
            }}
          />

          <div className="relative flex items-start gap-4">
            <IconTile
              Icon={Database}
              gradient="linear-gradient(135deg, #4169E1 0%, #1E3A8A 100%)"
              size="lg"
              badge="5"
            />
            <div className="flex-1 min-w-0">
              <LabelMicro className="mb-1.5">
                Sous-section · Migration depuis une base existante
              </LabelMicro>
              <h3 className="section-title text-2xl md:text-[28px]">
                Importer vos employés
              </h3>
              <p className="mt-2 text-sm text-ink-600 max-w-3xl leading-relaxed">
                L'import de données est désormais{' '}
                <strong>intégré aux Paramètres</strong>. Connectez-vous
                directement à votre base existante ou téléversez un fichier — la
                source est détectée et préservée tout au long du processus.
              </p>
            </div>
          </div>

          {/* Étape 1 — sources */}
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <span
                className="h-6 w-6 rounded-md flex items-center justify-center text-white font-mono text-[11px] font-bold"
                style={{
                  background: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)',
                }}
              >
                1
              </span>
              <span className="font-display text-base text-ink-900">
                Choisir la source
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
              <SourceTileDoc
                label="Fichier"
                sub="Excel · CSV · JSON"
                tone="ink"
              />
              <SourceTileDoc label="MySQL" sub="Relationnel" tone="blue" />
              <SourceTileDoc label="PostgreSQL" sub="Relationnel" tone="blue" />
              <SourceTileDoc label="MariaDB" sub="Relationnel" tone="blue" />
              <SourceTileDoc label="SQL Server" sub="Relationnel" tone="red" />
              <SourceTileDoc label="Oracle" sub="Relationnel" tone="red" />
              <SourceTileDoc label="MongoDB" sub="NoSQL" tone="green" />
              <SourceTileDoc label="SSH Tunnel" sub="Avancé" tone="ink" />
            </div>
          </div>

          {/* Étape 2 — modes détaillés */}
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <span
                className="h-6 w-6 rounded-md flex items-center justify-center text-white font-mono text-[11px] font-bold"
                style={{
                  background: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)',
                }}
              >
                2
              </span>
              <span className="font-display text-base text-ink-900">
                Configurer et importer
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <ImportModeCard
                Icon={FileUp}
                title="Mode Fichier"
                gradient="linear-gradient(135deg, #34D399 0%, #047857 100%)"
                endpoint="dbImportFile(file)"
                bullets={[
                  'Glisser-déposer ou parcourir',
                  'Excel (.xlsx, .xls) · CSV · JSON',
                  'Retour : nombre de lignes importées',
                ]}
              />
              <ImportModeCard
                Icon={Database}
                title="Mode SQL"
                gradient="linear-gradient(135deg, #4169E1 0%, #1E3A8A 100%)"
                endpoint="dbImportFromDb(payload)"
                bullets={[
                  'MySQL · PostgreSQL · MariaDB · SQL Server · Oracle',
                  'Test, aperçu (preview) puis import',
                  'Requête SQL personnalisée ou nom de table',
                ]}
              />
              <ImportModeCard
                Icon={Database}
                title="Mode MongoDB"
                gradient="linear-gradient(135deg, #34D399 0%, #047857 100%)"
                endpoint="dbImportFromDb({ db_type: 'mongodb', ... })"
                bullets={[
                  'URI mongodb:// ou mongodb+srv://',
                  'Base + collection à importer',
                  'Test de connexion isolé',
                ]}
              />
              <ImportModeCard
                Icon={Server}
                title="Mode SSH Tunnel"
                gradient="linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)"
                endpoint="dbImportFromSsh(payload)"
                bullets={[
                  'Serveur SSH (hôte, port, user)',
                  'Mot de passe SSH OU clé privée PEM',
                  'Base accessible depuis le serveur SSH uniquement',
                ]}
              />
            </div>
          </div>

          {/* Ports par défaut */}
          <div>
            <LabelMicro className="mb-2">Ports SQL par défaut</LabelMicro>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <PortChip label="MySQL" port="3306" />
              <PortChip label="MariaDB" port="3306" />
              <PortChip label="PostgreSQL" port="5432" />
              <PortChip label="SQL Server" port="1433" />
              <PortChip label="Oracle" port="1521" />
            </div>
          </div>

          {/* Payload exemples */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <CodeBlock
              title="Payload SQL — Test / Aperçu / Import"
              language="json"
              code={`{
    "driver": "mysql",
    "host": "db.exemple.com",
    "port": 3306,
    "user": "rh_user",
    "password": "...",
    "db_name": "rh_db",
    "query": "SELECT id, nom, prenom FROM employes WHERE actif = 1",
    "limit": 1000
  }`}
            />
            <CodeBlock
              title="Payload SSH — tunnel + base distante"
              language="json"
              code={`{
    "ssh_host": "ssh.exemple.com",
    "ssh_port": 22,
    "ssh_user": "deploy",
    "ssh_key": "-----BEGIN OPENSSH PRIVATE KEY-----...",
    "driver": "postgresql",
    "db_host": "127.0.0.1",
    "db_port": 5432,
    "db_user": "rh_user",
    "db_password": "...",
    "database": "rh_db",
    "table": "employes"
  }`}
            />
          </div>

          {/* Actions */}
          <div>
            <LabelMicro className="mb-2">Trois actions, un flux clair</LabelMicro>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <ActionCard
                Icon={Plug}
                title="Tester"
                desc="Valide les identifiants et la joignabilité. Aucun import."
                tone="ink"
              />
              <ActionCard
                Icon={Eye}
                title="Aperçu"
                desc="Exécute la requête sur un échantillon (50 lignes max) sans rien écrire."
                tone="outline"
              />
              <ActionCard
                Icon={ArrowRight}
                title="Importer"
                desc="Insère les lignes dans votre base RH Manager. Retourne le compteur final."
                tone="accent"
              />
            </div>
          </div>

          <Callout
            variant="warning"
            title="Les identifiants ne sont jamais persistés"
            Icon={Lock}
          >
            <p>
              Lorsque vous renseignez un mot de passe DB, un URI Mongo ou une clé
              SSH, ces secrets sont envoyés{' '}
              <strong>uniquement le temps de l'import</strong>. Aucune trace n'en
              est gardée côté serveur après l'opération. Pour réimporter,
              ressaisissez les identifiants.
            </p>
          </Callout>
        </div>

        {/* ════════ TIPS FINAUX ════════ */}
        <Callout
          variant="tip"
          title="Workflow recommandé pour une nouvelle entreprise"
          Icon={Settings}
        >
          <ul className="space-y-2 text-[14px]">
            <li>
              <strong>1.</strong> Renseignez d'abord le <em>Profil</em> — nom,
              secteur, adresse.
            </li>
            <li>
              <strong>2.</strong> Posez le pin de votre <em>siège</em> sur la
              carte pour activer la zone géographique de 40 km.
            </li>
            <li>
              <strong>3.</strong> Importez vos employés via la sous-section{' '}
              <em>Importer vos employés</em> (fichier, SQL ou tunnel SSH).
            </li>
            <li>
              <strong>4.</strong> Téléversez le <em>planning hebdomadaire</em>{' '}
              pour que les pointages se rapprochent automatiquement des
              matricules.
            </li>
            <li>
              <strong>5.</strong> Enfin, activez les <em>IPs autorisées</em> —
              cette étape se fait <strong>en dernier</strong> pour ne pas vous
              bloquer pendant la configuration.
            </li>
          </ul>
        </Callout>
      </ChapterShell>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ════════════════════════════════════════════════════════════════ */
function ParametreSection({
  num,
  Icon,
  eyebrow,
  title,
  gradient,
  children,
}: {
  num: string
  Icon: any
  eyebrow: string
  title: string
  gradient: string
  children: React.ReactNode
}) {
  return (
    <div className="panel p-6 lg:p-7 space-y-5">
      <div className="flex items-center gap-3">
        <IconTile Icon={Icon} gradient={gradient} size="md" badge={num} />
        <div className="flex-1 section-rule pb-3">
          <LabelMicro className="mb-1">{eyebrow}</LabelMicro>
          <h3 className="section-title text-xl md:text-2xl">{title}</h3>
        </div>
      </div>
      {children}
    </div>
  )
}
function FieldDoc({
  label,
  hint,
  required = false,
  wide = false,
}: {
  label: string
  hint: string
  required?: boolean
  wide?: boolean
}) {
  return (
    <div
      className={`panel p-3.5 ${wide ? 'md:col-span-2' : ''}`}
      style={{
        background: '#FBF9EF',
      }}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <span className="font-display text-[13.5px] font-bold text-ink-900">
          {label}
        </span>
        {required && (
          <span className="text-danger text-[11px] font-bold">*</span>
        )}
      </div>
      <p className="text-[11.5px] text-ink-500 font-mono leading-relaxed">
        {hint}
      </p>
    </div>
  )
}
function KvCard({
  label,
  value,
  sub,
}: {
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="panel p-4 panel-hover">
      <LabelMicro>{label}</LabelMicro>
      <div className="font-display text-lg text-ink-900 leading-tight mt-1 font-mono">
        {value}
      </div>
      <p className="text-[11.5px] text-ink-500 leading-relaxed mt-1">{sub}</p>
    </div>
  )
}
function SourceTileDoc({
  label,
  sub,
  tone,
}: {
  label: string
  sub: string
  tone: 'ink' | 'blue' | 'red' | 'green'
}) {
  const colors = {
    ink: {
      border: '#D9D6C6',
      text: '#494638',
      bg: '#FBF9EF',
    },
    blue: {
      border: '#BFDBFE',
      text: '#1E40AF',
      bg: '#EFF6FF',
    },
    red: {
      border: '#FECACA',
      text: '#991B1B',
      bg: '#FEF2F2',
    },
    green: {
      border: '#A7F3D0',
      text: '#065F46',
      bg: '#ECFDF5',
    },
  }[tone]
  return (
    <div
      className="panel p-3 text-center panel-hover"
      style={{
        background: colors.bg,
        borderColor: colors.border,
      }}
    >
      <div
        className="text-[12px] font-display font-bold leading-tight"
        style={{
          color: colors.text,
        }}
      >
        {label}
      </div>
      <div className="text-[9.5px] font-mono uppercase tracking-wider text-ink-500 mt-1">
        {sub}
      </div>
    </div>
  )
}
function ImportModeCard({
  Icon,
  title,
  gradient,
  endpoint,
  bullets,
}: {
  Icon: any
  title: string
  gradient: string
  endpoint: string
  bullets: string[]
}) {
  return (
    <div className="panel p-4 panel-hover bg-white">
      <div className="flex items-center gap-3 mb-3">
        <IconTile Icon={Icon} gradient={gradient} size="sm" />
        <div>
          <div className="font-display text-base font-bold text-ink-900 leading-tight">
            {title}
          </div>
          <code className="font-mono text-[10.5px] text-ink-500">
            {endpoint}
          </code>
        </div>
      </div>
      <ul className="space-y-1.5">
        {bullets.map((b, i) => (
          <li
            key={i}
            className="text-[12.5px] text-ink-700 flex items-start gap-1.5 leading-relaxed"
          >
            <span
              className="mt-1.5 h-1 w-1 rounded-full shrink-0"
              style={{
                background: '#F5C518',
              }}
            />
            {b}
          </li>
        ))}
      </ul>
    </div>
  )
}
function PortChip({ label, port }: { label: string; port: string }) {
  return (
    <div className="panel px-3 py-2.5 flex items-center justify-between">
      <span className="text-[12px] font-display font-bold text-ink-900">
        {label}
      </span>
      <span className="font-mono text-[11px] font-bold text-accent-700 tabular-nums px-1.5 py-0.5 rounded bg-accent-50 border border-accent-200">
        {port}
      </span>
    </div>
  )
}
function ActionCard({
  Icon,
  title,
  desc,
  tone,
}: {
  Icon: any
  title: string
  desc: string
  tone: 'ink' | 'outline' | 'accent'
}) {
  const styles = {
    ink: {
      bg: '#F7F5EC',
      border: '#D9D6C6',
      iconBg: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
    },
    outline: {
      bg: '#FFFFFF',
      border: '#D9D6C6',
      iconBg: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)',
    },
    accent: {
      bg: 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)',
      border: '#F5C518',
      iconBg: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
    },
  }[tone]
  return (
    <div
      className="panel p-4"
      style={{
        background: styles.bg,
        borderColor: styles.border,
      }}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-flat"
          style={{
            background: styles.iconBg,
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div className="font-display text-base font-bold text-ink-900 leading-tight">
          {title}
        </div>
      </div>
      <p className="text-[12.5px] text-ink-600 leading-relaxed">{desc}</p>
    </div>
  )
}
