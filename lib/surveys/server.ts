import "server-only";
import { parseSurvey, validToken, type Answers } from "./schema";

function connection(token: string) {
  const url = process.env.INNERFLOW_SURVEY_SUPABASE_URL;
  const key = process.env.INNERFLOW_SURVEY_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Survey connection unavailable");
  return { base: url + "/rest/v1", headers: { apikey: key, "x-innerflow-survey-token": token, "Content-Type": "application/json" } };
}

export async function getSurvey(token: string) {
  if (!validToken(token)) return null;
  const { base, headers } = connection(token);
  const query = new URLSearchParams({ select: "id,title,description,questions,settings", id: "eq." + token, active: "eq.true", limit: "1" });
  const r = await fetch(base + "/innerflow_surveys?" + query, { headers, cache: "no-store" });
  if (!r.ok) throw new Error("Survey unavailable");
  const rows: unknown = await r.json();
  return Array.isArray(rows) ? parseSurvey(rows[0]) : null;
}

export type SaveResult =
  /** Guardada (o reintento idempotente del mismo id). reward es null si la base aún no tiene columnas de regalo. */
  | { status: "saved"; reward: string | null }
  /** El folio ya pertenece a otra respuesta: el cliente debe generar otro. */
  | { status: "reward_collision" }
  | { status: "rejected" };

type PgError = { code?: string; message?: string; details?: string } | null;
const mentions = (err: PgError, needle: string) => !!err && [err.message, err.details].some(t => t?.includes(needle));
/** PGRST204: columna desconocida en el cache de PostgREST; 42703: columna inexistente. */
const missingRewardColumn = (err: PgError) => (err?.code === "PGRST204" || err?.code === "42703") && mentions(err, "reward_code");

async function insertResponse(token: string, body: Record<string, unknown>) {
  const { base, headers } = connection(token);
  const r = await fetch(base + "/innerflow_survey_responses", {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    cache: "no-store",
    body: JSON.stringify(body),
  });
  return { r, err: r.ok ? null : ((await r.json().catch(() => null)) as PgError) };
}

/**
 * Guarda una respuesta con su folio de regalo. La base vuelve a validar la
 * estructura, rechaza encuestas cerradas y garantiza folios únicos.
 * Reintentar con el mismo id es idempotente (23505 sobre la llave primaria).
 * Si la migración del regalo aún no está aplicada, guarda sin folio.
 */
export async function saveSurveyResponse(token: string, id: string, answers: Answers, rewardCode: string): Promise<SaveResult> {
  let { r, err } = await insertResponse(token, { id, survey_id: token, answers, reward_code: rewardCode });
  let reward: string | null = rewardCode;
  if (!r.ok && missingRewardColumn(err)) {
    ({ r, err } = await insertResponse(token, { id, survey_id: token, answers }));
    reward = null;
  }
  if (r.ok) return { status: "saved", reward };
  if (r.status === 409 && err?.code === "23505") {
    return mentions(err, "reward_code") ? { status: "reward_collision" } : { status: "saved", reward };
  }
  // 4xx de la base (check/RLS) es un rechazo definitivo; 5xx se propaga.
  if (r.status >= 400 && r.status < 500) return { status: "rejected" };
  throw new Error("Survey submission failed");
}
