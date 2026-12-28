import { loadStarPath } from "../../lib/star";
import { createStage, type StageState } from "./stage";

// Keep in step with the media query in journey.css. Everyone else (reduced
// motion, phones held sideways) gets the same content as a normal page.
const LIVE =
  "(prefers-reduced-motion: no-preference) and (scripting: enabled) and (min-height: 480px)";

type Stage = NonNullable<ReturnType<typeof createStage>>;
type Section = { el: HTMLElement; top: number; run: number };

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Distance from the camera: fast on approach, slow in focus, fast going past.
const flight = (x: number, strength: number) => Math.exp((0.35 * x + 2.6 * x ** 3) * strength);

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

function place(el: HTMLElement, x: number, y: number, scale: number, opacity: number) {
  const hidden = opacity < 0.01;
  // Skip anything already hidden so only the few visible layers cost anything.
  if (hidden && el.dataset.hidden !== undefined) return;
  if (hidden) el.dataset.hidden = "";
  else delete el.dataset.hidden;
  el.style.opacity = hidden ? "0" : opacity.toFixed(3);
  el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${scale.toFixed(4)})`;
}

function activate(items: HTMLElement[], index: number) {
  items.forEach((item, i) => item.toggleAttribute("data-on", i === index));
}

function loadImages(scope: ParentNode) {
  scope.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((img) => {
    img.src = img.dataset.src!;
    img.removeAttribute("data-src");
  });
}

export function startJourney(root: HTMLElement) {
  const all = <T extends HTMLElement = HTMLElement>(selector: string) =>
    Array.from(root.querySelectorAll<T>(selector));
  const one = (selector: string) => root.querySelector<HTMLElement>(selector)!;

  const canvas = root.querySelector<HTMLCanvasElement>(".j-canvas")!;
  const query = matchMedia(LIVE);
  const coarse = matchMedia("(pointer: coarse)").matches;

  const names = ["hero", "inside", "worlds", "method", "services", "manifesto", "final"] as const;
  type Name = (typeof names)[number];
  const sections = Object.fromEntries(
    names.map((name) => [name, { el: one(`[data-act="${name}"]`), top: 0, run: 1 }]),
  ) as Record<Name, Section>;

  const heroCopy = all("[data-hero-copy]");
  const heroBox = one('[data-act="hero"] .optics');
  const finalBox = one('[data-act="final"] .optics');
  const finalCopy = one("[data-final-copy]");
  const beats = all("[data-beat]");
  const worlds = all("[data-world]");
  const captions = all("[data-caption]");
  const steps = all("[data-step]");
  const panels = all("[data-panel]");
  const inks = all("[data-ink]");
  const manifestoCopy = one("[data-manifesto-copy]");
  const rail = all<HTMLButtonElement>("[data-goto]");
  const meter = one("[data-meter]");
  const colors = worlds.map((el) => rgb(el.dataset.color!));

  let stage: Stage | null = null;
  let frame = 0;
  let last = 0;
  let time = 0;
  let scroll = window.scrollY;
  let vw = 1;
  let vh = 1;
  let total = 1;
  let heroStar = { x: 0, y: 0, size: 1 };
  let finalStar = { x: 0, y: 0, size: 1 };
  // Where the star lands: the gap between PRISMO and LAB in the footer logo.
  let landing = { x: 0, y: 0, size: 1 };
  const footerSlot = document.querySelector<HTMLElement>(".f-slot");
  const footerWorld = document.querySelector<HTMLElement>(".f-world");
  let deck = 1;
  let strip = 60;
  let nav = 72;
  let quality = 1;
  let slow = 0;
  let caption = -2;
  let step = -2;
  let chapter = -1;
  let drawn = false;
  let px = 0;
  let py = 0;
  let targetX = 0;
  let targetY = 0;
  let disposed = false;

  const progress = (name: Name) => (scroll - sections[name].top) / sections[name].run;
  const isLight = () => Number(document.documentElement.classList.contains("light"));

  function boxIn(box: HTMLElement) {
    const parent = box.closest<HTMLElement>(".j-stage")!.getBoundingClientRect();
    const rect = box.getBoundingClientRect();
    return {
      x: rect.left - parent.left + rect.width / 2,
      y: rect.top - parent.top + rect.height / 2,
      size: rect.width,
    };
  }

  function measure() {
    vw = document.documentElement.clientWidth;
    for (const name of names) {
      const section = sections[name];
      const rect = section.el.getBoundingClientRect();
      const pin = section.el.querySelector<HTMLElement>(".j-stage")!;
      section.top = rect.top + window.scrollY;
      section.run = Math.max(1, rect.height - pin.offsetHeight);
    }
    vh = sections.hero.el.querySelector<HTMLElement>(".j-stage")!.offsetHeight;
    deck = panels[0].parentElement!.offsetHeight;
    strip = parseFloat(getComputedStyle(panels[0].parentElement!).getPropertyValue("--strip"));
    nav = parseFloat(getComputedStyle(panels[0]).paddingTop);
    total = Math.max(1, sections.final.top + sections.final.run);
    heroStar = boxIn(heroBox);
    finalStar = boxIn(finalBox);
    const pinned = footerSlot?.closest(".f-stage")?.getBoundingClientRect();
    const slot = footerSlot?.getBoundingClientRect();
    if (pinned && slot) {
      landing = {
        x: slot.left - pinned.left + slot.width / 2,
        y: slot.top - pinned.top + slot.height / 2,
        size: slot.width / 0.851, // the shader draws the flat star at 85% of its box
      };
    }
    stage?.resize(quality);
    wake();
  }

  function idleAngle(): [number, number, number] {
    return [
      0.22 * Math.cos(0.82 * time) + py,
      -0.53 + 0.33 * Math.sin(0.65 * time) + px,
      0.09 * Math.sin(0.56 * time + 1),
    ];
  }

  function scene(): StageState | null {
    const hero = clamp(progress("hero"));
    const method = progress("method");
    const final = progress("final");
    const cx = vw / 2;
    const cy = vh / 2;
    const state: StageState = {
      time,
      light: isLight(),
      star: null,
      tunnel: null,
      particles: null,
    };

    // The star waits, faces you, then swallows the screen.
    if (hero < 1) {
      const dive = hero ** 1.7;
      const face = smooth(0, 0.6, hero);
      const size =
        heroStar.size * Math.exp(Math.log((Math.hypot(vw, vh) * 5) / heroStar.size) * dive);
      const idle = idleAngle();
      state.star = {
        x: mix(heroStar.x, cx, smooth(0, 0.55, hero)),
        y: mix(heroStar.y, cy, smooth(0, 0.55, hero)),
        size,
        alpha: 1 - 0.6 * smooth(0.12, 0.6, hero) - 0.4 * smooth(0.72, 0.98, hero),
        angle: [idle[0] * (1 - face), idle[1] * (1 - face), idle[2] * (1 - face) + hero * 1.1],
      };
      heroBox.style.setProperty("--turn", `${-idle[2]}rad`);
    }

    // The tunnel inside it, tinted by whichever world is closest.
    const leave = smooth(0, 0.12, method);
    if (hero > 0.04 && leave < 1) {
      const at = clamp(progress("worlds")) * (worlds.length + 0.3) - 0.75;
      const from = clamp(Math.floor(at), 0, worlds.length - 1);
      const to = clamp(from + 1, 0, worlds.length - 1);
      const blend = smooth(0.3, 0.7, at - Math.floor(at));
      const amount = smooth(-0.02, 0.08, progress("worlds")) * (1 - leave);
      const white: [number, number, number] = isLight() ? [0.55, 0.6, 0.95] : [0.5, 0.56, 0.95];
      state.tunnel = {
        x: cx + px * 60,
        y: cy + py * 60,
        travel: (scroll / vh) * 1.25 + time * 0.14,
        alpha: smooth(0.04, 0.3, hero) * (1 - leave),
        tint: white.map((v, i) => mix(v, mix(colors[from][i], colors[to][i], blend), amount)) as [
          number,
          number,
          number,
        ],
        tintAmount: amount,
        clear: smooth(0, 0.08, progress("inside")) * (1 - smooth(-0.06, 0.02, progress("worlds"))),
        masked: hero < 0.97,
      };
    }

    // Light leaving the tunnel becomes a signal, then a brand, then a world.
    if (method > 0 && method < 1.6) {
      const wide = vw >= 900;
      const at = clamp(method) * (steps.length + 0.2) - 1;
      const whole = Math.floor(clamp(at, 0, 4));
      state.particles = {
        x: wide ? mix(cx, vw * 0.69, smooth(0, 0.1, method)) : cx,
        y: wide ? cy : mix(cy, vh * 0.485, smooth(0, 0.1, method)),
        size: wide ? Math.min(vh * 0.78, vw * 0.46) : Math.min(vw * 0.82, vh * 0.36),
        phase: Math.min(4, whole + smooth(0.62, 1, clamp(at, 0, 4) - whole)),
        gather: smooth(0, 0.12, method),
        alpha: smooth(0, 0.05, method) * (1 - smooth(1.05, 1.5, method)),
      };
    }

    // The star comes home, then flies down to complete the logo in the footer.
    const fall = (scroll - total) / vh;
    if (final > -0.4 && fall < 1) {
      const arrive = smooth(-0.3, 0.75, final);
      const fly = smooth(0, 0.8, fall);
      // The logo is still scrolling into place: aim for where it is right now.
      const rising = Math.max(0, total + vh - window.scrollY);
      const face = 1 - smooth(0.3, 0.8, fall);
      const idle = idleAngle();
      state.star = {
        x: mix(finalStar.x, landing.x, fly),
        y: mix(finalStar.y, landing.y + rising, fly),
        size: Math.max(1, mix(finalStar.size, landing.size, fly) * arrive),
        alpha: arrive * (1 - smooth(0.88, 0.98, fall)),
        angle: [
          idle[0] * face,
          idle[1] * face - (1 - arrive) * 5 + fly * Math.PI * 2,
          idle[2] * face - (1 - arrive) * 2,
        ],
      };
      finalBox.style.setProperty("--turn", `${-idle[2]}rad`);
    }

    return state.star || state.tunnel || state.particles ? state : null;
  }

  function animateLayers() {
    const wide = vw >= 900;
    const hero = progress("hero");
    if (hero < 1.2) {
      heroCopy.forEach((el, i) => {
        const out = smooth(0.02 + i * 0.03, 0.26 + i * 0.03, hero);
        el.style.opacity = (1 - out).toFixed(3);
        el.style.transform = `translate3d(0,${(-out * 70 * (i % 2 ? -1 : 1)).toFixed(1)}px,0)`;
        el.style.pointerEvents = out > 0.6 ? "none" : "";
      });
      heroBox.style.setProperty("--beam", (1 - smooth(0.05, 0.4, hero)).toFixed(3));
    }

    // Lines of the story, floating up the tunnel and past you.
    const inside = clamp(progress("inside")) * (beats.length + 0.35) - 0.7;
    beats.forEach((el, i) => {
      const x = inside - i;
      const visible = smooth(-0.52, -0.28, x) * (1 - smooth(0.3, 0.48, x));
      const scale = flight(clamp(x, -0.7, 0.7), 1.7);
      place(el, 0, 0, scale, visible);
      if (visible > 0.01) el.style.setProperty("--lit", smooth(-0.3, 0.05, x).toFixed(3));
    });

    // Project worlds: three images each, at three depths.
    const at = clamp(progress("worlds")) * (worlds.length + 0.3) - 0.75;
    worlds.forEach((el, i) => {
      const x = at - i;
      // Fetch well ahead: the first worlds while the story is still being read.
      if (progress("inside") > 0 && x > -2.8 && x < 1.8) loadImages(el);
      const near = Math.abs(x) < 0.85;
      el.toggleAttribute("data-near", near);
      if (!near && el.dataset.idle !== undefined) return;
      el.toggleAttribute("data-idle", !near);
      const flip = i % 2 ? -1 : 1;
      const slots = wide
        ? [
            [0.13, -0.01, 0],
            [-0.18, -0.2, 0.09],
            [0.38, 0.2 * flip, 0.16],
          ]
        : [
            [0, -0.09, 0],
            [-0.31, -0.27, 0.1],
            [0.32, 0.12, 0.17],
          ];
      Array.from(el.children).forEach((card, n) => {
        const [sx, sy, ahead] = slots[n];
        const depth = clamp(x * (1 + ahead), -0.8, 0.8);
        const scale = flight(depth, 2.2);
        const visible = smooth(-0.62, -0.38, depth) * (1 - smooth(0.32, 0.5, depth));
        place(
          card as HTMLElement,
          sx * vw * scale + px * 40 * scale * (1 + ahead * 5),
          sy * vh * scale + py * 40 * scale,
          scale,
          visible,
        );
      });
    });
    const p = progress("worlds");
    const nextCaption = p > 0.035 && p < 0.985 ? clamp(Math.round(at), 0, worlds.length - 1) : -1;
    if (nextCaption !== caption) activate(captions, (caption = nextCaption));

    const m = progress("method");
    const nextStep =
      m > 0.05 && m < 1.3 ? clamp(Math.floor(m * (steps.length + 0.2)), 0, steps.length - 1) : -1;
    if (nextStep !== step) {
      activate(steps, (step = nextStep));
      sections.method.el.toggleAttribute("data-on", step >= 0);
    }

    // The spectrum: every panel is full height and simply slides over the last.
    const s = progress("services");
    if (s > -1 && s < 1.5) {
      const open = clamp(s) * (panels.length - 0.35);
      panels.forEach((el, i) => {
        const arrived = i === 0 ? 1 : smooth(i - 0.55, i, open);
        const closed = deck - (panels.length - i) * strip;
        el.style.transform = `translate3d(0,${mix(closed, i === 0 ? 0 : nav + i * strip, arrived).toFixed(1)}px,0)`;
        el.style.setProperty("--spin", `${((open - i) * 60).toFixed(1)}deg`);
      });
    }

    // Three colors of light meet and become white.
    const ink = progress("manifesto");
    if (ink > -1 && ink < 1.5) {
      const apart = 1 - smooth(-0.35, 0.55, ink);
      inks.forEach((el, i) => {
        const turn = (i * Math.PI * 2) / 3 + apart * 1.6;
        const reach = apart * Math.min(vw * 0.2, 190);
        el.style.transform = `translate3d(${(Math.cos(turn) * reach).toFixed(1)}px,${(Math.sin(turn) * reach).toFixed(1)}px,0) rotate(${(apart * (i - 1) * 7).toFixed(2)}deg)`;
      });
      const shown = smooth(0.5, 0.75, ink);
      manifestoCopy.style.opacity = shown.toFixed(3);
      manifestoCopy.style.transform = `translate3d(0,${((1 - shown) * 40).toFixed(1)}px,0)`;
    }

    const final = progress("final");
    if (final > -1.5) {
      const shown = smooth(0.1, 0.7, final);
      const fall = (scroll - total) / vh;
      finalBox.style.setProperty(
        "--beam",
        (smooth(0.45, 0.95, final) * (1 - smooth(0, 0.22, fall))).toFixed(3),
      );
      // Leave the gap in the logo empty until the glass star arrives in it.
      if (stage && footerWorld) footerWorld.style.opacity = smooth(0.82, 0.9, fall).toFixed(3);
      finalCopy.style.opacity = shown.toFixed(3);
      finalCopy.style.transform = `translate3d(0,${((1 - shown) * 60).toFixed(1)}px,0)`;
    }

    meter.style.transform = `scaleX(${clamp(scroll / total).toFixed(4)})`;
    const middle = scroll + vh * 0.5;
    const nextChapter = names.reduce(
      (found, name, i) => (middle >= sections[name].top ? i : found),
      0,
    );
    if (nextChapter !== chapter) {
      chapter = nextChapter;
      rail.forEach((button, i) => {
        if (i === chapter) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      });
    }
  }

  function tick(now: number) {
    frame = 0;
    const gap = now - last;
    const dt = Math.min(0.05, gap / 1000);
    last = now;
    time += dt;
    const target = window.scrollY;
    scroll += (target - scroll) * (1 - Math.exp(-(coarse ? 14 : 9) * Math.min(0.25, gap / 1000)));
    const settled = Math.abs(target - scroll) < 0.3;
    if (settled) scroll = target;
    px += (targetX - px) * (1 - Math.exp(-4 * dt));
    py += (targetY - py) * (1 - Math.exp(-4 * dt));

    animateLayers();
    const state = stage && scene();
    if (state) {
      stage!.render(state);
      drawn = true;
      root.dataset.ready = "";
      // Drop resolution on devices that cannot keep up, rather than stutter.
      slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40 && quality > 0.55) {
        quality *= 0.8;
        slow = 0;
        stage!.resize(quality);
      }
    } else if (drawn) {
      stage?.clear();
      drawn = false;
    }
    // Sleep completely wherever nothing moves on its own.
    if (state || !settled) wake();
  }

  function wake() {
    if (!frame && !disposed && query.matches && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function still() {
    if (!stage) return;
    stage.resize(1);
    const box = heroBox.getBoundingClientRect();
    const area = canvas.getBoundingClientRect();
    stage.render({
      time: 0,
      light: isLight(),
      star: {
        x: box.left - area.left + box.width / 2,
        y: box.top - area.top + box.height / 2,
        size: box.width,
        alpha: 1,
        angle: [0.22, -0.53, 0.08],
      },
      tunnel: null,
      particles: null,
    });
    root.dataset.ready = "";
  }

  function refresh() {
    if (disposed) return;
    if (query.matches) {
      measure();
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    if (footerWorld) footerWorld.style.opacity = "";
    root.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
      el.style.transform = "";
      el.style.opacity = "";
    });
    all("[data-world] img").forEach((img) => img.setAttribute("loading", "lazy"));
    loadImages(root);
    still();
  }

  const onScroll = () => wake();
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    targetX = (e.clientX / innerWidth - 0.5) * 0.69;
    targetY = (e.clientY / innerHeight - 0.5) * 0.48;
  };
  const jump = (top: number) => window.scrollTo({ top, behavior: "smooth" });
  const onClick = (e: MouseEvent) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-goto]");
    if (!button) return;
    const section = sections[button.dataset.goto as Name];
    jump(section.top + (button.dataset.goto === "hero" ? 0 : section.run * 0.12));
  };
  // Tabbing to a link that is still far down the tunnel flies you to it.
  const onFocus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    if (!query.matches || !el.matches(":focus-visible")) return;
    const captionAt = captions.findIndex((item) => item.contains(el));
    const beatAt = beats.findIndex((item) => item.contains(el));
    if (captionAt >= 0) {
      const { top, run } = sections.worlds;
      jump(top + ((captionAt + 0.75) / (worlds.length + 0.3)) * run);
    } else if (beatAt >= 0) {
      const { top, run } = sections.inside;
      jump(top + ((beatAt + 0.7) / (beats.length + 0.35)) * run);
    } else if (finalCopy.contains(el)) {
      jump(total);
    }
  };

  const theme = new MutationObserver(() => (query.matches ? wake() : still()));
  const size = new ResizeObserver(refresh);

  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  size.observe(root);
  size.observe(canvas);
  size.observe(panels[0].parentElement!);
  query.addEventListener("change", refresh);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onScroll);
  root.addEventListener("click", onClick);
  root.addEventListener("focusin", onFocus);

  loadStarPath()
    .then((path) => {
      if (disposed || !path) return;
      stage = createStage(canvas, path, coarse || innerWidth < 768);
      refresh();
    })
    .catch((error) => {
      // The CSS star and all content still work without WebGL.
      console.warn("3D stage unavailable", error);
    });

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    if (footerWorld) footerWorld.style.opacity = "";
    theme.disconnect();
    size.disconnect();
    query.removeEventListener("change", refresh);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onScroll);
    root.removeEventListener("click", onClick);
    root.removeEventListener("focusin", onFocus);
  };
}
