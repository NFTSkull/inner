import { otherText, selectedOptions, type Question } from "./schema";
import type { ResponseRow } from "./analytics";

/**
 * Celda CSV segura: siempre entre comillas, comillas duplicadas y
 * neutraliza fórmulas (=, +, -, @, tab, CR) con un apóstrofo para que
 * Excel/Sheets no ejecuten contenido escrito por participantes.
 */
export function csvCell(value: unknown): string {
  let s = value === undefined || value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function responsesToCsv(questions: Question[], responses: ResponseRow[]): string {
  const header = ["respuesta_id", "fecha_envio_utc"];
  for (const q of questions) {
    header.push(`${q.id} · ${q.label}`);
    if (q.otherOption) header.push(`${q.id} · Otro (texto)`);
  }
  const rows = responses.map(r => {
    const cells: unknown[] = [r.id, r.submitted_at];
    for (const q of questions) {
      const v = r.answers?.[q.id];
      if (q.type === "choice" || q.type === "multi") cells.push(selectedOptions(v).join(" | "));
      else cells.push(v ?? "");
      if (q.otherOption) cells.push(otherText(v) ?? "");
    }
    return cells.map(csvCell).join(",");
  });
  // BOM para que Excel abra acentos y emoji correctamente.
  return "﻿" + [header.map(csvCell).join(","), ...rows].join("\r\n") + "\r\n";
}
