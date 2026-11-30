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
  const {base,headers} = connection(token);
  const query = new URLSearchParams({select:"id,title,description,questions",id:"eq."+token,active:"eq.true",limit:"1"});
  const r = await fetch(base+"/innerflow_surveys?"+query, {headers,cache:"no-store"});
  if (!r.ok) throw new Error("Survey unavailable");
  const rows: unknown = await r.json();
  return Array.isArray(rows) ? parseSurvey(rows[0]) : null;
}

export async function saveSurveyResponse(token: string, id: string, answers: Answers) {
  const {base,headers} = connection(token);
  const r = await fetch(base+"/innerflow_survey_responses", {
    method:"POST",headers:{...headers,Prefer:"return=minimal"},cache:"no-store",
    body:JSON.stringify({id,survey_id:token,answers})
  });
  if (!r.ok) {
    // Retry of the same response ID can be distinguished from other constraint errors.
    const err = await r.json().catch(()=>null);
    if (r.status === 409 && err?.code === "23505") return;
    throw new Error("Survey submission rejected");
  }
}
