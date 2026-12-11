import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from "@tanstack/react-router";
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
  component: lazyRouteComponent(
    () => import("@/pages/home/LandingPage"),
    "LandingPage",
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: lazyRouteComponent(
    () => import("@/pages/home/DashboardPage"),
    "DashboardPage",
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

const legacySamplesRedirectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/samples",
  beforeLoad: () => {
    throw redirect({ to: "/system-design" });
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

const routeTree = rootRoute.addChildren([
  homeRoute,
  dashboardRoute,
  systemDesignRoute,
  legacySamplesRedirectRoute,
  newDocumentRoute,
  studioRoute,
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
