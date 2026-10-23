import React from 'react'
import {
  ShieldCheck,
  Key,
  Lock,
  Database,
  Network,
  Fingerprint,
  KeyRound,
  AlertOctagon,
  FileLock,
  BoxIcon,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  Pill,
  IconTile,
  KV,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 13 — SÉCURITÉ & CHIFFREMENT
   ════════════════════════════════════════════════════════════════ */
export function Chapter13Securite() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-13">
        <SectionTitle
          step="13"
          eyebrow="Confidentialité absolue"
          title="La sécurité — pensée pour vous, expliquée simplement"
          description="Vos salaires, vos coordonnées bancaires, vos évaluations : ces données sont parmi les plus sensibles d'une entreprise. Voici comment elles sont protégées, à tous les niveaux, sans que vous ayez à y penser."
          Icon={ShieldCheck}
          gradient="linear-gradient(135deg, #34D399 0%, #047857 100%)"
        />

        <div className="doc-prose">
          <p>
            La sécurité de ce système ne repose pas sur des promesses : elle est{' '}
            <strong>intégrée au cœur du serveur</strong>. Chaque donnée sensible
            passe par plusieurs couches de protection avant d'être stockée, et un
            acteur malveillant — même avec une copie complète de la base — ne
            pourrait <strong>rien lire</strong> sans le secret du serveur. Voici
            comment.
          </p>
        </div>

        {/* Schéma à 3 couches */}
        <div
          className="panel p-6 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #ECFDF5 0%, #FFFFFF 60%)',
          }}
        >
          <div
            className="absolute -top-20 -right-20 h-60 w-60 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(16,185,129,0.25) 0%, transparent 70%)',
            }}
          />
          <div className="relative">
            <div className="label-micro mb-4 inline-flex items-center gap-2">
              <Lock className="h-3 w-3 text-success" />
              Les 3 couches de chiffrement
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SecurityLayer
                num="1"
                title="Le secret du serveur"
                subtitle="SECRET_KEY"
                desc="Une chaîne aléatoire connue uniquement de votre serveur. Jamais transmise, jamais affichée, jamais stockée en base."
                color="#047857"
              />
              <SecurityLayer
                num="2"
                title="La clé maître"
                subtitle="KEK (Key Encryption Key)"
                desc="Dérivée du secret du serveur par PBKDF2 (200 000 itérations). Elle ne sert qu'à protéger les clés des entreprises."
                color="#0891B2"
              />
              <SecurityLayer
                num="3"
                title="La clé de votre entreprise"
                subtitle="Clé Fernet"
                desc="Une clé propre à votre entreprise, chiffrée par la clé maître avant d'être écrite en base. C'est elle qui protège vos données."
                color="#2563EB"
              />
            </div>
          </div>
        </div>

        <Callout
          variant="security"
          title="Pourquoi trois couches ?"
          Icon={ShieldCheck}
        >
          <p>
            Imaginez trois coffres-forts imbriqués.{' '}
            <strong>Pour ouvrir le contenu</strong> (vos données), il faut la clé
            du <strong>troisième coffre</strong> (clé Fernet entreprise). Cette
            clé est <strong>elle-même rangée dans le deuxième coffre</strong>{' '}
            (KEK). La KEK n'existe nulle part en clair : elle est{' '}
            <strong>recalculée à la volée</strong> à partir du secret du serveur
            (premier coffre).
          </p>
          <p className="mt-2">
            Conséquence : si quelqu'un vole une{' '}
            <strong>copie de la base de données seule</strong>, il obtient
            uniquement la troisième couche — chiffrée.{' '}
            <strong>Sans le secret du serveur, c'est illisible.</strong>
          </p>
        </Callout>

        {/* Ce qui est chiffré */}
        <div>
          <div className="label-micro mb-3">Ce que le chiffrement protège</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <ProtectedItem
              Icon={Database}
              title="Numéros de compte bancaire"
              desc="IBAN, RIB, codes banque/agence : illisibles en base."
            />
            <ProtectedItem
              Icon={Database}
              title="Numéros Mobile Money"
              desc="Wave, Orange Money, Free Money, Expresso — tous chiffrés."
            />
            <ProtectedItem
              Icon={FileLock}
              title="Bulletins de paie (PDF)"
              desc="Les fichiers PDF générés sont stockés en binaire chiffré."
            />
            <ProtectedItem
              Icon={BoxIcon}
              title="Pièces jointes d'emails"
              desc="Le contenu et le nom du fichier sont chiffrés séparément du corps de l'email."
            />
            <ProtectedItem
              Icon={FileLock}
              title="Documents RH"
              desc="Contrats, fiches, justificatifs : binaires chiffrés via clé entreprise."
            />
            <ProtectedItem
              Icon={BoxIcon}
              title="Messages SecureSend"
              desc="Messagerie chiffrée bout-en-bout — voir bloc dédié ci-dessous."
            />
          </div>
        </div>

        {/* Rotation des clés */}
        <Callout
          variant="info"
          title="Rotation des clés — toutes les anciennes restent lisibles"
          Icon={KeyRound}
        >
          <p>
            Si une clé d'entreprise est compromise ou doit être renouvelée, le
            système peut générer une nouvelle clé active.{' '}
            <strong>Les anciennes clés ne disparaissent pas</strong> : elles
            restent en base, chiffrées par la KEK. Lors d'un déchiffrement, le
            système essaye successivement toutes les clés disponibles, de la plus
            récente à la plus ancienne. Cela garantit que vos vieilles données
            restent accessibles même après rotation.
          </p>
        </Callout>

        {/* Section dédiée SecureSend */}
        <div className="panel overflow-hidden">
          <div
            className="relative px-6 py-5 border-b border-ink-200"
            style={{
              background: 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)',
            }}
          >
            <div className="flex items-center gap-3">
              <IconTile
                Icon={BoxIcon}
                gradient="linear-gradient(135deg, #34D399 0%, #047857 100%)"
                size="md"
              />
              <div>
                <div className="label-micro">Messagerie ultra-confidentielle</div>
                <div className="font-display text-xl text-ink-900 leading-tight">
                  SecureSend — modèle bout-en-bout
                </div>
              </div>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <p className="doc-prose">
              Pour envoyer un bulletin individuel ou un document confidentiel à un
              employé, vous utilisez la fonction{' '}
              <Pill tone="accent">SecureSend</Pill>. Le système chiffre l'envoi
              avec un algorithme militaire (<strong>AES-256-GCM</strong>) et
              génère un <strong>code de déchiffrement</strong> au format{' '}
              <code>XXXX-XXXX-XXXX-XXXX</code> à transmettre au destinataire par
              un canal séparé (téléphone, SMS, en main propre).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <KV label="Algorithme" value="AES-256-GCM" bold />
              <KV label="Vérification du code" value="PBKDF2-SHA256" />
              <KV label="Tentatives max" value="5 avant verrouillage" />
              <KV label="Téléchargements max" value="3 par défaut" />
              <KV label="Expiration" value="Configurable" />
              <KV label="Révocation" value="À tout moment" />
            </div>
            <p className="doc-prose text-[13.5px]">
              Point essentiel :{' '}
              <strong>
                le serveur ne connaît jamais la clé de chiffrement réelle
              </strong>
              . Il ne stocke qu'une empreinte (PBKDF2) du code, utilisée
              uniquement pour limiter les tentatives. Si vous perdez le code, le
              contenu est <em>définitivement</em> illisible — même par nous.
            </p>
          </div>
        </div>

        {/* Sécurité backend */}
        <div>
          <div className="label-micro mb-3">
            Sécurité côté serveur — au-delà du chiffrement
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <BackendSec
              Icon={Network}
              title="Whitelist d'IP autorisées"
              desc="Vous pouvez restreindre l'accès au système à une liste d'adresses IP de confiance. Toute connexion depuis une IP non autorisée est bloquée immédiatement."
            />
            <BackendSec
              Icon={Fingerprint}
              title="Phrase secrète"
              desc="Une phrase de votre choix, hachée par bcrypt, requise pour les actions sensibles (modification de profil, IPs autorisées, SecureSend). Ne peut pas être devinée."
            />
            <BackendSec
              Icon={KeyRound}
              title="Clés de récupération"
              desc="Lors de votre inscription, vous recevez un jeu de clés de secours hachées (bcrypt). Si vous oubliez votre mot de passe, ces clés permettent de récupérer l'accès, à usage unique."
            />
            <BackendSec
              Icon={AlertOctagon}
              title="Sessions révocables"
              desc="Chaque session JWT possède un identifiant unique. Une session compromise peut être révoquée immédiatement — toutes les autres restent valides."
            />
            <BackendSec
              Icon={Lock}
              title="Verrouillage des bulletins validés"
              desc="Un bulletin validé Compta ou marqué payé devient immuable. Aucune modification, ajout d'élément manuel ou recalcul n'est possible sur la période."
            />
            <BackendSec
              Icon={Database}
              title="Cloisonnement par entreprise"
              desc="Chaque requête vérifie systématiquement que la donnée appartient à votre entreprise. Aucune fuite latérale possible entre entreprises hébergées sur la même infrastructure."
            />
          </div>
        </div>

        {/* Verrouillage par tentatives */}
        <Callout
          variant="security"
          title="Limitation des tentatives — anti-force-brute"
          Icon={AlertOctagon}
        >
          <p>
            Le code SecureSend autorise <strong>5 tentatives</strong> de saisie
            avant de verrouiller définitivement le paquet. Le mot de passe
            principal est protégé de la même façon. Pour la phrase secrète, l'IP
            qui tenterait des saisies répétées est automatiquement déconnectée et
            redirigée vers la page de connexion.
          </p>
        </Callout>

        <Callout
          variant="tip"
          title="Ce que vous, RH, devez retenir"
          Icon={ShieldCheck}
        >
          <ul className="space-y-2 text-[14px]">
            <li>
              <strong>1.</strong> Votre <em>phrase secrète</em> ne quitte jamais
              votre tête : elle débloque les actions sensibles.
            </li>
            <li>
              <strong>2.</strong> Conservez vos <em>clés de récupération</em> en
              lieu sûr (papier, coffre, gestionnaire de mots de passe). Sans elles
              ni la phrase secrète, l'accès au compte ne peut être restauré.
            </li>
            <li>
              <strong>3.</strong> Ajoutez les <em>IP de vos locaux</em> à la
              whitelist pour empêcher tout accès depuis l'extérieur.
            </li>
            <li>
              <strong>4.</strong> Quand vous envoyez un bulletin sensible,
              utilisez toujours <em>SecureSend</em>
              plutôt que la pièce jointe d'un email classique.
            </li>
            <li>
              <strong>5.</strong> Validez les bulletins en deux étapes (RH puis
              Compta) — le verrouillage automatique après Compta est votre
              meilleure garantie d'intégrité.
            </li>
          </ul>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function SecurityLayer({
  num,
  title,
  subtitle,
  desc,
  color,
}: {
  num: string
  title: string
  subtitle: string
  desc: string
  color: string
}) {
  return (
    <div className="relative panel p-4 bg-white">
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{
          background: color,
        }}
      />
      <div className="flex items-center gap-2 mb-2">
        <span
          className="h-8 w-8 rounded-md flex items-center justify-center font-display text-base font-bold text-white shadow-flat"
          style={{
            background: color,
          }}
        >
          {num}
        </span>
        <Key
          className="h-4 w-4"
          style={{
            color,
          }}
          strokeWidth={2.4}
        />
      </div>
      <div className="font-display text-base font-bold text-ink-900 leading-tight">
        {title}
      </div>
      <code
        className="font-mono text-[10px] font-bold uppercase tracking-wider"
        style={{
          color,
        }}
      >
        {subtitle}
      </code>
      <p className="text-[12.5px] text-ink-600 leading-relaxed mt-2">{desc}</p>
    </div>
  )
}
function ProtectedItem({
  Icon,
  title,
  desc,
}: {
  Icon: any
  title: string
  desc: string
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 mb-2">
        <div
          className="h-8 w-8 rounded-md flex items-center justify-center text-white shadow-flat"
          style={{
            background: 'linear-gradient(135deg, #34D399 0%, #047857 100%)',
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div className="font-display text-sm font-bold text-ink-900 leading-tight">
          {title}
        </div>
      </div>
      <p className="text-[12px] text-ink-600 leading-relaxed">{desc}</p>
    </div>
  )
}
function BackendSec({
  Icon,
  title,
  desc,
}: {
  Icon: any
  title: string
  desc: string
}) {
  return (
    <div className="panel p-4 flex items-start gap-3">
      <div
        className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise shrink-0"
        style={{
          background: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)',
        }}
      >
        <Icon className="h-4.5 w-4.5" strokeWidth={2.4} />
      </div>
      <div>
        <div className="font-display text-base font-bold text-ink-900 leading-tight">
          {title}
        </div>
        <p className="text-[12.5px] text-ink-600 leading-relaxed mt-1">
          {desc}
        </p>
      </div>
    </div>
  )
}
