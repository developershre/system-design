import { Link } from '@tanstack/react-router'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/features/layout/components/BrandLogo'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'

/**
 * Minimal shared Academy header with Brand home link and light/dark theme toggle.
 */
export function AppTopNav() {
  const { isDark, toggleTheme } = useWorkspace()

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-border bg-background/92 backdrop-blur-xl">
      <a
        href="#academy-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-15 w-full max-w-[90rem] items-center justify-between gap-3 px-4 md:px-8">
        {/* Academy Brand (links back to Dashboard) */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-border bg-card p-0.5 shadow-2xs transition-transform group-hover:scale-[1.03]">
            <BrandLogo className="size-6" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight text-foreground">
              SysDSA Academy
            </span>
            <span className="mt-0.5 hidden font-mono text-[10px] tracking-wide text-muted-foreground sm:block">
              SYSTEMS &amp; ALGORITHMS
            </span>
          </div>
        </Link>

        {/* Right Action: Theme Toggle */}
        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="size-8.5 rounded-lg border-border bg-card"
          >
            {isDark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </header>
  )
}
