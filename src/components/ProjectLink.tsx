import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "../lib/projects";

export function ProjectLink({ project, featured = false }: { project: Project; featured?: boolean }) {
  const Heading = featured ? "h3" : "h2";
  return (
    <Link
      to="/projects/$slug"
      params={{ slug: project.slug }}
      className="group relative block overflow-hidden rounded-3xl border border-white/10"
    >
      <div className={featured ? "aspect-[4/5]" : "aspect-[5/6]"}>
        <img
          src={project.main}
          alt={project.title}
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/10 to-background/25" />
      <div className="absolute inset-0 flex flex-col justify-between p-6 md:p-8">
        <span className="w-fit rounded-full bg-background/75 px-3 py-1 text-xs tracking-[0.25em] backdrop-blur-md">
          {project.n}
        </span>
        <div className="flex items-end justify-between gap-4">
          <Heading className={`font-display text-3xl tracking-tight ${featured ? "md:text-4xl" : "md:text-5xl"}`}>
            {project.title}
          </Heading>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-foreground/30 backdrop-blur-md transition group-hover:bg-foreground group-hover:text-background">
            <ArrowUpRight size={18} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
