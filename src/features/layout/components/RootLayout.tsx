import { Link, Outlet } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppTopNav } from '@/features/home/components/AppTopNav'
import { WorkspaceProvider } from '@/features/workspace/WorkspaceContext'

export function RootLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen
        style={
          {
            '--sidebar-width': '19rem',
            '--sidebar-width-icon': '3.5rem',
          } as React.CSSProperties
        }
        className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground"
      >
        <WorkspaceProvider>
          <Outlet />
        </WorkspaceProvider>
      </SidebarProvider>
    </TooltipProvider>
  )
}

export function NotFoundPage() {
  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />
      <main className="flex flex-1 items-center justify-center p-6">
        <section className="academy-hero flex w-full max-w-xl flex-col items-center gap-4 p-8 text-center md:p-12">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 font-mono text-lg font-bold text-primary">
            404
          </span>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Page not found</h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            The route you requested does not exist. Return to the Overview or explore the course
            library.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link to="/">
              <Button type="button">Back to Overview</Button>
            </Link>
            <Link to="/new">
              <Button type="button" variant="outline">
                New &amp; Samples
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
