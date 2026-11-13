import { Suspense } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  useSearchParams,
  useRouteError,
} from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { safeLazy } from "@/lib/lazyWithPreload";
import {
  abonnementAlwaysOpenRoutes,
  AbonnementGuardLazy,
  guardedRoutes,
} from "@/routes/app-routes";
import { tt } from '@/i18n/translate';

// Ré-exports : le desktop et d'anciens imports continuent de fonctionner.
export { abonnementAlwaysOpenRoutes, AbonnementGuardLazy, guardedRoutes };

const AppShell = safeLazy(() => import("@/components/AppShell"));

function ChunkErrorBoundary() {
  const error = useRouteError() as Error;

  if (error?.message?.includes("Failed to fetch dynamically imported module")) {
    window.location.reload();
    return null;
  }

  return (
    <div style={{ padding: 32, textAlign: "center" }}>
      <p>{tt("Une erreur est survenue.")}</p>
      <button onClick={() => window.location.reload()}>{tt("Recharger")}</button>
    </div>
  );
}

function GuestRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const encodedRedirect = searchParams.get("_redirect");
  const redirect = encodedRedirect ? decodeURIComponent(encodedRedirect) : "/app";

  if (isAuthenticated) {
    return <Navigate to={redirect} state={{ from: location }} replace />;
  }
  return <Outlet />;
}

// auth seule — ne rend aucun chrome
function AuthGate() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const fullPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?_redirect=${encodeURIComponent(fullPath)}`}
        state={{ from: location }}
        replace
      />
    );
  }
  return <Outlet />;
}

function ShellLayout() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-50" />}>
      <AppShell>
        <Outlet />
      </AppShell>
    </Suspense>
  );
}

const PortfolioLazy = safeLazy(() =>
  import("./portofolio/src/components/portfolio/Portfolio").then((m) => ({
    default: m.Portfolio ?? m.default,
  })),
);
const PolitiqueConfidentialiteLazy = safeLazy(() =>
  import("./docs/Politiques").then((m) => ({
    default: m.default ?? m.PolitiqueConfidentialite,
  })),
);
const ExtensionsCatalogPage = safeLazy(() =>
  import("./components/home_components/pages/ExtensionsPage").then((m) => ({
    default: m.ExtensionsPage ?? m.default,
  })),
);
const ExtensionGuidePage = safeLazy(() =>
  import("./components/home_components/pages/ExtensionGuidePage").then((m) => ({
    default: m.ExtensionGuidePage ?? m.default,
  })),
);

// ── ROUTES INVITÉ (redirigent si déjà connecté) ──
const guestRoutes = [
  { path: "/login", Component: safeLazy(() => import("./pages/LoginPage")) },
  { path: "/signup", Component: safeLazy(() => import("./pages/SignupPage")) },
  { path: "/forgot_password", Component: safeLazy(() => import("./pages/ForgetPassword")) },
  { path: "/modules", Component: safeLazy(() => import("./pages/ModulesPage")) },
  { path: "/politique", Component: safeLazy(() => import("./docs/Politiques")) },
  { path: "/guides/config_pai", Component: safeLazy(() => import("./docs/GuideConfigurationPaie")) },
  { path: "/guide_messagerie", Component: safeLazy(() => import("./docs/Messagerie")) },
];

export const createAppRouter = () =>
  createBrowserRouter([
    { path: "/", Component: safeLazy(() => import("./pages/Home")), errorElement: <ChunkErrorBoundary /> },
    { path: "/portfolio", Component: PortfolioLazy, errorElement: <ChunkErrorBoundary /> },
    { path: "/extensions", errorElement: <ChunkErrorBoundary />, Component: ExtensionsCatalogPage },
    { path: "/extensions/:slug", errorElement: <ChunkErrorBoundary />, Component: ExtensionGuidePage },
    { path: "/extensions/:slug/documentation", errorElement: <ChunkErrorBoundary />, Component: ExtensionGuidePage },
    { path: "/politique-confidentialite", Component: PolitiqueConfidentialiteLazy, errorElement: <ChunkErrorBoundary /> },
    { path: "/actualites", Component: safeLazy(() => import("./components/home_components/pages/BlogPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/actualites/:slug", Component: safeLazy(() => import("./components/home_components/pages/ArticlePage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/emplois", Component: safeLazy(() => import("./components/home_components/pages/JobsPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/emplois/:slug", Component: safeLazy(() => import("./components/home_components/pages/JobPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/calculateurs", Component: safeLazy(() => import("./components/home_components/pages/CalculateursPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/ressources", Component: safeLazy(() => import("./components/home_components/pages/RessourcesPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/ressources/:categorieCode", Component: safeLazy(() => import("./components/home_components/pages/RessourcesCategoriePage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/ressources/:categorieCode/:documentSlug", Component: safeLazy(() => import("./components/home_components/pages/RessourcesDocumentPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/outils/scanner-facture-gratuit", Component: safeLazy(() => import("./components/home_components/pages/ScannerFactureGratuitPage")), errorElement: <ChunkErrorBoundary /> },
    { path: "/calculateurs/:slug", Component: safeLazy(() => import("./components/home_components/pages/CalculateurPage")), errorElement: <ChunkErrorBoundary /> },

    // Routes invité
    { Component: GuestRoute, errorElement: <ChunkErrorBoundary />, children: guestRoutes },

    // Routes protégées
    {
      Component: AuthGate,
      errorElement: <ChunkErrorBoundary />,
      children: [
        {
          Component: ShellLayout,
          children: [
            ...abonnementAlwaysOpenRoutes,
            { Component: AbonnementGuardLazy, children: guardedRoutes },
          ],
        },
      ],
    },

    { path: "*", Component: safeLazy(() => import("./pages/NotFoundPage")) },
  ]);