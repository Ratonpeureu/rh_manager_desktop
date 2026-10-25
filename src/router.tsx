import { lazy, Suspense, ComponentType } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  useSearchParams,
  useRouteError,
} from "react-router-dom";
import { useAuth } from "@/lib/auth";



const AppShell = safeLazy(() => import("@/components/AppShell"));


const OutilsProviderLazy = safeLazy(() => import("@/components/OutilsProvider"));

export const AbonnementGuardLazy = safeLazy(() =>
  import("@/abonnement/src/components/AbonnementGuard").then((m) => ({
    default: m.AbonnementGuard,
  })),
);

function safeLazy<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    factory().catch((err) => {
      if (
        err instanceof TypeError &&
        err.message.includes("Failed to fetch dynamically imported module")
      ) {
        window.location.reload();
        return { default: (() => null) as unknown as T };
      }
      throw err;
    }),
  );
}

function ChunkErrorBoundary() {
  const error = useRouteError() as Error;

  if (error?.message?.includes("Failed to fetch dynamically imported module")) {
    window.location.reload();
    return null;
  }

  return (
    <div style={{ padding: 32, textAlign: "center" }}>
      <p>Une erreur est survenue.</p>
      <button onClick={() => window.location.reload()}>Recharger</button>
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

// le chrome RH classique — inchangé, mais sans le contrôle d'auth
function ShellLayout() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-50" />}>
      <AppShell>
        <Outlet />
      </AppShell>
    </Suspense>
  );
}
function PrivateRoute() {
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

  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-50" />}>
      <AppShell>
        <Outlet />
        <ChatWidget />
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


/*
// ── Layout ──
import { EcoleLayout } from "./module_ecole/src/components/layout/EcoleLayout";

// ── Pages ──
import { Dashboard }      from "./module_ecole/src/pages/Dashboard";
import { NotFound }       from "./module_ecole/src/pages/NotFound";
import { Parametres }     from "./module_ecole/src/pages/Parametres";

import { Eleves }         from "./module_ecole/src/pages/personnes/Eleves";
import { Enseignants }    from "./module_ecole/src/pages/personnes/Enseignants";
import { Parents }        from "./module_ecole/src/pages/personnes/Parents";
import { Admissions }     from "./module_ecole/src/pages/personnes/Admissions";

import { Classes }        from "./module_ecole/src/pages/pedagogie/Classes";
import { EmploiDuTemps }  from "./module_ecole/src/pages/pedagogie/EmploiDuTemps";
import { Notes }          from "./module_ecole/src/pages/pedagogie/Notes";
import { Bulletins }      from "./module_ecole/src/pages/pedagogie/Bulletins";
import { Presences }      from "./module_ecole/src/pages/pedagogie/Presences";
import { Devoirs }        from "./module_ecole/src/pages/pedagogie/Devoirs";
import { Analyses }       from "./module_ecole/src/pages/pedagogie/Analyses";

import { Finance }        from "./module_ecole/src/pages/services/Finance";
import { Bibliotheque }   from "./module_ecole/src/pages/services/Bibliotheque";
import { Transport }      from "./module_ecole/src/pages/services/Transport";
import { Infirmerie }     from "./module_ecole/src/pages/services/Infirmerie";
import { Discipline }     from "./module_ecole/src/pages/services/Discipline";
import { Patrimoine }     from "./module_ecole/src/pages/services/Patrimoine";
import { VieScolaire }    from "./module_ecole/src/pages/services/VieScolaire";
import { Cartes }         from "./module_ecole/src/pages/services/Cartes";
import { Registres }      from "./module_ecole/src/pages/Registres";

export const ecoleRoutes = {
  path: "/app/ecole",
  Component: EcoleLayout,
  children: [
    // ── Accueil ──
    { index: true, Component: Dashboard },

    // ── Personnes ──
    { path: "eleves",      Component: Eleves },
    { path: "enseignants", Component: Enseignants },
    { path: "parents",     Component: Parents },
    { path: "admissions",  Component: Admissions },

    // ── Pédagogie ──
    { path: "classes",         Component: Classes },
    { path: "emploi-du-temps", Component: EmploiDuTemps },
    { path: "notes",           Component: Notes },
    { path: "bulletins",       Component: Bulletins },
    { path: "presences",       Component: Presences },
    { path: "devoirs",         Component: Devoirs },
    { path: "analyses",        Component: Analyses },

    // ── Services ──
    { path: "finance",      Component: Finance },
    { path: "bibliotheque", Component: Bibliotheque },
    { path: "transport",    Component: Transport },
    { path: "infirmerie",   Component: Infirmerie },
    { path: "discipline",   Component: Discipline },
    { path: "patrimoine",   Component: Patrimoine },
    { path: "vie-scolaire", Component: VieScolaire },
    { path: "cartes",       Component: Cartes },
    { path: "registres",       Component: Registres },

    // ── Paramètres ──
    { path: "parametres", Component: Parametres },

    // ── 404 local au module ──
    { path: "*", Component: NotFound },
  ],
};

*/



// ── ROUTES INVITÉ (redirigent si déjà connecté) ──
const guestRoutes = [
  { path: "/login", Component: safeLazy(() => import("./pages/LoginPage")) },
  { path: "/signup", Component: safeLazy(() => import("./pages/SignupPage")) },
  {
    path: "/forgot_password",
    Component: safeLazy(() => import("./pages/ForgetPassword")),
  },
  { path: "/modules", Component: safeLazy(() => import("./pages/ModulesPage")) },
  { path: "/politique", Component: safeLazy(() => import("./docs/Politiques")) },
  {
    path: "/guides/config_pai",
    Component: safeLazy(() => import("./docs/GuideConfigurationPaie")),
  },
  {
    path: "/guide_messagerie",
    Component: safeLazy(() => import("./docs/Messagerie")),
  },
];

const toolsRoutes = [
  {
    index: true,
    Component: safeLazy(() => import("./tools_rh/components/dashboard-content")),
  },
  {
    path: "documents",
    Component: safeLazy(() => import("./tools_rh/app/documents/page")),
  },
  {
    path: "factures",
    Component: safeLazy(() => import("./tools_rh/app/documents/page")),
  },
  {
    path: "cv",
    Component: safeLazy(() => import("./tools_rh/app/documents/page")),
  },
  {
    path: "payes",
    Component: safeLazy(() => import("./tools_rh/app/documents/page")),
  },
  {
    path: "formulaires",
    Component: safeLazy(() => import("./tools_rh/app/formulaires/page")),
  },
  {
    path: "rapports",
    Component: safeLazy(() => import("./tools_rh/app/rapports/page")),
  },
  {
    path: "tableaux",
    Component: safeLazy(() => import("./tools_rh/app/tableaux/page")),
  },
  {
    path: "documents-rh",
    Component: safeLazy(() => import("./tools_rh/app/documents-rh/page")),
  },
];
/*
// ── EXTENSIONS : layout + pages ──
const ExtensionsAppLazy = safeLazy(() =>
  import("./front_extension_last_v/src/ExtensionsApp").then((m) => ({
    default: m.ExtensionsApp ?? m.default,
  })),
);

const ExtensionsHomeLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/Home").then((m) => ({
    default: m.Home ?? m.default,
  })),
);

const DocumentationHubLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/DocumentationHub").then((m) => ({
    default: m.DocumentationHub ?? m.default,
  })),
);

const BrandSystemLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/BrandSystem").then((m) => ({
    default: m.BrandSystem ?? m.default,
  })),
);

const ExtensionDetailLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/ExtensionDetail").then((m) => ({
    default: m.ExtensionDetail ?? m.default,
  })),
);

const ExtensionsNotFoundLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/NotFound").then((m) => ({
    default: m.NotFound ?? m.default,
  })),
);
*/


/*
// ExtensionDetail attend une prop `tab` : on passe par `element` + Suspense.
function ExtensionDetailRoute({
  tab,
}: {
  tab: "apercu" | "documentation" | "marque";
}) {
  return (
    <Suspense fallback={null}>
      <ExtensionDetailLazy tab={tab} />
    </Suspense>
  );
}
*/
/*
const ExtensionFrameLazy = safeLazy(() =>
  import("./front_extension_last_v/src/pages/ExtensionFrame").then((m) => ({
    default: m.ExtensionFrame ?? m.default,
  })),
);

*/
/*
const extensionsRoutes = {
  path: "/app/extensions",
  Component: ExtensionsAppLazy,
  children: [
    { index: true, Component: ExtensionsHomeLazy },
    { path: "documentation", Component: DocumentationHubLazy },
    { path: "marque", Component: BrandSystemLazy },
    { path: ":slug", element: <ExtensionDetailRoute tab="apercu" /> },

    { path: ":slug/ouvrir", Component: ExtensionFrameLazy },

    {
      path: ":slug/documentation",
      element: <ExtensionDetailRoute tab="documentation" />,
    },
  
    { path: ":slug/marque", element: <ExtensionDetailRoute tab="marque" /> },
    { path: "*", Component: ExtensionsNotFoundLazy },
  ],
};
*/
export const abonnementAlwaysOpenRoutes = [
  {
    path: "/app/abonnement",
    Component: safeLazy(() => import("./abonnement/src/pages/AbonnementPage")),
  },
  {
    path: "/app/abonnement/upgrade",
    Component: safeLazy(
      () => import("./abonnement/src/pages/AbonnementUpgradePage"),
    ),
  },
  {
    path: "/app/abonnement/virement",
    Component: safeLazy(() => import("./abonnement/src/pages/VirementPage")),
  },
  {
    path: "/app/abonnement/paypal/succes",
    Component: safeLazy(() => import("./abonnement/src/pages/PaypalSuccessPage")),
  },
  {
    path: "/app/abonnement/paypal/annule",
    Component: safeLazy(() => import("./abonnement/src/pages/PaypalCancelPage")),
  },
  {
    path: "/app/abonnement/expire",
    Component: safeLazy(
      () => import("./abonnement/src/pages/AbonnementExpirePage"),
    ),
  },
];




// ── ROUTES PROTÉGÉES (bloquées si abonnement expiré/suspendu) ──
export const guardedRoutes = [
  { path: "/app", Component: safeLazy(() => import("./pages/DashboardPage")) },
  {
    path: "/app/pointage",
    Component: safeLazy(() => import("./pages/PointagePage")),
  },
  {
    path: "/app/employes",
    Component: safeLazy(() => import("./pages/EmployesPage")),
  },
  {
    path: "/app/employes/nouveau",
    Component: safeLazy(() => import("./pages/EmployeDetailPage")),
  },
  {
    path: "/app/employes/:id/modifier",
    Component: safeLazy(() => import("./pages/EmployeDetailPage")),
  },
  {
    path: "/app/employes/:id",
    Component: safeLazy(() => import("./pages/DetailEmployeProfilPage")),
  },
  {
    path: "/app/conges",
    Component: safeLazy(() => import("./pages/CongesPage")),
  },
  {
    path: "/app/gouvernance",
    Component: safeLazy(() => import("./pages/GouvernancePage")),
  },
  {
    path: "/app/repertoire",
    Component: safeLazy(() => import("./pages/RepertoirePage")),
  },
  {
    path: "/app/calendrier",
    Component: safeLazy(() => import("./pages/CalendrierPage")),
  },
  { path: "/app/visio", Component: safeLazy(() => import("./pages/VisioPage")) },
  { path: "/app/badge", Component: safeLazy(() => import("./pages/BadgePage")) },
  {
    path: "/app/notifications",
    Component: safeLazy(() => import("./pages/NotificationsPage")),
  },
  {
    path: "/app/import",
    Component: safeLazy(() => import("./pages/ImportPage")),
  },
  {
    path: "/app/parametres",
    Component: safeLazy(() => import("./pages/ParametresPage")),
  },
  {
    path: "/app/emails",
    Component: safeLazy(() => import("./pages/EmailsPage")),
  },
  { path: "/app/paie", Component: safeLazy(() => import("./paie/PaiePage")) },
  {
    path: "/app/paie/regles",
    Component: safeLazy(() => import("./paie/PaieReglesPage")),
  },
  {
    path: "/app/paie/regimes",
    Component: safeLazy(() => import("./paie/ols/PaieRegimesPage")),
  },
  {
    path: "/app/paie/config",
    Component: safeLazy(() => import("./paie/PaieConfigPage")),
  },
  {
    path: "/app/paie/bulletins",
    Component: safeLazy(() => import("./paie/PaieBulletinsPage")),
  },
  {
    path: "/app/facturation",
    Component: safeLazy(() => import("./paie/Facturation")),
  },
  {
    path: "/app/paie/bulletins/:id",
    Component: safeLazy(() => import("./paie/PaieBulletinDetailPage")),
  },
  {
    path: "/app/paie/elements",
    Component: safeLazy(() => import("./paie/ols/PaieElementsPage")),
  },
  {
    path: "/app/paie/masse",
    Component: safeLazy(() => import("./paie/ols/PaieMassePage")),
  },
  {
    path: "/app/recrutement",
    Component: safeLazy(
      () => import("./components/recrutement/ManageRecrutement"),
    ),
  },

  // ── PRODAC ──
  {
    path: "/app/dac",
    Component: safeLazy(() => import("./pages/pages_prodac/DacManage")),
  },
  {
    path: "/app/digitalisation",
    Component: safeLazy(
      () => import("./components/digitalaisation/DigitalisateurPage"),
    ),
  },
  {
    path: "/app/manage_demande",
    Component: safeLazy(() => import("./pages/DemandeRh")),
  },

  // ── EXTENSIONS ──
  // extensionsRoutes,

  {
    path: "/app/docs",
    Component: safeLazy(() => import("./components/AppDocs")),
  },
  {
    path: "/app/automation",
    Component: safeLazy(() => import("./paie/PaiAutomationPage")),
  },
  {
    path: "/app/profil",
    Component: safeLazy(() => import("./pages/ProfilPage")),
  },
  {
    path: "/app/displinaire",
    Component: safeLazy(() => import("./pages/DisplinairePage")),
  },
  { path: "/app/outils", Component: OutilsProviderLazy, children: toolsRoutes },

];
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
export const createAppRouter = () => createBrowserRouter([
  // Landing page publique, accessible à tous (connecté ou non)
  {
    path: "/",
    Component: safeLazy(() => import("./pages/Home")),
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/portfolio",
    Component: PortfolioLazy,
    errorElement: <ChunkErrorBoundary />,
  },
  
  {
    path: "/extensions",
    errorElement: <ChunkErrorBoundary />,
    Component: ExtensionsCatalogPage,
  },
  {
    path: "/extensions/:slug",
    errorElement: <ChunkErrorBoundary />,
    Component: ExtensionGuidePage,
  },
  {
    path: "/extensions/:slug/documentation",
    errorElement: <ChunkErrorBoundary />,
    Component: ExtensionGuidePage,
  },
  {
    path: "/politique-confidentialite",
    Component: PolitiqueConfidentialiteLazy,
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/actualites",
    Component: safeLazy(() => import("./components/home_components/pages/BlogPage")),
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/actualites/:slug",
    Component: safeLazy(() => import("./components/home_components/pages/ArticlePage")),
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/emplois",
    Component: safeLazy(() => import("./components/home_components/pages/JobsPage")),
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/emplois/:slug",
    Component: safeLazy(() => import("./components/home_components/pages/JobPage")),
    errorElement: <ChunkErrorBoundary />,
  },
  {
    path: "/calculateurs",
    Component: safeLazy(() => import("./components/home_components/pages/CalculateursPage")),
    errorElement: <ChunkErrorBoundary />,
  },

  { path: "/ressources", Component: safeLazy(() => import("./components/home_components/pages/RessourcesPage")), errorElement: <ChunkErrorBoundary /> },
  { path: "/ressources/:categorieCode", Component: safeLazy(() => import("./components/home_components/pages/RessourcesCategoriePage")), errorElement: <ChunkErrorBoundary /> },
  { path: "/ressources/:categorieCode/:documentSlug", Component: safeLazy(() => import("./components/home_components/pages/RessourcesDocumentPage")), errorElement: <ChunkErrorBoundary /> },
  { path: "/outils/scanner-facture-gratuit", Component: safeLazy(() => import("./components/home_components/pages/ScannerFactureGratuitPage")), errorElement: <ChunkErrorBoundary /> },
  {
    path: "/calculateurs/:slug",
    Component: safeLazy(() => import("./components/home_components/pages/CalculateurPage")),
    errorElement: <ChunkErrorBoundary />,
  },


  // Routes invité
  {
    Component: GuestRoute,
    errorElement: <ChunkErrorBoundary />,
    children: guestRoutes,
  },

  // Routes protégées
  {
    Component: AuthGate,
    errorElement: <ChunkErrorBoundary />,
    children: [
      // ── Branche A : chrome RH classique ──
      {
        Component: ShellLayout,
        children: [
          ...abonnementAlwaysOpenRoutes,
          { Component: AbonnementGuardLazy, children: guardedRoutes },
        ],
      },
      /*
      // ── Branche B : École, même garde d'abonnement, shell indépendant ──
      {
        Component: AbonnementGuardLazy,
        children: [ecoleRoutes],
      },
      */
    ],
  },


  {
    path: "*",
    Component: safeLazy(() => import("./pages/NotFoundPage")),
  },
]);