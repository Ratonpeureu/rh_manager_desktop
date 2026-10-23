/**
 * Chemins du module Extensions dans l'application hôte.
 *
 * Il n'existe plus de routeur interne : toutes les routes sont déclarées dans le
 * routeur unique de l'application (src/router.tsx) et tous les liens du module
 * pointent vers ces chemins absolus.
 *
 * Ce fichier ne doit rien importer : il est la feuille de l'arbre de dépendances
 * (les composants l'importent, jamais l'inverse).
 */

export const EXT_BASE = '/app/extensions';

export const extPath = (
slug: string,
tab?: 'documentation' | 'marque') =>
`${EXT_BASE}/${slug}${tab ? `/${tab}` : ''}`;