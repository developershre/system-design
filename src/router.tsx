import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { DataStructurePage } from '@/features/data-structures/components/DataStructurePage'
import { HomePage } from '@/features/home/components/HomePage'
import { NewDocumentPage } from '@/features/home/components/NewDocumentPage'
import { StudioPage } from '@/features/system-design'
import { NotFoundPage, RootLayout } from '@/features/layout/components/RootLayout'
import { SamplesPage, type SamplesTab } from '@/features/samples/components/SamplesPage'

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
})

const samplesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/samples',
  validateSearch: (search: Record<string, unknown>): { tab?: SamplesTab } => ({
    tab:
      search.tab === 'problems' ||
      search.tab === 'architectures' ||
      search.tab === 'paired'
        ? search.tab
        : undefined,
  }),
  component: SamplesPage,
})

const newDocumentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/new',
  component: NewDocumentPage,
})

const studioRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/studio',
  component: StudioPage,
})

const dataStructuresRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/data-structures',
  validateSearch: (
    search: Record<string, unknown>,
  ): { problem?: string; mode?: 'starter' | 'solution' } => ({
    problem: typeof search.problem === 'string' ? search.problem : undefined,
    mode:
      search.mode === 'starter' || search.mode === 'solution'
        ? search.mode
        : undefined,
  }),
  component: DataStructurePage,
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  samplesRoute,
  newDocumentRoute,
  studioRoute,
  dataStructuresRoute,
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
