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

export type SaveResult = "saved" | "duplicate" | "rejected";

/**
 * Guarda una respuesta. La base vuelve a validar la estructura
 * (innerflow_validate_survey_response) y rechaza encuestas cerradas.
 * Reintentar con el mismo id es idempotente: el 23505 se trata como éxito.
 */
export async function saveSurveyResponse(token: string, id: string, answers: Answers): Promise<SaveResult> {
  const { base, headers } = connection(token);
  const r = await fetch(base + "/innerflow_survey_responses", {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    cache: "no-store",
    body: JSON.stringify({ id, survey_id: token, answers }),
  });
  if (r.ok) return "saved";
  const err = await r.json().catch(() => null);
  if (r.status === 409 && err?.code === "23505") return "duplicate";
  // 4xx de la base (check/RLS) es un rechazo definitivo; 5xx se propaga.
  if (r.status >= 400 && r.status < 500) return "rejected";
  throw new Error("Survey submission failed");
}
