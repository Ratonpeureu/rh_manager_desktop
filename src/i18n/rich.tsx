import { Fragment, type ReactNode } from 'react';
import { tt } from './translate';

/** ttRich("Voir {{lien}} pour le détail", { lien: <a href="/x">la page</a> }) */
export function ttRich(key: string, slots: Record<string, ReactNode>, opts?: Record<string, unknown>): ReactNode {
  const marks = Object.fromEntries(Object.keys(slots).map((k) => [k, `{{${k}}}`]));
  const parts = tt(key, { ...opts, ...marks }).split(/(\{\{\w+\}\})/g);
  return parts.map((p, i) => {
    const m = p.match(/^\{\{(\w+)\}\}$/);
    return <Fragment key={i}>{m && m[1] in slots ? slots[m[1]] : p}</Fragment>;
  });
}