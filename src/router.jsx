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
import ApproveQueuePage from "@/routes/approve";
import MediaForgePage from "@/routes/media";
import CodeForgePage from "@/routes/code";
import EngagementsPage from "@/routes/engagements";
import SkillsPage from "@/routes/skills";
import LedgerPage from "@/routes/ledger";
import FleetPage from "@/routes/fleet";
import BusAndWorkflowsPage from "@/routes/bus";
import IntelligenceStackPage from "@/routes/stack";
import SettingsPage from "@/routes/settings";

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
const approveRoute = createRoute({ getParentRoute: () => rootRoute, path: "/approve", component: ApproveQueuePage });
const mediaRoute = createRoute({ getParentRoute: () => rootRoute, path: "/media", component: MediaForgePage });
const codeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/code", component: CodeForgePage });
const engagementsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/engagements", component: EngagementsPage });
const skillsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/skills", component: SkillsPage });
const ledgerRoute = createRoute({ getParentRoute: () => rootRoute, path: "/ledger", component: LedgerPage });
const fleetRoute = createRoute({ getParentRoute: () => rootRoute, path: "/fleet", component: FleetPage });
const busRoute = createRoute({ getParentRoute: () => rootRoute, path: "/bus", component: BusAndWorkflowsPage });
const stackRoute = createRoute({ getParentRoute: () => rootRoute, path: "/stack", component: IntelligenceStackPage });
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/settings", component: SettingsPage });

const routeTree = rootRoute.addChildren([
  indexRoute,
  approveRoute,
  mediaRoute,
  codeRoute,
  engagementsRoute,
  skillsRoute,
  ledgerRoute,
  fleetRoute,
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
