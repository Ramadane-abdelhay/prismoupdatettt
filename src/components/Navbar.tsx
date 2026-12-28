import { Link, useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { starPolygon } from "../lib/star";

const items = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/projects", label: "Projects" },
  { to: "/services", label: "Services" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [clip, setClip] = useState<string>();
  const [hovered, setHovered] = useState<number | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [themeAnimating, setThemeAnimating] = useState(false);
  const star = useRef<HTMLSpanElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const loc = useLocation();
  const current = items.findIndex(({ to }) =>
    to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(to),
  );
  const starAt = hovered ?? current;

  // Fold into a small pill on the way down, unfold on the way up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      if (y < 120) setCompact(false);
      else if (Math.abs(y - last) > 6) setCompact(y > last);
      else return;
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The menu grows out of the star in its button, and folds back into it.
  const setMenu = useCallback((next: boolean) => {
    const box = star.current?.getBoundingClientRect();
    if (box?.width) {
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const side = Math.max(window.innerWidth, window.innerHeight);
      const small = starPolygon(x, y, box.height / 2);
      const full = starPolygon(x, y, side * 3.6, 0.7);
      if (next) {
        setClip(small);
        // Let the small star paint once, so there is something to grow from.
        requestAnimationFrame(() => requestAnimationFrame(() => setClip(full)));
      } else {
        setClip(small);
      }
    }
    setOpen(next);
  }, []);

  useEffect(() => {
    setOpen(false);
    setCompact(false);
  }, [loc.pathname]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const behind = document.querySelectorAll<HTMLElement>("main, footer");
    const wide = window.matchMedia("(min-width: 1120px)");
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu(false);
      toggle.current?.focus();
    };
    const onWide = () => wide.matches && setOpen(false);
    root.style.overflow = "hidden";
    behind.forEach((el) => (el.inert = true));
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = "";
      behind.forEach((el) => (el.inert = false));
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open, setMenu]);

  useEffect(() => {
    const stored = window.localStorage.getItem("prismo-theme");
    const nextTheme = stored === "light" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("light", nextTheme === "light");
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setThemeAnimating(true);
    setTheme(nextTheme);
    window.localStorage.setItem("prismo-theme", nextTheme);
    document.documentElement.classList.toggle("light", nextTheme === "light");
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.setTimeout(() => setThemeAnimating(false), 980);
  };

  const themeSwitch = (
    <button
      type="button"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      aria-pressed={theme === "light"}
      onClick={toggleTheme}
      className="theme-switch relative grid h-10 w-[4.75rem] grid-cols-2 items-center rounded-full border border-white/15 bg-white/5 p-1 transition hover:bg-white/10"
    >
      <span
        aria-hidden="true"
        className={`theme-switch-thumb absolute top-1 h-8 w-8 rounded-full bg-foreground shadow-[0_10px_28px_rgba(0,0,0,0.28)] transition-transform duration-500 ${
          theme === "light" ? "translate-x-9" : "translate-x-0"
        }`}
      />
      <span
        className={`relative z-10 grid place-items-center transition ${theme === "dark" ? "text-background" : "text-foreground/55"}`}
      >
        <Moon size={15} />
      </span>
      <span
        className={`relative z-10 grid place-items-center transition ${theme === "light" ? "text-background" : "text-foreground/55"}`}
      >
        <Sun size={15} />
      </span>
    </button>
  );

  return (
    <>
      {themeAnimating && (
        <div className="theme-transition fixed inset-0 z-[95] grid place-items-center bg-background/75 backdrop-blur-sm">
          <img
            src="/images/symbol.svg"
            alt=""
            aria-hidden="true"
            className="theme-transition-symbol h-24 w-24 object-contain"
          />
        </div>
      )}
      <header
        className="n-root"
        data-scrolled={scrolled || undefined}
        data-compact={compact || undefined}
        data-open={open || undefined}
      >
        <div className="n-bar">
          <Link to="/" className="n-logo" onClick={() => open && setMenu(false)}>
            <img src="/images/logo.svg" alt="Prismo Lab" className="theme-brand-logo" />
          </Link>

          <nav className="n-links" aria-label="Main" onPointerLeave={() => setHovered(null)}>
            {starAt >= 0 && (
              <span
                aria-hidden="true"
                className="n-marker"
                style={{ transform: `translateX(${starAt * 100}%)` }}
              >
                <span className="star-mask" style={{ transform: `rotate(${starAt * 135}deg)` }} />
              </span>
            )}
            {items.map((it, index) => (
              <Link
                key={it.to}
                to={it.to}
                aria-current={index === current ? "page" : undefined}
                onPointerEnter={() => setHovered(index)}
              >
                {it.label}
              </Link>
            ))}
          </nav>

          <div className="n-actions">
            {themeSwitch}
            <Link to="/contact" className="n-cta">
              Start Vision
            </Link>
          </div>

          <span className="n-here" aria-hidden="true">
            <span className="star-mask" />
            {items[current]?.label ?? "Menu"}
          </span>

          <button
            ref={toggle}
            type="button"
            className="n-toggle"
            aria-expanded={open}
            aria-controls="star-menu"
            onClick={() => setMenu(!open)}
          >
            {open ? "Close" : "Menu"}
            <span ref={star} aria-hidden="true" className="n-toggle-star">
              <span className="star-mask" />
            </span>
          </button>
        </div>
      </header>

      <div
        id="star-menu"
        className="n-menu"
        inert={!open}
        data-open={open || undefined}
        style={{ clipPath: clip }}
      >
        <nav aria-label="Menu">
          {items.map((it, index) => (
            <Link
              key={it.to}
              to={it.to}
              aria-current={index === current ? "page" : undefined}
              onClick={() => setMenu(false)}
              style={{ transitionDelay: open ? `${480 + index * 50}ms` : "0ms" }}
            >
              {it.label}
              {index === current && <span aria-hidden="true" className="star-mask" />}
            </Link>
          ))}
        </nav>
        <div className="n-menu-end">
          <a href="mailto:hello@prismolab.studio">hello@prismolab.studio</a>
          {themeSwitch}
        </div>
      </div>
    </>
  );
}
