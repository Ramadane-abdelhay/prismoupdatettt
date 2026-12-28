import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { featuredProjects } from "../lib/projects";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Prismo Lab | Turn Ideas Into Vision" },
      {
        name: "description",
        content:
          "Creative studio by Hamza Elmanssouri for brand identity, art direction, and digital presence.",
      },
      { property: "og:title", content: "Prismo Lab | Turn Ideas Into Vision" },
      {
        property: "og:description",
        content: "Brand identity, art direction, and digital presence by Prismo Lab.",
      },
    ],
  }),
  component: Home,
});

// Light, pre-sized images for the tunnel: /images/story/<image>-1.webp (640x800)
// plus -2 and -3 (384x480). A project without an entry here is left out of it.
const worldLook: Record<string, { image: string; color: string }> = {
  "project-1": { image: "erene", color: "#c9a878" },
  "project-2": { image: "yallah", color: "#3fa6b5" },
  "layers-coffe-shop": { image: "layers", color: "#d8432f" },
  maghrebwaves: { image: "maghreb", color: "#2b8fd0" },
  "orea-coastal-parfum": { image: "orea", color: "#e8932e" },
  plantino: { image: "plantino", color: "#4fa352" },
};
const worlds = featuredProjects.flatMap((project) => {
  const look = worldLook[project.slug];
  return look ? [{ ...project, ...look }] : [];
});

const pairs = [
  ["Logo", "Signal"],
  ["Product", "World"],
  ["Style", "Meaning"],
];

const method = [
  { t: "The Signal", d: "The first feeling behind the idea." },
  { t: "The Meaning", d: "The story, audience, message, and reason people should care." },
  { t: "The Symbol", d: "The logo, mark, typography, colors, and visual language." },
  { t: "The System", d: "The layouts, content rules, social style, and brand consistency." },
  {
    t: "The World",
    d: "The full atmosphere across website, social media, packaging, campaigns, and digital presence.",
  },
];

const services = [
  {
    t: "Brand Strategy",
    c: "#6fd7ff",
    d: "Positioning, audience, message, personality, and creative angle.",
  },
  { t: "Visual Identity", c: "#91f27c", d: "Logo, symbol, typography, colors, and visual system." },
  {
    t: "Storytelling",
    c: "#ffe66b",
    d: "Brand story, launch concept, content ideas, and narrative direction.",
  },
  {
    t: "Art Direction",
    c: "#ffb04d",
    d: "Mood, references, composition, texture, and visual atmosphere.",
  },
  {
    t: "Digital Experience",
    c: "#ff7dbd",
    d: "Website direction, landing pages, portfolio systems, and digital presence.",
  },
  {
    t: "Social Identity",
    c: "#ab90ff",
    d: "Instagram, Pinterest, carousel systems, launch posts, and content style.",
  },
];

const chapters = [
  ["hero", "The Star"],
  ["inside", "Prismo"],
  ["worlds", "The Worlds"],
  ["method", "The Refraction"],
  ["services", "The Lab"],
  ["manifesto", "Manifesto"],
  ["final", "Your Vision"],
];

const vars = (values: Record<string, string>) => values as CSSProperties;

function Optics() {
  return (
    <div className="optics" aria-hidden="true">
      <div className="incident-light" />
      <div className="spectral-light" />
      <div className="glass-fallback" />
    </div>
  );
}

