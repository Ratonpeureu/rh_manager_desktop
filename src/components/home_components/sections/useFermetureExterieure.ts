import { useEffect, type RefObject } from 'react';

/**
 * Ferme un panneau au clic extérieur, à la touche Échap et à la perte de focus
 * hors du conteneur (navigation clavier au Tab).
 */
export function useFermetureExterieure(
  ref: RefObject<HTMLElement>,
  actif: boolean,
  fermer: () => void,
): void {
  useEffect(() => {
    if (!actif) return;

    const surPointeur = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) fermer();
    };
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermer();
    };
    const surFocus = (e: FocusEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) fermer();
    };

    document.addEventListener('pointerdown', surPointeur);
    document.addEventListener('keydown', surTouche);
    document.addEventListener('focusin', surFocus);
    return () => {
      document.removeEventListener('pointerdown', surPointeur);
      document.removeEventListener('keydown', surTouche);
      document.removeEventListener('focusin', surFocus);
    };
  }, [ref, actif, fermer]);
}
