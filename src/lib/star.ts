export type Point = [number, number];

/** The logo star as points around (0, 0), with its longest tips close to 1. */
export function sampleOutline(path: SVGPathElement, count: number): Point[] {
  const length = path.getTotalLength();
  return Array.from({ length: count }, (_, i) => {
    const p = path.getPointAtLength((i / count) * length);
    return [(p.x - 2500) / 1140, (2500 - p.y) / 1140];
  });
}

export async function loadStarPath() {
  const svg = await fetch("/images/symbol-black.svg").then((response) => response.text());
  return new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("path");
}

// The corners of the logo star, clockwise from the right-hand tip.
const QUARTER: Point[] = [
  [0.897, 0],
  [0.562, 0.222],
  [0.92, 0.885],
  [0.208, 0.524],
];
const CORNERS: Point[] = [
  ...QUARTER,
  [0, 1.085],
  ...QUARTER.slice(1)
    .reverse()
    .map(([x, y]): Point => [-x, y]),
  ...QUARTER.map(([x, y]): Point => [-x, -y]),
  [0, -1.085],
  ...QUARTER.slice(1)
    .reverse()
    .map(([x, y]): Point => [x, -y]),
];

/** The logo star as a CSS polygon, so the browser can animate between two of them. */
export function starPolygon(x: number, y: number, radius: number, turn = 0) {
  const c = Math.cos(turn) * radius;
  const s = Math.sin(turn) * radius;
  const points = CORNERS.map(
    ([px, py]) => `${(x + px * c - py * s).toFixed(1)}px ${(y + px * s + py * c).toFixed(1)}px`,
  );
  return `polygon(${points.join(",")})`;
}
