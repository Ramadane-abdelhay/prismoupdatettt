import { ProjectLink } from "../components/ProjectLink";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Reveal } from "../components/Reveal";
import { ArrowUpRight } from "lucide-react";
import { projects } from "../lib/projects";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects | Prismo Lab" },
      { name: "description", content: "Selected brand identity, campaign, and visual direction work by Prismo Lab." },
      { property: "og:title", content: "Projects | Prismo Lab" },
      { property: "og:description", content: "Selected work by Prismo Lab." },
    ],
  }),
  component: Projects,
});

function Projects() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (pathname !== "/projects" && pathname !== "/projects/") {
    return <Outlet />;
  }

  return (
    <>
      <section className="pt-44 pb-16 px-6">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Exhibition</p>
          <Reveal as="h1" className="mt-6 font-display text-[14vw] md:text-[10rem] leading-[0.85] tracking-tighter">
            Selected<br />
            <span className="text-prism">works.</span>
          </Reveal>
        </div>
      </section>

      <section className="px-6 pb-32">
        <div className="mx-auto max-w-7xl grid md:grid-cols-2 gap-8 md:gap-12">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 2) * 0.1}>
              <ProjectLink project={p} />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="studio-cta relative overflow-hidden px-6 py-32">
        <div className="absolute inset-0 bg-aurora opacity-25" />
        <div className="relative mx-auto max-w-5xl text-center">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Your world next</p>
            <h2 className="mt-6 font-display text-5xl leading-[0.95] tracking-tighter md:text-8xl">
              Have a spark<br />
              <span className="text-prism">waiting for shape?</span>
            </h2>
            <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-foreground/75">
              Bring the idea, product, or brand. Prismo will help shape a clear identity around it.
            </p>
            <Link
              to="/contact"
              className="mt-12 inline-flex items-center gap-3 rounded-full bg-foreground px-8 py-4 text-sm uppercase tracking-[0.25em] text-background transition hover:shadow-prism"
            >
              Start Your Vision <ArrowUpRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
