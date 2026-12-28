import { useEffect, useRef } from "react";

export function PrismScene() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    if (element.getContext("webgl2", { alpha: true, antialias: true })) {
      Promise.all([
        import("./glassRenderer"),
        fetch("/images/symbol-black.svg").then((response) => response.text()),
      ]).then(([{ mountGlass }, svg]) => {
        const path = new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("path");
        if (!disposed && path) cleanup = mountGlass(element, path);
      }).catch(() => {
        // Keep the static symbol if the WebGL renderer or SVG cannot load.
      });
    }
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div className="optics" aria-hidden="true">
      <div className="incident-light" />
      <div className="spectral-light" />
      <div className="glass-fallback" />
      <canvas ref={canvas} />
    </div>
  );
}
