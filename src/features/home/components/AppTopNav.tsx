import { Link, useRouterState } from '@tanstack/react-router'
import {
  ArrowUpRight,
  BookOpen,
  Box,
  CheckCircle2,
  Code2,
  GraduationCap,
  Moon,
  Plus,
  Sun,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { STARTER_PROMPTS } from '@/features/system-design/architect/lib/generator'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import { BrandLogo } from '@/features/layout/components/BrandLogo'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import { cn } from 'cn'

/**
 * Shared Academy navigation bar linking Overview, Courses & Labs,
 * DSA Code Lab, New Blank Lab, and 3D Architecture Lab.
 */
export function AppTopNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { activeFile, completedLessonIds, isDark, toggleTheme } = useWorkspace()

  const totalLessons = STARTER_PROMPTS.length + DS_PROBLEMS.length
  const completedCount = completedLessonIds.length

  const navLinkClass = (isActive: boolean) =>
    cn(
      'relative inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all duration-200',
      isActive
        ? 'bg-primary/10 text-primary shadow-sm'
        : 'text-muted-foreground hover:bg-background/80 hover:text-foreground',
    )

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-border/80 bg-background/90 shadow-[0_1px_0_0_color-mix(in_oklab,var(--border)_45%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-3 px-4 md:px-8">
        {/* Academy Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-cyan-500/10 p-0.5 shadow-sm">
            <BrandLogo className="size-7" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-foreground">
              SysDSA Academy
            </span>
            <span className="mt-1 text-[10px] font-medium tracking-wide text-muted-foreground">
              Interactive Systems &amp; Algorithms
            </span>
          </div>
        </Link>

        {/* Primary Academy Navigation */}
        <nav
          aria-label="Academy navigation"
          className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/50 p-1"
        >
          <Link to="/" className={navLinkClass(pathname === '/')}>
            <GraduationCap className="size-3.5" />
            <span className="hidden sm:inline">Curriculum</span>
          </Link>
          <Link to="/samples" className={navLinkClass(pathname === '/samples')}>
            <BookOpen className="size-3.5" />
            <span className="hidden md:inline">Courses &amp; Labs</span>
            <span className="md:hidden">Labs</span>
          </Link>
          <Link to="/data-structures" className={navLinkClass(pathname === '/data-structures')}>
            <Code2 className="size-3.5" />
            <span className="hidden sm:inline">Code Lab</span>
            <span className="sm:hidden">Code</span>
          </Link>
          <Link to="/studio" className={navLinkClass(pathname.startsWith('/studio'))}>
            <Box className="size-3.5" />
            <span className="hidden lg:inline max-w-36 truncate">{activeFile.name}</span>
            <span className="lg:hidden">3D Lab</span>
          </Link>
        </nav>

        {/* Right Progress & Quick Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/samples" className="hidden xl:inline-flex">
            <Badge
              variant="outline"
              className="h-7 gap-1.5 px-2.5 font-mono text-[10.5px] transition-colors hover:bg-muted"
            >
              <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
              <span>
                {completedCount}/{totalLessons} done
              </span>
            </Badge>
          </Link>
          <Link to="/new" className="hidden sm:inline-flex">
            <Button
              type="button"
              size="sm"
              variant={pathname === '/new' ? 'secondary' : 'outline'}
              className="h-8 gap-1.5 text-xs"
            >
              <Plus className="size-3.5" />
              <span>New Sandbox</span>
            </Button>
          </Link>
          <Link to="/studio">
            <Button type="button" size="sm" className="h-8 gap-1.5 text-xs">
              <span className="hidden sm:inline">3D Studio</span>
              <span className="sm:hidden">Studio</span>
              <ArrowUpRight className="size-3.5" />
            </Button>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  )
}
