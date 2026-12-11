import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Layers3,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AcademyFooter } from "@/features/layout/components/AcademyFooter";
import { AppTopNav } from "@/features/layout/components/AppTopNav";
import { getArchitectureArtwork } from "@/features/layout/components/architectureArtwork";
import { useWorkspace } from "@/features/system-design/workspace/WorkspaceContext";
import { useSamplePreviewsQuery } from "@/features/system-design/workspace/queries/useWorkspaceQueries";
import { cn } from "cn";

export function LandingPage() {
  const { data: sampleEntries = [] } = useSamplePreviewsQuery("mid");
  const { createSampleAndOpen, openArchitectInStudio } = useWorkspace();

  const featuredEntries = useMemo(
    () =>
      ["news-feed", "aws-k8s", "video-streaming"].map((id) =>
        sampleEntries.find((entry) => entry.starter.id === id),
      ),
    [sampleEntries],
  );

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />
      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-14 px-4 py-8 md:px-8 md:py-12">
          <section className="academy-hero relative isolate grid gap-8 overflow-hidden p-6 sm:p-9 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-12 lg:p-12 rounded-2xl">
            <div className="pointer-events-none absolute -top-32 -right-20 -z-10 size-96 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative z-10 space-y-6">
              <Badge
                variant="outline"
                className="gap-1.5 border-emerald-500/25 bg-emerald-500/[0.06] text-[10px]"
              >
                <Sparkles className="size-3 text-emerald-600 dark:text-emerald-400" />
                Interactive system design studio
              </Badge>
              <div className="space-y-4">
                <h1 className="academy-title max-w-2xl font-heading text-foreground">
                  See how your architecture works—before you ship it.
                </h1>
                <p className="academy-copy max-w-xl text-muted-foreground">
                  Design systems on a visual canvas, send requests and messages
                  through them, and explore the trade-offs behind every
                  component.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/dashboard"
                  className={cn(buttonVariants({ className: "gap-2" }))}
                >
                  Explore the dashboard
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/new"
                  className={cn(
                    buttonVariants({ variant: "outline", className: "gap-2" }),
                  )}
                >
                  Start with a blank notebook
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={openArchitectInStudio}
                >
                  <Sparkles className="mr-1.5 size-3.5" aria-hidden="true" />
                  Design with AI
                </Button>
              </div>
              <div className="grid max-w-lg grid-cols-3 gap-3 border-t border-border/70 pt-5">
                <div className="flex items-center gap-2">
                  <Layers3 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    Real architecture patterns
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquareText className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    Live request simulation
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Activity className="size-4 shrink-0 text-violet-600 dark:text-violet-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    Explore in 2D and 3D
                  </span>
                </div>
              </div>
            </div>

            <div className="relative min-w-0 overflow-hidden bg-slate-950 shadow-2xl shadow-slate-950/20">
              <img
                src="/images/studio-workspace.svg"
                alt="System Design Studio canvas showing a real-time messaging architecture and live request simulation"
                className="block h-auto w-full"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-card/95 px-4 py-3 backdrop-blur sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    Model it. Run it. Understand it.
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    Live request simulation on a real architecture canvas.
                  </p>
                </div>
                <Link
                  to="/studio"
                  className={cn(
                    buttonVariants({
                      size: "sm",
                      className: "shrink-0 gap-1.5",
                    }),
                  )}
                >
                  Open Studio
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="landing-examples-title"
            className="space-y-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Built for practical learning
                </p>
                <h2
                  id="landing-examples-title"
                  className="academy-section-title font-heading text-foreground"
                >
                  Explore real-world system blueprints
                </h2>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                See all architectures
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {featuredEntries.map((entry) => {
                if (!entry?.preview) return null;
                const { starter } = entry;
                return (
                  <Card
                    key={starter.id}
                    className="academy-hover-card h-full overflow-hidden p-0"
                  >
                    <img
                      src={getArchitectureArtwork(starter.category)}
                      alt={`${starter.category} architecture illustration`}
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover"
                    />
                    <CardHeader className="gap-2 pb-2">
                      <Badge variant="secondary" className="w-fit text-[10px]">
                        {starter.category}
                      </Badge>
                      <CardTitle className="text-sm">{starter.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-4 pb-4">
                      <p className="line-clamp-2 min-h-9 text-xs leading-relaxed text-muted-foreground">
                        {starter.tagline}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-auto w-full"
                        onClick={() =>
                          createSampleAndOpen(
                            starter.id,
                            "mid",
                            starter.defaultRps,
                          )
                        }
                      >
                        Open interactive blueprint
                        <ArrowRight
                          className="ml-1 size-3.5"
                          aria-hidden="true"
                        />
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          <section className="grid gap-4 rounded-2xl border border-border/80 bg-card/45 p-5 sm:grid-cols-3 sm:p-7">
            <div>
              <p className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                Model
              </p>
              <p className="mt-2 text-sm font-semibold">
                Build on a visual canvas
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Connect services, databases, queues, and infrastructure in your
                own architecture.
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                Simulate
              </p>
              <p className="mt-2 text-sm font-semibold">
                Follow the flow end to end
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Inspect HTTP requests, chat messages, events, caching, and
                tenant isolation.
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                Learn
              </p>
              <p className="mt-2 text-sm font-semibold">
                Understand the trade-offs
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Tune modules and explore how design choices affect the full
                system.
              </p>
            </div>
          </section>
        </div>
      </main>
      <AcademyFooter />
    </div>
  );
}
