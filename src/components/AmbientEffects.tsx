import type { CSSProperties } from "react";
import { useMemo } from "react";
import type { ClickHeart } from "../types";

interface PetalLayerProps {
  count?: number;
  variant?: "sakura" | "rose" | "mixed";
  className?: string;
}

export function FallingPetals({
  count = 24,
  variant = "mixed",
  className = "",
}: PetalLayerProps) {
  const petals = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 17 + 31) % 233280) / 233280;
      const r4 = ((seed * 29 + 7) % 233280) / 233280;

      const isRose =
        variant === "rose" || (variant === "mixed" && i % 3 === 0);

      return {
        id: i,
        left: `${(r1 * 100).toFixed(2)}%`,
        size: isRose ? 12 + r2 * 11 : 9 + r2 * 9,
        dur: `${(8.5 + r3 * 8).toFixed(2)}s`,
        delay: `${(-r4 * 14).toFixed(2)}s`,
        sway: `${((r2 - 0.5) * 180).toFixed(0)}px`,
        rot: `${(220 + r3 * 460).toFixed(0)}deg`,
        color: isRose
          ? i % 2 === 0
            ? "#C23B5A"
            : "#D95674"
          : i % 2 === 0
            ? "#F8CBD7"
            : "#FDE7EE",
      };
    });
  }, [count, variant]);

  return (
    <div
      className={`pointer-events-none fixed inset-0 overflow-hidden z-20 ${className}`}
      aria-hidden="true"
    >
      {petals.map((p) => (
        <span
          key={p.id}
          className="animate-petal absolute -top-6 block"
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size * 0.72}px`,
              background: `radial-gradient(circle at 35% 35%, #fff5f8 0%, ${p.color} 55%, ${p.color} 100%)`,
              borderRadius: "68% 32% 66% 34% / 58% 42% 58% 42%",
              boxShadow: "0 2px 6px rgba(143, 34, 61, 0.14)",
              "--dur": p.dur,
              "--delay": p.delay,
              "--sway-x": p.sway,
              "--rot": p.rot,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

interface StarsProps {
  count?: number;
}

export function TwinklingStars({ count = 28 }: StarsProps) {
  const stars = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 4211 + 19303) % 104729;
      const r1 = seed / 104729;
      const r2 = ((seed * 11 + 7) % 104729) / 104729;
      const r3 = ((seed * 23 + 3) % 104729) / 104729;
      return {
        id: i,
        left: `${(r1 * 100).toFixed(2)}%`,
        top: `${(r2 * 78).toFixed(2)}%`,
        size: 2 + r3 * 3.5,
        dur: `${(2.2 + r1 * 3.2).toFixed(2)}s`,
        delay: `${(r2 * 4).toFixed(2)}s`,
      };
    });
  }, [count]);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-10"
      aria-hidden="true"
    >
      {stars.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle absolute rounded-full bg-[#FFEBC2]"
          style={
            {
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              boxShadow: "0 0 8px rgba(255, 226, 160, 0.85)",
              "--sdur": s.dur,
              "--sdelay": s.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function ClickHeartBurst({ hearts }: { hearts: ClickHeart[] }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-50"
      aria-hidden="true"
    >
      {hearts.map((h) => (
        <span
          key={h.id}
          className="animate-click-heart fixed"
          style={
            {
              left: h.x,
              top: h.y,
              width: h.size,
              height: h.size,
              "--hx": `${h.dx}px`,
              "--hr": `${h.rot}deg`,
            } as CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-sm" fill={h.color}>
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </span>
      ))}
    </div>
  );
}
