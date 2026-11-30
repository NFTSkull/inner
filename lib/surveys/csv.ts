import { otherText, selectedOptions, type Question } from "./schema";
import type { ResponseRow } from "./analytics";
import { REWARD_STATUS_LABEL, type RewardStatus } from "./reward";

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

export function responsesToCsv(questions: Question[], responses: ResponseRow[], rewards = false): string {
  const header = ["respuesta_id", "fecha_envio_utc"];
  if (rewards) header.push("folio_regalo", "estado_regalo", "fecha_uso_regalo_utc", "canal_uso_regalo");
  for (const q of questions) {
    header.push(`${q.id} · ${q.label}`);
    if (q.otherOption) header.push(`${q.id} · Otro (texto)`);
  }
  const rows = responses.map(r => {
    const cells: unknown[] = [r.id, r.submitted_at];
    if (rewards) {
      const status = r.reward_code ? REWARD_STATUS_LABEL[(r.reward_status ?? "available") as RewardStatus] : "";
      cells.push(r.reward_code ?? "", status, r.reward_claimed_at ?? "", r.reward_claimed_channel ?? "");
    }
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
