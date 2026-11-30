import "server-only";
import { cookies } from "next/headers";
import { parseSurvey, validToken, type Survey } from "./schema";
import type { ResponseRow } from "./analytics";
import type { RewardChannel, RewardStatus } from "./reward";

export type { ResponseRow } from "./analytics";
export const ADMIN_COOKIE = "innerflow_survey_session";

function config() {
  const url = process.env.INNERFLOW_SURVEY_SUPABASE_URL;
  const key = process.env.INNERFLOW_SURVEY_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Encuestas no configuradas");
  return { url, key };
}

/** Toda lectura viaja con el JWT del administrador: RLS decide, nunca service_role. */
async function adminFetch(path: string, token: string, extra: Record<string, string> = {}) {
  const { url, key } = config();
  return fetch(url + "/rest/v1/" + path, { headers: { apikey: key, Authorization: "Bearer " + token, ...extra }, cache: "no-store" });
}

export async function isSurveyAdmin(token: string): Promise<boolean> {
  try {
    const r = await adminFetch("innerflow_survey_admins?select=user_id&limit=1", token);
    if (!r.ok) return false;
    const rows = await r.json();
    return Array.isArray(rows) && rows.length === 1;
  } catch {
    return false;
  }
}

export async function authenticateAdmin(email: string, password: string) {
  const { url, key } = config();
  const r = await fetch(url + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  const session = await r.json();
  if (typeof session.access_token !== "string" || !(await isSurveyAdmin(session.access_token))) return null;
  return { token: session.access_token as string, maxAge: Math.min(1800, Number(session.expires_in) || 1800) };
}

export type AdminSurvey = Survey & { active: boolean; created_at: string };

/** Token de sesión válido y autorizado, o null. Se comprueba en cada petición. */
export async function adminToken(): Promise<string | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token || !(await isSurveyAdmin(token))) return null;
  return token;
}

async function listSurveys(token: string): Promise<AdminSurvey[]> {
  const r = await adminFetch("innerflow_surveys?select=id,title,description,questions,settings,active,created_at&order=created_at.desc", token);
  if (!r.ok) throw new Error("No se pudieron cargar encuestas");
  const rows: Array<Record<string, unknown>> = await r.json();
  return rows.map(row => {
    // Un borrador sin preguntas no pasa parseSurvey; se lista igual, vacío.
    const parsed = parseSurvey(row);
    return {
      id: String(row.id),
      title: String(row.title ?? ""),
      description: String(row.description ?? ""),
      questions: parsed?.questions ?? [],
      settings: parsed?.settings ?? { reward: { enabled: true } },
      active: row.active === true,
      created_at: String(row.created_at ?? ""),
    };
  });
}

const PAGE = 1000;
const MAX_ROWS = 20000;

const BASE_COLUMNS = "id,survey_id,answers,submitted_at";
const REWARD_COLUMNS = ",reward_code,reward_status,reward_claimed_at,reward_claimed_channel";

/**
 * Todas las respuestas de una encuesta, paginando en la API. Si la base aún
 * no tiene las columnas del regalo, se cargan sin ellas (rewards = false).
 */
export async function allResponses(token: string, surveyId: string): Promise<{ rows: ResponseRow[]; rewards: boolean }> {
  if (!validToken(surveyId)) return { rows: [], rewards: false };
  let columns = BASE_COLUMNS + REWARD_COLUMNS;
  const out: ResponseRow[] = [];
  for (let offset = 0; offset < MAX_ROWS; offset += PAGE) {
    const qs = new URLSearchParams({ select: columns, survey_id: "eq." + surveyId, order: "submitted_at.desc,id.desc", limit: String(PAGE), offset: String(offset) });
    const r = await adminFetch("innerflow_survey_responses?" + qs, token);
    if (!r.ok && offset === 0 && columns !== BASE_COLUMNS && (await r.json().catch(() => null))?.code === "42703") {
      columns = BASE_COLUMNS;
      offset -= PAGE;
      continue;
    }
    if (!r.ok) throw new Error("No se pudieron cargar respuestas");
    const rows: ResponseRow[] = await r.json();
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return { rows: out, rewards: columns !== BASE_COLUMNS };
}

/**
 * Marca un regalo como usado o lo regresa a disponible. Viaja con el JWT del
 * administrador: la política RLS y el grant por columna deciden; el trigger
 * de la base sella la fecha y mantiene el folio inmutable.
 */
export async function setRewardStatus(responseId: string, status: RewardStatus, channel: RewardChannel | null): Promise<boolean> {
  const token = await adminToken();
  if (!token || !validToken(responseId)) return false;
  const { url, key } = config();
  const r = await fetch(url + "/rest/v1/innerflow_survey_responses?id=eq." + responseId + "&reward_code=not.is.null", {
    method: "PATCH",
    headers: { apikey: key, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ reward_status: status, reward_claimed_channel: status === "claimed" ? channel ?? "whatsapp" : null }),
    cache: "no-store",
  });
  if (!r.ok) return false;
  const rows = await r.json().catch(() => []);
  return Array.isArray(rows) && rows.length === 1;
}

export async function adminData(surveyId?: string) {
  const token = await adminToken();
  if (!token) return null;
  const surveys = await listSurveys(token);
  const selected = surveys.find(s => s.id === surveyId) ?? surveys[0] ?? null;
  const { rows: responses, rewards } = selected ? await allResponses(token, selected.id) : { rows: [], rewards: false };
  return { surveys, selected, responses, rewards };
}

export async function exportData(surveyId: string) {
  const token = await adminToken();
  if (!token) return null;
  const surveys = await listSurveys(token);
  const selected = surveys.find(s => s.id === surveyId);
  if (!selected) return { selected: null, responses: [] as ResponseRow[], rewards: false };
  const { rows, rewards } = await allResponses(token, selected.id);
  return { selected, responses: rows, rewards };
}
