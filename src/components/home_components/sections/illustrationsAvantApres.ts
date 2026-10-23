import avantAtelier from "@/assets/facturation_illustrator/avant-atelier.jpg";
import apresAtelier from "@/assets/facturation_illustrator/apres-atelier.jpg";
import avantBoutique from "@/assets/facturation_illustrator/avant-boutique.jpg";
import apresBoutique from "@/assets/facturation_illustrator/apres-boutique.jpg";

export interface FaceIllustration {
  src: string;
  alt: string;
}

export interface CasAvantApres {
  id: string;
  onglet: string;
  titre: string;
  resume: string;
  avant: FaceIllustration;
  apres: FaceIllustration;
}

export const ILLUSTRATIONS_AVANT_APRES: CasAvantApres[] = [
  {
    id: "atelier",
    onglet: "Garage",
    titre: "Un bloc-notes taché devient une facture présentable",
    resume:
      "Lignes, quantités et total sont relus sur la photo, corrigés par vous, puis remis en page par nos serveurs.",
    avant: {
      src: avantAtelier,
      // src: avantAtelier,
      alt: "Facture manuscrite au stylo bleu sur une feuille de bloc-notes, tenue à la main au-dessus d'un établi d'atelier.",
    },
    apres: {
      src: apresAtelier,
      // src: apresAtelier,
      alt: "Facture PDF mise en page : en-tête FACTURE, tableau des lignes et total TTC mis en évidence.",
    },
  },
  {
    id: "boutique",
    onglet: "Boutique",
    titre: "Le ticket du comptoir devient un PDF envoyable",
    resume:
      "Le PDF s'ouvre et se partage depuis le téléphone, aussitôt après la photo, sans compte ni application à installer.",
    avant: {
      src: avantBoutique,
      // src: avantBoutique,
      alt: "Ticket écrit à la main posé sur le comptoir en bois d'une quincaillerie, à côté d'un stylo et d'un téléphone.",
    },
    apres: {
      src: apresBoutique,
      // src: apresBoutique,
      alt: "La même facture affichée en PDF sur un téléphone, avec la version page complète posée derrière.",
    },
  },
];
