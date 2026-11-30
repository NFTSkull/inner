import "server-only";

/**
 * Freno de abuso en memoria: ventana deslizante por clave.
 * En serverless cada instancia lleva su propia cuenta, así que es
 * best-effort; la defensa definitiva es la idempotencia por id y la
 * validación en la base. No guarda IPs más allá de la ventana.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 12;
const hits = new Map<string, number[]>();

export function allowRequest(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter(t => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some(t => now - t < WINDOW_MS)) hits.delete(k);
  }
  return true;
}
