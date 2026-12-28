import { Starfield } from "../components/Starfield";
import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "../components/Reveal";
import { SignalForm } from "../components/SignalForm";
import { ArrowUpRight, Mail, MapPin, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact | Prismo Lab" },
      {
        name: "description",
        content: "Contact Prismo Lab to start a brand identity, art direction, or digital project.",
      },
      { property: "og:title", content: "Contact | Prismo Lab" },
      { property: "og:description", content: "Start a project with Prismo Lab." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const contactLinks = [
    {
      label: "Email",
      value: "hello@prismolab.studio",
      href: "mailto:hello@prismolab.studio",
      Icon: Mail,
    },
    {
      label: "WhatsApp",
      value: "+212 616-751971",
      href: "https://wa.me/212616751971",
      Icon: MessageCircle,
    },
  ];
  const socialLinks = [
    { label: "Instagram", href: "https://www.instagram.com/prismo.lab/" },
    { label: "Pinterest", href: "https://www.pinterest.com/Prismolab/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/hamzaelmanssouri" },
  ];

  return (
    <section className="relative min-h-screen overflow-clip px-5 pb-32 pt-36 sm:px-6 md:pt-40">
      <div className="absolute inset-0 bg-aurora opacity-55" />
      <Starfield count={80} />
      <div className="relative mx-auto max-w-6xl">
        <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Contact</p>
        <Reveal
          as="h1"
          className="mt-6 font-display text-[14vw] md:text-[10rem] leading-[0.85] tracking-tighter"
        >
          Tell me
          <br />
          your <span className="italic font-light text-prism">vision.</span>
        </Reveal>

        <Reveal delay={0.15} className="mt-14 md:mt-24">
          <SignalForm />
        </Reveal>

        <div className="mt-24 md:mt-36">
          <h2 className="mb-6 font-display text-2xl tracking-tight sm:text-3xl">
            Or reach me directly
          </h2>
          <Reveal className="grid min-w-0 items-start gap-4 md:grid-cols-3">
            <div className="grid min-w-0 content-start gap-4">
              {contactLinks.map(({ label, value, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={href.startsWith("http") ? "noreferrer" : undefined}
                  className="group flex min-w-0 items-center justify-between gap-4 glass rounded-3xl p-4 sm:p-5 transition hover:border-white/30 hover:bg-white/[0.06] sm:gap-5"
                >
                  <span className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 text-foreground sm:h-11 sm:w-11">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs uppercase tracking-[0.3em] text-muted-foreground">
                        {label}
                      </span>
                      <span className="mt-1 block break-words font-display text-base leading-tight sm:text-xl">
                        {value}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight
                    size={18}
                    className="shrink-0 text-muted-foreground transition group-hover:rotate-45 group-hover:text-foreground"
                  />
                </a>
              ))}
            </div>

            <div className="min-w-0 glass rounded-3xl p-4 sm:p-5">
              <p className="mb-3 flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                <MapPin size={15} />
                Location
              </p>
              <p className="font-display text-lg sm:text-xl">
                Morocco{" "}
                <img
                  src="/images/symbol.svg"
                  alt=""
                  className="studio-mark inline-block h-5 w-5 align-middle"
                />{" "}
                Worldwide
              </p>
            </div>

            <div className="min-w-0 glass rounded-3xl p-4 sm:p-5">
              <p className="mb-4 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Elsewhere
              </p>
              <div className="grid gap-3">
                {socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between border-b border-white/10 pb-3 text-lg transition last:border-b-0 last:pb-0 hover:text-prism"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight size={16} className="transition group-hover:rotate-45" />
                  </a>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
