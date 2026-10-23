import React from 'react';
import type { RouteObject } from 'react-router-dom';

import { ExtensionsApp } from './ExtensionsApp';
import { Home } from './pages/Home';
import { DocumentationHub } from './pages/DocumentationHub';
import { BrandSystem } from './pages/BrandSystem';
import { ExtensionDetail } from './pages/ExtensionDetail';
import { NotFound } from './pages/NotFound';
import { EXT_BASE } from './routes';

/**
 * Branche « Extensions » du routeur unique de l'application.
 *
 * À déclarer dans src/router.tsx, parmi les routes protégées :
 *   // ── EXTENSIONS ──
 *   extensionsRoutes,
 *
 * Le module n'embarque plus de routeur : ExtensionsApp est une simple coque
 * rendue par ce routeur, et toutes ses pages sont des routes enfants.
 */
export const extensionsRoutes: RouteObject = {
  path: EXT_BASE,
  element: <ExtensionsApp />,
  children: [
  { index: true, element: <Home /> },
  { path: 'documentation', element: <DocumentationHub /> },
  { path: 'marque', element: <BrandSystem /> },
  { path: ':slug', element: <ExtensionDetail tab="apercu" /> },
  { path: ':slug/documentation', element: <ExtensionDetail tab="documentation" /> },
  { path: ':slug/marque', element: <ExtensionDetail tab="marque" /> },
  { path: '*', element: <NotFound /> }]

};

export default extensionsRoutes;