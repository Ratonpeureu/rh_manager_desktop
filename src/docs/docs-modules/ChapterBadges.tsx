import React from 'react';
import { IdCard, Palette, LayoutTemplate, Eye, Save } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  FieldTable,
  ActionTable,
  EnumList,
  StatusFlow,
  Procedure,
  Messages,
  Shortcuts } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 22 — DESIGNER DE BADGES
   ════════════════════════════════════════════════════════════════ */
export function Chapter22Badges() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-22">
        <SectionTitle
          step="22"
          eyebrow="Outils · Générateur"
          title="Concevoir et imprimer les badges employés"
          description="Un éditeur visuel en trois colonnes : choisissez l'employé, ajustez le design, téléchargez un PNG haute définition. L'aperçu est exactement ce qui sera imprimé."
          Icon={IdCard}
          gradient={GRAD.gold} />
        

        <WhereToFind path={['Menu', 'Badges']} route="/app/badge" />

        <div className="doc-prose">
          <p>
            La configuration (template, couleurs, police, contenu, logo) est <strong>commune à toute
            l'entreprise</strong> : vous la réglez une fois, puis vous téléchargez le badge de chaque
            employé. Depuis une fiche employé, le bouton <Ui>Badge</Ui> ouvre directement l'éditeur sur
            la bonne personne.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="panel p-4">
            <div className="label-micro mb-1">Colonne 1</div>
            <div className="font-display text-[15px] text-ink-900">Employés</div>
            <p className="text-[13px] text-ink-600 mt-1">Recherche par prénom, nom, identifiant ou poste. Cliquez pour sélectionner (barre jaune + coche).</p>
          </div>
          <div className="panel p-4">
            <div className="label-micro mb-1">Colonne 2</div>
            <div className="font-display text-[15px] text-ink-900">Aperçu</div>
            <p className="text-[13px] text-ink-600 mt-1">Rendu en direct, zoom de 50 % à 200 % (pas de 25 %), bouton <Ui>Re-rendre</Ui>. Pied : template · format · police et « PNG · HD ×2 ».</p>
          </div>
          <div className="panel p-4">
            <div className="label-micro mb-1">Colonne 3</div>
            <div className="font-display text-[15px] text-ink-900">Personnalisation</div>
            <p className="text-[13px] text-ink-600 mt-1">Tous les réglages, détaillés ci-dessous.</p>
          </div>
        </div>

        <DocSection letter="A" Icon={LayoutTemplate} eyebrow="Structure" title="Template & format" gradient={GRAD.blue}>
          <EnumList
            title="Templates"
            columns={3}
            items={[
            { label: 'Corporate', desc: 'Bandeau d’en-tête, style professionnel (par défaut).' },
            { label: 'Modern', desc: 'Barre latérale et diagonale.' },
            { label: 'Minimal', desc: 'Ligne fine, épuré.' }]
            } />
          
          <FieldTable
            rows={[
            { field: 'Format', type: 'Liste', detail: 'Standard 85x54 mm (défaut, format carte bancaire), Grand 105x74 mm, Carre 80x80 mm, Portrait 54x85 mm.' },
            { field: 'Coins arrondis', type: 'Curseur 0–32 px', detail: '0 par défaut.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Palette} eyebrow="Apparence" title="Palettes, couleurs, typographie" gradient={GRAD.violet}>
          <EnumList title="6 palettes prêtes" columns={3} items={[{ label: 'Bleu nuit' }, { label: 'Émeraude' }, { label: 'Graphite' }, { label: 'Bordeaux' }, { label: 'Or pâle' }, { label: 'Olive' }]} />
          <FieldTable
            rows={[
            { field: 'Accent / Fond / Texte / Secondaire', type: 'Couleur (hex)', detail: 'Pastille cliquable ou saisie du code. Défaut : accent #1B3A6B, fond #FFFFFF.' },
            { field: 'Police', type: 'Liste', detail: 'Arial (défaut), Helvetica, Georgia, Times New Roman, Trebuchet MS, Verdana, Courier New, Calibri.' },
            { field: 'Taille', type: 'Curseur 9–24 px', detail: '13 px par défaut.' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Eye} eyebrow="Contenu" title="Informations affichées & médias" gradient={GRAD.green}>
          <EnumList
            title="8 interrupteurs « Contenu affiché »"
            columns={4}
            items={[
            { label: 'Nom', tone: 'success' },
            { label: 'Poste', tone: 'success' },
            { label: 'Entreprise', tone: 'success' },
            { label: 'Département', tone: 'success' },
            { label: 'Email', tone: 'success' },
            { label: 'Téléphone', tone: 'success' },
            { label: 'Matricule', tone: 'success' },
            { label: 'QR Code', tone: 'neutral', desc: 'Désactivé par défaut.' }]
            } />
          
          <ActionTable
            title="Médias"
            rows={[
            { action: 'Logo entreprise · Téléverser', effect: 'Image (tout format image). Devient « Remplacer » une fois chargé, « Retirer » pour l’enlever.' },
            { action: 'Image de fond · Téléverser', effect: 'Image de fond. Fait apparaître le curseur « Opacité fond » (0–100 %, 25 % par défaut).' }]
            } />
          
        </DocSection>

        <StatusFlow
          title="Indicateur de synchronisation (en-tête)"
          linear
          states={[
          { label: 'Modifié', tone: 'danger', desc: 'Des réglages ne sont pas encore sauvegardés.' },
          { label: 'Sauvegarde…', tone: 'accent', desc: 'Enregistrement en cours.' },
          { label: 'Synchro', tone: 'success', desc: 'La configuration est à jour sur le serveur.' }]
          } />
        

        <ActionTable
          rows={[
          { action: 'Sauvegarder', effect: <>Enregistre la configuration. Grisé (« Sauvegardé » / « À jour ») s'il n'y a rien à enregistrer.</> },
          { action: 'Télécharger HD / Exporter le PNG HD', effect: <>Télécharge <code className="inline">badge_prenom_nom.png</code> en haute définition (×2), prêt pour l'impression.</> },
          { action: 'Réinitialiser', effect: 'Revient à la configuration d’usine (Corporate, Standard, Arial 13…).', danger: true }]
          } />
        

        <Shortcuts items={[{ keys: ['Ctrl', 'S'], action: 'Sauvegarder la configuration' }]} />

        <Procedure
          title="Exemple : produire les badges d'une nouvelle promotion"
          steps={[
          <>Choisissez le template <strong>Corporate</strong>, format <strong>Standard 85x54 mm</strong>.</>,
          <>Cliquez la palette <strong>Bleu nuit</strong>, puis téléversez le logo de l'entreprise.</>,
          <>Activez <strong>QR Code</strong> et <strong>Matricule</strong>, désactivez <strong>Téléphone</strong>.</>,
          <>Appuyez sur <Pill tone="accent">Ctrl + S</Pill> : l'indicateur passe à « Synchro ».</>,
          <>Pour chaque nouvel employé : sélectionnez-le à gauche, vérifiez l'aperçu, cliquez <Ui>Télécharger HD</Ui>.</>]
          }
          result="un PNG par employé, homogène, à envoyer à l'imprimeur de cartes." />
        

        <Messages
          items={[
          { tone: 'success', text: 'Config sauvegardée', when: 'Configuration enregistrée.' },
          { tone: 'success', text: 'Badge HD téléchargé', when: 'Le fichier PNG est dans vos téléchargements.' },
          { tone: 'success', text: 'Logo intégré', when: 'Logo chargé.' },
          { tone: 'success', text: 'Config réinitialisée', when: 'Retour aux valeurs par défaut.' },
          { tone: 'error', text: 'Erreur preview', when: 'Aperçu non généré : cliquez « Re-rendre ».' },
          { tone: 'error', text: 'Erreur téléchargement HD', when: 'Réessayez ; vérifiez qu’un employé est sélectionné.' }]
          } />
        

        <Callout variant="tip" title="Vous quittez la page avec des réglages non sauvegardés ?" Icon={Save}>
          <p>Le navigateur vous demande confirmation avant de partir. Sauvegardez d'abord pour ne rien perdre.</p>
        </Callout>
      </ChapterShell>
    </div>);

}