import { useEffect } from 'react';
import { ARA_CSS } from './araCss';
import { useAppActive } from '../../hooks/useAppActive';

// Gèle toutes les animations CSS des sprites quand la fenêtre est masquée / en arrière-plan
const CSS = ARA_CSS + `
html.ar-paused .ar, html.ar-paused .ar *{animation-play-state:paused!important}
`;

export function MascotStyles() {
  const active = useAppActive();
  useEffect(() => {
    document.documentElement.classList.toggle('ar-paused', !active);
    return () => document.documentElement.classList.remove('ar-paused');
  }, [active]);
  return <style>{CSS}</style>;
}