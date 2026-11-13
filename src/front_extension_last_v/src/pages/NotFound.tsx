import React from 'react';
import { Link } from 'react-router-dom';
import { extensions } from '../data/extensions';
import { EXT_BASE } from '../routes';
import { tt } from '@/i18n/translate';

export function NotFound() {
  return (
    <main className="mx-auto flex max-w-shell flex-col items-start px-5 py-28 lg:px-8">
      <p className="font-mono text-sm text-ash-500">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ash-900">{tt("Cette extension n’existe pas")}</h1>
      <p className="mt-3 max-w-md text-[15px] leading-7 text-ash-600">
        {extensions.length > 0 ?
        `Le catalogue compte ${extensions.length} extensions : ${extensions.
        map((extension) => extension.name).
        join(', ')}.` :
        tt("Le catalogue est servi par rh_manager — aucune extension n’a été renvoyée.")}
      </p>
      <Link
        to={EXT_BASE}
        className="mt-7 rounded-xl bg-slateblue-500 px-5 py-3 text-sm font-semibold text-paper transition-colors duration-150 ease-out hover:bg-slateblue-600">{tt("Retour au catalogue")}</Link>
    </main>);

}