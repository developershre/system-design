import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { DataStructurePage } from "@/features/data-structures";
import {
  HomePage,
  type DashboardTrack,
} from "@/pages/home/components/HomePage";
import { NewDocumentPage } from "@/pages/home/components/NewDocumentPage";
import {
  NotFoundPage,
  RootLayout,
} from "@/features/layout/components/RootLayout";
import { DsaQuestionsPage } from "@/pages/samples/components/DsaQuestionsPage";
import { SystemDesignCatalogPage } from "@/pages/samples/components/SystemDesignCatalogPage";
import { StudioPage } from "@/features/system-design";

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
  component: HomePage,
});

const systemDesignRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/system-design",
  component: SystemDesignCatalogPage,
});

const dsaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dsa",
  component: DsaQuestionsPage,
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
  component: NewDocumentPage,
});

const studioRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/studio",
  component: StudioPage,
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
  component: DataStructurePage,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  systemDesignRoute,
  dsaRoute,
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
