import { lazy, Suspense } from "react";
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { createQueryClient } from "@/lib/query-client";

import LogicChainStudio from "@/routes/index";

const ApproveQueuePage = lazy(() => import("@/routes/approve"));
const MediaForgePage = lazy(() => import("@/routes/media"));
const CodeForgePage = lazy(() => import("@/routes/code"));
const EngagementsPage = lazy(() => import("@/routes/engagements"));
const SkillsPage = lazy(() => import("@/routes/skills"));
const LedgerPage = lazy(() => import("@/routes/ledger"));
const FleetPage = lazy(() => import("@/routes/fleet"));
const TeamOsPage = lazy(() => import("@/routes/team"));
const ReaWorkbenchPage = lazy(() => import("@/routes/rea"));
const BusAndWorkflowsPage = lazy(() => import("@/routes/bus"));
const IntelligenceStackPage = lazy(() => import("@/routes/stack"));
const SettingsPage = lazy(() => import("@/routes/settings"));

function RouteFallback() {
  return (
    <div className="flex items-center justify-center py-20 text-xs font-mono text-muted-foreground">
      Loading studio workspace...
    </div>
  );
}

const withSuspense = (Component) => () => (
  <Suspense fallback={<RouteFallback />}>
    <Component />
  </Suspense>
);

const rootRoute = createRootRoute({
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  component: () => (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <Toaster />
    </>
  ),
});

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: LogicChainStudio });
const approveRoute = createRoute({ getParentRoute: () => rootRoute, path: "/approve", component: withSuspense(ApproveQueuePage) });
const mediaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/media", component: withSuspense(MediaForgePage) });
const codeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/code", component: withSuspense(CodeForgePage) });
const engagementsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/engagements", component: withSuspense(EngagementsPage) });
const skillsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/skills", component: withSuspense(SkillsPage) });
const ledgerRoute = createRoute({ getParentRoute: () => rootRoute, path: "/ledger", component: withSuspense(LedgerPage) });
const fleetRoute = createRoute({ getParentRoute: () => rootRoute, path: "/fleet", component: withSuspense(FleetPage) });
const teamRoute = createRoute({ getParentRoute: () => rootRoute, path: "/team", component: withSuspense(TeamOsPage) });
const reaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/rea", component: withSuspense(ReaWorkbenchPage) });
const busRoute = createRoute({ getParentRoute: () => rootRoute, path: "/bus", component: withSuspense(BusAndWorkflowsPage) });
const stackRoute = createRoute({ getParentRoute: () => rootRoute, path: "/stack", component: withSuspense(IntelligenceStackPage) });
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/settings", component: withSuspense(SettingsPage) });

const routeTree = rootRoute.addChildren([
  indexRoute,
  approveRoute,
  mediaRoute,
  codeRoute,
  engagementsRoute,
  skillsRoute,
  ledgerRoute,
  fleetRoute,
  teamRoute,
  reaRoute,
  busRoute,
  stackRoute,
  settingsRoute,
]);

export const queryClient = createQueryClient();

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultErrorComponent: DefaultCatchBoundary,
  defaultNotFoundComponent: () => <NotFound />,
  scrollRestoration: true,
});
