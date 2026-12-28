import { loadStarPath, sampleOutline, type Point } from "../lib/star";

// Keep in step with the media query in footer.css.
const LIVE =
  "(prefers-reduced-motion: no-preference) and (scripting: enabled) and (min-height: 480px)";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Grows the star between PRISMO and LAB until it becomes the footer. */
export function startFooterReveal(footer: HTMLElement) {
  const one = (selector: string) => footer.querySelector<HTMLElement>(selector)!;
  const stage = one(".f-stage");
  const run = one(".f-run");
  const slot = one(".f-slot");
  const left = one(".f-prismo");
  const right = one(".f-lab");
  const world = one(".f-world");
  const flash = one(".f-flash");
  const rows = Array.from(footer.querySelectorAll<HTMLElement>(".f-row"));
  const query = matchMedia(LIVE);

  let outline: Point[] = [];
  let frame = 0;
  let last = 0;
  let near = false;
  let disposed = false;
  let current = -1;
  let start = { x: 0, y: 0, r: 1 };
  let width = 1;
  let height = 1;

  function measure() {
    const box = stage.getBoundingClientRect();
    const star = slot.getBoundingClientRect();
    width = box.width;
    height = box.height;
    start = {
      x: star.left - box.left + star.width / 2,
      y: star.top - box.top + star.height / 2,
      r: star.width / 2,
    };
    current = -1;
    wake();
  }

  function draw(p: number) {
    // Wake up, hesitate, then open faster and faster.
    const open = clamp((p - 0.06) / 0.86);
    const grow = 0.6 * open + 0.4 * open ** 2;
    const full = Math.hypot(width, height) * 1.5;
    const r = start.r * Math.exp(Math.log(full / start.r) * grow);
    const center = smooth(0, 0.5, open);
    const x = mix(start.x, width / 2, center);
    const y = mix(start.y, height / 2, center);

    if (open >= 1) {
      world.style.clipPath = "none";
    } else {
      const turn = open * 1.9;
      const c = Math.cos(turn) * r;
      const s = Math.sin(turn) * r;
      let shape = "";
      for (const [px, py] of outline) {
        shape += `${shape ? "L" : "M"}${(x + px * c + py * s).toFixed(1)} ${(y + px * s - py * c).toFixed(1)}`;
      }
      world.style.clipPath = `path("${shape}Z")`;
    }

    // The growing star pushes both words out of its way.
    const apart = Math.min(width, (r - start.r) * 0.95);
    left.style.transform = `translate3d(${(x - start.x - apart).toFixed(1)}px,0,0)`;
    right.style.transform = `translate3d(${(x - start.x + apart).toFixed(1)}px,0,0)`;
    flash.style.opacity = (1 - smooth(0.02, 0.3, open)).toFixed(3);
    rows.forEach((row, i) => {
      const travel = (p - 0.4) * width * 0.42 * (i % 2 ? 1 : -1);
      row.style.transform = `translate3d(calc(-50% + ${travel.toFixed(1)}px),0,0)`;
      row.style.opacity = (1 - 0.72 * smooth(1, 1.45, p)).toFixed(3);
    });
  }

  function tick(now: number) {
    frame = 0;
    const gap = Math.min(0.25, (now - last) / 1000);
    last = now;
    const travel = Math.max(1, run.offsetHeight - innerHeight);
    const target = Math.min(2, Math.max(0, -footer.getBoundingClientRect().top / travel));
    const next = current < 0 ? target : mix(current, target, 1 - Math.exp(-12 * gap));
    const settled = Math.abs(target - next) < 0.0005;
    const value = settled ? target : next;
    if (value !== current) draw((current = value));
    if (!settled) wake();
  }

  function wake() {
    if (!frame && near && !disposed && query.matches && outline.length) {
      frame = requestAnimationFrame(tick);
    }
  }

  function refresh() {
    if (query.matches) {
      measure();
      return;
    }
    world.style.clipPath = "";
    rows.forEach((row) => row.removeAttribute("style"));
  }

  const watcher = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      wake();
    },
    { rootMargin: "30% 0px" },
  );
  const size = new ResizeObserver(refresh);
  watcher.observe(footer);
  size.observe(stage);
  query.addEventListener("change", refresh);
  window.addEventListener("scroll", wake, { passive: true });

  loadStarPath()
    .then((path) => {
      if (!path || disposed) return;
      outline = sampleOutline(path, 200);
      refresh();
    })
    .catch(() => {
      // Without the star the footer simply shows, fully open.
      world.style.clipPath = "none";
    });

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    watcher.disconnect();
    size.disconnect();
    query.removeEventListener("change", refresh);
    window.removeEventListener("scroll", wake);
  };
}
