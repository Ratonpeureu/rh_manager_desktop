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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 22 — DESIGNER DE BADGES
   ════════════════════════════════════════════════════════════════ */
export function Chapter22Badges() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-22">
        <SectionTitle
          step="22"
          eyebrow={tt("Outils · Générateur")}
          title={tt("Concevoir et imprimer les badges employés")}
          description={tt("Un éditeur visuel en trois colonnes : choisissez l'employé, ajustez le design, téléchargez un PNG haute définition. L'aperçu est exactement ce qui sera imprimé.")}
          Icon={IdCard}
          gradient={GRAD.gold} />
        

        <WhereToFind path={['Menu', 'Badges']} route="/app/badge" />

        <div className="doc-prose">
          <p>{tt("La configuration (template, couleurs, police, contenu, logo) est")}{" "}<strong>{tt("commune à toute l'entreprise")}</strong>{" "}{tt(": vous la réglez une fois, puis vous téléchargez le badge de chaque employé. Depuis une fiche employé, le bouton")}{" "}<Ui>{tt("Badge")}</Ui>{" "}{tt("ouvre directement l'éditeur sur la bonne personne.")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="panel p-4">
            <div className="label-micro mb-1">{tt("Colonne 1")}</div>
            <div className="font-display text-[15px] text-ink-900">{tt("Employés")}</div>
            <p className="text-[13px] text-ink-600 mt-1">{tt("Recherche par prénom, nom, identifiant ou poste. Cliquez pour sélectionner (barre jaune + coche).")}</p>
          </div>
          <div className="panel p-4">
            <div className="label-micro mb-1">{tt("Colonne 2")}</div>
            <div className="font-display text-[15px] text-ink-900">{tt("Aperçu")}</div>
            <p className="text-[13px] text-ink-600 mt-1">{tt("Rendu en direct, zoom de 50 % à 200 % (pas de 25 %), bouton")}{" "}<Ui>{tt("Re-rendre")}</Ui>{tt(". Pied : template · format · police et « PNG · HD ×2 ».")}</p>
          </div>
          <div className="panel p-4">
            <div className="label-micro mb-1">{tt("Colonne 3")}</div>
            <div className="font-display text-[15px] text-ink-900">{tt("Personnalisation")}</div>
            <p className="text-[13px] text-ink-600 mt-1">{tt("Tous les réglages, détaillés ci-dessous.")}</p>
          </div>
        </div>

        <DocSection letter="A" Icon={LayoutTemplate} eyebrow={tt("Structure")} title={tt("Template & format")} gradient={GRAD.blue}>
          <EnumList
            title={tt("Templates")}
            columns={3}
            items={[
            { label: tt("Corporate"), desc: tt("Bandeau d’en-tête, style professionnel (par défaut).") },
            { label: tt("Modern"), desc: tt("Barre latérale et diagonale.") },
            { label: tt("Minimal"), desc: tt("Ligne fine, épuré.") }]
            } />
          
          <FieldTable
            rows={[
            { field: 'Format', type: 'Liste', detail: 'Standard 85x54 mm (défaut, format carte bancaire), Grand 105x74 mm, Carre 80x80 mm, Portrait 54x85 mm.' },
            { field: 'Coins arrondis', type: 'Curseur 0–32 px', detail: '0 par défaut.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Palette} eyebrow={tt("Apparence")} title={tt("Palettes, couleurs, typographie")} gradient={GRAD.violet}>
          <EnumList title={tt("6 palettes prêtes")} columns={3} items={[{ label: tt("Bleu nuit") }, { label: tt("Émeraude") }, { label: tt("Graphite") }, { label: tt("Bordeaux") }, { label: tt("Or pâle") }, { label: tt("Olive") }]} />
          <FieldTable
            rows={[
            { field: 'Accent / Fond / Texte / Secondaire', type: 'Couleur (hex)', detail: 'Pastille cliquable ou saisie du code. Défaut : accent #1B3A6B, fond #FFFFFF.' },
            { field: 'Police', type: 'Liste', detail: 'Arial (défaut), Helvetica, Georgia, Times New Roman, Trebuchet MS, Verdana, Courier New, Calibri.' },
            { field: 'Taille', type: 'Curseur 9–24 px', detail: '13 px par défaut.' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Eye} eyebrow={tt("Contenu")} title={tt("Informations affichées & médias")} gradient={GRAD.green}>
          <EnumList
            title={tt("8 interrupteurs « Contenu affiché »")}
            columns={4}
            items={[
            { label: tt("Nom"), tone: 'success' },
            { label: tt("Poste"), tone: 'success' },
            { label: tt("Entreprise"), tone: 'success' },
            { label: tt("Département"), tone: 'success' },
            { label: tt("Email"), tone: 'success' },
            { label: tt("Téléphone"), tone: 'success' },
            { label: tt("Matricule"), tone: 'success' },
            { label: tt("QR Code"), tone: 'neutral', desc: tt("Désactivé par défaut.") }]
            } />
          
          <ActionTable
            title={tt("Médias")}
            rows={[
            { action: 'Logo entreprise · Téléverser', effect: 'Image (tout format image). Devient « Remplacer » une fois chargé, « Retirer » pour l’enlever.' },
            { action: 'Image de fond · Téléverser', effect: 'Image de fond. Fait apparaître le curseur « Opacité fond » (0–100 %, 25 % par défaut).' }]
            } />
          
        </DocSection>

        <StatusFlow
          title={tt("Indicateur de synchronisation (en-tête)")}
          linear
          states={[
          { label: tt("Modifié"), tone: 'danger', desc: tt("Des réglages ne sont pas encore sauvegardés.") },
          { label: tt("Sauvegarde…"), tone: 'accent', desc: tt("Enregistrement en cours.") },
          { label: tt("Synchro"), tone: 'success', desc: tt("La configuration est à jour sur le serveur.") }]
          } />
        

        <ActionTable
          rows={[
          { action: 'Sauvegarder', effect: <>{tt("Enregistre la configuration. Grisé (« Sauvegardé » / « À jour ») s'il n'y a rien à enregistrer.")}</> },
          { action: 'Télécharger HD / Exporter le PNG HD', effect: <>{tt("Télécharge")}{" "}<code className="inline">badge_prenom_nom.png</code>{" "}{tt("en haute définition (×2), prêt pour l'impression.")}</> },
          { action: 'Réinitialiser', effect: 'Revient à la configuration d’usine (Corporate, Standard, Arial 13…).', danger: true }]
          } />
        

        <Shortcuts items={[{ keys: ['Ctrl', 'S'], action: 'Sauvegarder la configuration' }]} />

        <Procedure
          title={tt("Exemple : produire les badges d'une nouvelle promotion")}
          steps={[
          <>{tt("Choisissez le template")}{" "}<strong>{tt("Corporate")}</strong>{tt(", format")}{" "}<strong>{tt("Standard 85x54 mm")}</strong>.</>,
          <>{tt("Cliquez la palette")}{" "}<strong>{tt("Bleu nuit")}</strong>{tt(", puis téléversez le logo de l'entreprise.")}</>,
          <>{tt("Activez")}{" "}<strong>{tt("QR Code")}</strong> et <strong>{tt("Matricule")}</strong>{tt(", désactivez")}{" "}<strong>{tt("Téléphone")}</strong>.</>,
          <>{tt("Appuyez sur")}{" "}<Pill tone="accent">{tt("Ctrl + S")}</Pill>{" "}{tt(": l'indicateur passe à « Synchro ».")}</>,
          <>{tt("Pour chaque nouvel employé : sélectionnez-le à gauche, vérifiez l'aperçu, cliquez")}{" "}<Ui>{tt("Télécharger HD")}</Ui>.</>]
          }
          result="un PNG par employé, homogène, à envoyer à l'imprimeur de cartes." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Config sauvegardée"), when: 'Configuration enregistrée.' },
          { tone: 'success', text: tt("Badge HD téléchargé"), when: 'Le fichier PNG est dans vos téléchargements.' },
          { tone: 'success', text: tt("Logo intégré"), when: 'Logo chargé.' },
          { tone: 'success', text: tt("Config réinitialisée"), when: 'Retour aux valeurs par défaut.' },
          { tone: 'error', text: tt("Erreur preview"), when: 'Aperçu non généré : cliquez « Re-rendre ».' },
          { tone: 'error', text: tt("Erreur téléchargement HD"), when: 'Réessayez ; vérifiez qu’un employé est sélectionné.' }]
          } />
        

        <Callout variant="tip" title={tt("Vous quittez la page avec des réglages non sauvegardés ?")} Icon={Save}>
          <p>{tt("Le navigateur vous demande confirmation avant de partir. Sauvegardez d'abord pour ne rien perdre.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}