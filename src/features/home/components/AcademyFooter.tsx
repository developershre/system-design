import { Link } from '@tanstack/react-router'
import { BrandLogo } from '@/features/layout/components/BrandLogo'

/**
 * Shared footer for Academy routes.
 */
export function AcademyFooter() {
  return (
    <footer className="border-t border-border/80 bg-card/45 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[88rem] flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center md:px-8">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="size-5" />
          <span className="font-semibold text-foreground">SysDSA Academy</span>
          <span className="hidden text-border sm:inline">•</span>
          <span className="hidden sm:inline">
            Interactive System Architecture &amp; Data Structures Learning Lab
          </span>
        </div>
        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
          <Link to="/" className="transition-colors hover:text-foreground">
            Dashboard
          </Link>
          <Link to="/system-design" className="transition-colors hover:text-foreground">
            System Design
          </Link>
          <Link to="/dsa" className="transition-colors hover:text-foreground">
            DSA Questions
          </Link>
          <Link to="/data-structures" className="transition-colors hover:text-foreground">
            Code Lab
          </Link>
          <Link to="/new" className="transition-colors hover:text-foreground">
            New Sandbox
          </Link>
          <Link to="/studio" className="font-medium text-primary transition-colors hover:opacity-80">
            3D Studio
          </Link>
        </nav>
      </div>
    </footer>
  )
}
