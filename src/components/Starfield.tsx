import { useMemo } from "react";

// Use identical star positions in the server markup and the hydrated page.
function sample(index: number) {
  const value = Math.sin((index + 1) * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export function Starfield({ count = 80, className = "" }: { count?: number; className?: string }) {
  const stars = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        top: sample(i * 5 + 0) * 100,
        left: sample(i * 5 + 1) * 100,
        size: sample(i * 5 + 2) * 2 + 0.5,
        delay: sample(i * 5 + 3) * 5,
        duration: 3 + sample(i * 5 + 4) * 5,
      })),
    [count],
  );
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {stars.map((s) => (
        <span
          key={s.id}
          className="theme-star absolute rounded-full bg-white"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            opacity: 0.6,
            animation: `pulse-glow ${s.duration}s ease-in-out ${s.delay}s infinite`,
            boxShadow: "0 0 6px rgba(255,255,255,0.8)",
          }}
        />
      ))}
    </div>
  );
}
