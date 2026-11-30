"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { EASE_RESPIRO } from "@/lib/breath";

/**
 * Confeti de papel: tiras finas, pétalos y puntos en la paleta de la
 * marca, que caen una sola vez (≈2.6 s) y se desvanecen. Sin librerías,
 * sin bucles infinitos; con prefers-reduced-motion no se monta.
 */

const COLORES = [
  { fill: "var(--color-crema)", ring: "color-mix(in srgb, var(--color-tierra) 22%, transparent)" },
  { fill: "var(--color-lima)", ring: "transparent" },
  { fill: "var(--color-salvia-doc)", ring: "transparent" },
  { fill: "var(--color-tierra)", ring: "transparent" },
  { fill: "color-mix(in srgb, var(--color-bosque) 70%, var(--color-papel))", ring: "transparent" },
] as const;

type Pieza = {
  x: number;
  drift: number;
  fall: number;
  rotate: number;
  delay: number;
  duration: number;
  shape: "tira" | "petalo" | "punto";
  size: number;
  color: (typeof COLORES)[number];
};

/** Pseudoaleatorio determinista: mismo confeti en cada render, sin Math.random en el render. */
function semilla(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function piezas(total: number): Pieza[] {
  return Array.from({ length: total }, (_, i) => {
    const r = (k: number) => semilla(i * 7 + k);
    const shape = r(1) < 0.5 ? "tira" : r(1) < 0.8 ? "petalo" : "punto";
    return {
      x: 4 + r(2) * 92,
      drift: (r(3) - 0.5) * 90,
      fall: 55 + r(4) * 35,
      rotate: (r(5) - 0.5) * 540,
      delay: r(6) * 0.45,
      duration: 2 + r(7) * 0.7,
      shape,
      size: shape === "punto" ? 5 + r(8) * 3 : 8 + r(8) * 7,
      color: COLORES[Math.floor(r(9) * COLORES.length)],
    };
  });
}

export function Confeti({ total = 34 }: { total?: number }) {
  const reduce = useReducedMotion();
  const lista = useMemo(() => piezas(total), [total]);
  if (reduce) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {lista.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block"
          style={{
            left: `${p.x}%`,
            width: p.shape === "tira" ? 3 : p.size,
            height: p.shape === "tira" ? p.size * 1.6 : p.shape === "petalo" ? p.size * 0.62 : p.size,
            background: p.color.fill,
            boxShadow: `0 0 0 1px ${p.color.ring}`,
            borderRadius: p.shape === "punto" ? "999px" : p.shape === "petalo" ? "70% 30% 70% 30%" : "2px",
          }}
          initial={{ y: "-6vh", x: 0, rotate: 0, opacity: 0 }}
          animate={{ y: `${p.fall}vh`, x: [0, p.drift * 0.6, p.drift], rotate: p.rotate, opacity: [0, 1, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: EASE_RESPIRO, opacity: { times: [0, 0.12, 0.7, 1], duration: p.duration, delay: p.delay } }}
        />
      ))}
    </div>
  );
}