function Home() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import("../components/journey/engine").then(({ startJourney }) => {
      if (!left && root.current) stop = startJourney(root.current);
    });
    return () => {
      left = true;
      stop?.();
    };
  }, []);

  return (
    <div ref={root} className="journey">
      <canvas className="j-canvas" aria-hidden="true" />

      <nav className="j-rail" aria-label="Page chapters">
        {chapters.map(([id, label]) => (
          <button key={id} type="button" data-goto={id}>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="j-meter" data-meter aria-hidden="true" />

      {/* 1. THE STAR */}
      <section className="j-act" data-act="hero">
        <div className="j-stage j-hero">
          <h1 className="sr-only">Prismo Lab</h1>
          <p data-hero-copy className="text-xs uppercase tracking-[0.4em] text-muted-foreground">
            Creative Lab
          </p>
          <Optics />
          <div className="j-hero-copy">
            <p data-hero-copy className="j-lede">
              <span className="j-label">Seen by Prismo. Shaped in the Lab.</span>
              Prismo Lab is a creative identity lab guided by a way of seeing. We take raw ideas,
              hidden feelings, and unfinished visions, then shape them into strategy, stories, and
              atmosphere.
            </p>
            <div data-hero-copy className="j-actions">
              <Link to="/projects" className="j-button j-button-solid">
                View Worlds <ArrowUpRight size={14} aria-hidden />
              </Link>
              <Link to="/contact" className="j-button">
                Enter the Lab
              </Link>
            </div>
          </div>
          <div data-hero-copy className="j-cue" aria-hidden="true">
            Follow his vision
            <i />
          </div>
        </div>
      </section>

      {/* 2. INSIDE THE STAR */}
      <section className="j-act j-joined" data-act="inside">
        <div className="j-stage j-inside">
          <div className="j-beat" data-beat>
            <h2 className="j-huge">
              Who is <em className="text-prism">Prismo?</em>
            </h2>
          </div>
          <div className="j-beat" data-beat>
            <p className="j-big">Prismo is the eye behind the idea.</p>
            <p className="j-small">A character, a philosophy, and a way of seeing.</p>
          </div>
          <div className="j-beat" data-beat>
            <p className="j-small">He sees what others miss:</p>
            <p className="j-big j-scatter">
              <span>the hidden feeling,</span>
              <span>the strange detail,</span>
              <span>the symbol waiting inside the idea.</span>
            </p>
          </div>
          <div className="j-beat" data-beat>
            <div className="j-pairs">
              {pairs.map(([from, to]) => (
                <div key={from} className="refraction-row">
                  <span>{from}</span>
                  <div className="refraction-path" aria-hidden="true">
                    <div className="refraction-in" />
                    <img src="/images/symbol.svg" alt="" className="refraction-symbol" />
                    <div className="refraction-out" />
                  </div>
                  <span className="text-right">{to}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="j-beat" data-beat>
            <p className="j-big">Prismo Lab is where that vision becomes real.</p>
            <Link to="/about" className="j-link">
              Discover the Lab <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. THE WORLDS */}
      <section
        className="j-act j-joined"
        data-act="worlds"
        style={vars({ "--count": String(worlds.length) })}
      >
        <div className="j-stage j-worlds">
          <h2 className="j-worlds-title">
            <span className="j-label">The Worlds</span>
            Selected work from inside the lab.
          </h2>
          {worlds.map((world, i) => (
            <div
              key={world.slug}
              className="j-world"
              data-world
              data-color={world.color}
              style={vars({
                zIndex: String(worlds.length - i),
                "--i": String(i),
                "--tint": world.color,
              })}
            >
              {[1, 2, 3].map((n) => (
                <Link
                  key={n}
                  to="/projects/$slug"
                  params={{ slug: world.slug }}
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`j-card j-card-${n}`}
                >
                  <img
                    data-src={`/images/story/${world.image}-${n}.webp`}
                    alt=""
                    width={n === 1 ? 640 : 384}
                    height={n === 1 ? 800 : 480}
                    decoding="async"
                  />
                </Link>
              ))}
            </div>
          ))}
          <ol className="j-captions">
            {worlds.map((world, i) => (
              <li
                key={world.slug}
                data-caption
                style={vars({ "--i": String(i), "--tint": world.color })}
              >
                <span className="j-count">
                  {world.n} <i /> {String(worlds.length).padStart(2, "0")}
                </span>
                <h3>
                  <Link to="/projects/$slug" params={{ slug: world.slug }}>
                    {world.title}
                  </Link>
                </h3>
                <p>{world.category}</p>
                {i === worlds.length - 1 && (
                  <Link to="/projects" className="j-link">
                    View all worlds <ArrowRight size={14} aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. THE REFRACTION */}
      <section className="j-act j-joined" data-act="method">
        <div className="j-stage j-method">
          <div className="j-method-head">
            <p className="j-label">The Refraction</p>
            <h2>How Prismo sees a brand.</h2>
          </div>
          <ol className="j-steps">
            <li data-step className="j-step-intro">
              <p>
                A brand does not begin with colors or fonts. It begins with a feeling, a tension, a
                memory, a dream, or a detail that refuses to disappear.
              </p>
            </li>
            {method.map((step, i) => (
              <li data-step key={step.t}>
                <span className="j-count">0{i + 1}</span>
                <h3>{step.t}</h3>
                <p>{step.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. THE SPECTRUM */}
      <div className="j-solid j-services-head">
        <p className="j-label">What the Lab Shapes</p>
        <h2>Prismo turns vision into identity systems.</h2>
      </div>
      <section className="j-act j-solid" data-act="services" aria-label="What the Lab shapes">
        <div className="j-stage j-deck">
          {services.map((service, i) => (
            <article key={service.t} data-panel style={vars({ "--band": service.c })}>
              <header>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h3>{service.t}</h3>
              </header>
              <p>{service.d}</p>
              <i aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <div className="j-solid j-marquee" aria-hidden="true">
        <div className="home-marquee flex w-max whitespace-nowrap font-display text-xl uppercase tracking-[0.25em] text-foreground/80 md:text-3xl">
          {[0, 1].map((group) => (
            <div key={group} className="flex items-center gap-6 pr-6 md:gap-10 md:pr-10">
              {[
                "Strategy",
                "Stories",
                "Art Direction",
                "Identity Systems",
                "Social Presence",
                "Brand Worlds",
              ].map((item) => (
                <Fragment key={item}>
                  <span>{item}</span>
                  <img alt="" src="/images/symbol.svg" className="studio-mark h-5 w-5" />
                </Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 6. MANIFESTO */}
      <section className="j-act j-solid" data-act="manifesto">
        <div className="j-stage j-manifesto">
          <p className="j-label">The Prismo Manifesto</p>
          <div className="j-inks">
            <h2 data-ink>A brand should be seen before it is explained.</h2>
            <span data-ink aria-hidden="true">
              A brand should be seen before it is explained.
            </span>
            <span data-ink aria-hidden="true">
              A brand should be seen before it is explained.
            </span>
          </div>
          <div data-manifesto-copy className="j-manifesto-copy">
            <p>Prismo believes every brand carries a hidden shape.</p>
            <p>
              The work is to make that shape clear: a name, a mark, a rhythm, and a feeling people
              remember. A brand becomes powerful when people can recognize its feeling without
              needing everything explained.
            </p>
          </div>
        </div>
      </section>

      {/* 7. YOUR VISION */}
      <section className="j-act" data-act="final">
        <div className="j-stage j-final">
          <Optics />
          <div data-final-copy className="j-final-copy">
            <p className="j-label">Send the Signal</p>
            <h2>
              Let Prismo see what <span className="text-prism">your idea could become.</span>
            </h2>
            <p className="j-final-text">
              Bring the name, product, or early idea. Prismo Lab will help shape the strategy,
              identity, story, and visual direction around it.
            </p>
            <Link to="/contact" className="j-button j-button-solid">
              Start a Vision <ArrowUpRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
