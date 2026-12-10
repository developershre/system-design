import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from "@tanstack/react-router";
import type { DashboardTrack } from "@/pages/home/HomePage";
import {
  NotFoundPage,
  RootLayout,
} from "@/features/layout/components/RootLayout";

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (
    search: Record<string, unknown>,
  ): { track?: DashboardTrack } => ({
    track:
      search.track === "system-design" || search.track === "dsa"
        ? search.track
        : undefined,
  }),
  component: lazyRouteComponent(
    () => import("@/pages/home/HomePage"),
    "HomePage",
  ),
});

const systemDesignRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/system-design",
  component: lazyRouteComponent(
    () => import("@/pages/system-design/CatalogPage"),
    "SystemDesignCatalogPage",
  ),
});

const dsaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dsa",
  component: lazyRouteComponent(
    () => import("@/pages/dsa/QuestionsPage"),
    "DsaQuestionsPage",
  ),
});

const leetCodeCatalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/leetcode",
  beforeLoad: () => {
    throw redirect({ to: "/dsa" });
  },
});

const legacySamplesRedirectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/samples",
  beforeLoad: ({ search }) => {
    const tab = (search as { tab?: string }).tab;
    throw redirect({
      to: tab === "problems" ? "/dsa" : "/system-design",
    });
  },
});

const newDocumentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/new",
  component: lazyRouteComponent(
    () => import("@/pages/home/NewDocumentPage"),
    "NewDocumentPage",
  ),
});

const studioRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/studio",
  component: lazyRouteComponent(
    () => import("@/pages/system-design/StudioPage"),
    "StudioPage",
  ),
});

const editorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/editor",
  validateSearch: (
    search: Record<string, unknown>,
  ): { problem?: string; mode?: "starter" | "solution" } => ({
    problem: typeof search.problem === "string" ? search.problem : undefined,
    mode:
      search.mode === "starter" || search.mode === "solution"
        ? search.mode
        : undefined,
  }),
  component: lazyRouteComponent(
    () => import("@/pages/dsa/CodeLabPage"),
    "DataStructurePage",
  ),
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  systemDesignRoute,
  dsaRoute,
  leetCodeCatalogRoute,
  legacySamplesRedirectRoute,
  newDocumentRoute,
  studioRoute,
  editorRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
