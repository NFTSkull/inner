"use client";

import { useEffect } from "react";

/**
 * Las rutas de encuesta nunca deben convivir con rastreo publicitario.
 * El bootstrap del pixel ya se salta /encuestas en carga directa; si se
 * llegó aquí por navegación client-side desde otra página (pixel ya
 * cargado), forzamos una carga completa para que el documento nuevo
 * arranque sin él. sessionStorage sobrevive, así que no se pierde nada.
 */
export function SinRastreo() {
  useEffect(() => {
    if ("oaiq" in window) window.location.reload();
  }, []);
  return null;
}
