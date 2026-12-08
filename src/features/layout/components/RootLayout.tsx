import { Link, Outlet } from '@tanstack/react-router'
import { ArrowRight, BookOpen, Box, Code2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AcademyFooter } from '@/features/home/components/AcademyFooter'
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
      <main id="academy-main" className="flex flex-1 flex-col items-center justify-center p-6">
        <section className="academy-hero flex w-full max-w-xl flex-col items-center gap-4 p-8 text-center md:p-12">
          <div className="academy-grid-bg flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 font-mono text-xl font-bold text-primary shadow-xs">
            404
          </div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Route not found</h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            The route you requested does not exist. Jump back to the academy overview or open one
            of the interactive labs below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link to="/">
              <Button type="button" className="gap-1.5">
                Back to Overview
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
            <Link to="/system-design">
              <Button type="button" variant="outline" className="gap-1.5">
                <BookOpen className="size-3.5" />
                System Design
              </Button>
            </Link>
            <Link to="/dsa">
              <Button type="button" variant="outline" className="gap-1.5">
                <Code2 className="size-3.5" />
                DSA Questions
              </Button>
            </Link>
            <Link to="/studio">
              <Button type="button" variant="ghost" className="gap-1.5">
                <Box className="size-3.5" />
                3D Studio
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <AcademyFooter />
    </div>
  )
}
