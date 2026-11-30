import "server-only";
import { cookies } from "next/headers";
import type { Survey } from "./schema";

export const ADMIN_COOKIE="innerflow_survey_session";
function config() {
  const url=process.env.INNERFLOW_SURVEY_SUPABASE_URL;
  const key=process.env.INNERFLOW_SURVEY_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key) throw new Error("Encuestas no configuradas");
  return {url,key};
}
async function adminFetch(path:string, token:string) {
  const {url,key}=config();
  return fetch(url+"/rest/v1/"+path,{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store"});
}
export async function isSurveyAdmin(token:string):Promise<boolean> {
  try {
    const r=await adminFetch("innerflow_survey_admins?select=user_id&limit=1",token);
    if(!r.ok) return false;
    const rows=await r.json();
    return Array.isArray(rows)&&rows.length===1;
  } catch {return false;}
}
export async function authenticateAdmin(email:string,password:string) {
  const {url,key}=config();
  const r=await fetch(url+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"});
  if(!r.ok) return null;
  const session=await r.json();
  if(typeof session.access_token!=="string"||!(await isSurveyAdmin(session.access_token))) return null;
  return {token:session.access_token,maxAge:Math.min(1800,Number(session.expires_in)||1800)};
}
export type AdminSurvey=Survey&{active:boolean;created_at:string};
export type ResponseRow={id:string;survey_id:string;answers:Record<string,string|number>;submitted_at:string};
export async function adminData(surveyId?:string,page=0) {
  const token=(await cookies()).get(ADMIN_COOKIE)?.value;
  if(!token||!(await isSurveyAdmin(token))) return null;
  const {url,key}=config();
  const headers={apikey:key,Authorization:"Bearer "+token};
  const surveysResponse=await adminFetch("innerflow_surveys?select=id,title,description,questions,active,created_at&order=created_at.desc",token);
  if(!surveysResponse.ok) throw new Error("No se pudieron cargar encuestas");
  const surveys:AdminSurvey[]=await surveysResponse.json();
  const selected=surveys.find(s=>s.id===surveyId)??surveys[0];
  if(!selected) return {surveys,selected:null,responses:[] as ResponseRow[],count:0};
  const qs=new URLSearchParams({select:"id,survey_id,answers,submitted_at",survey_id:"eq."+selected.id,order:"submitted_at.desc,id.desc",limit:"50",offset:String(page*50)});
  const r=await fetch(url+"/rest/v1/innerflow_survey_responses?"+qs,{headers:{...headers,Prefer:"count=exact"},cache:"no-store"});
  if(!r.ok) throw new Error("No se pudieron cargar respuestas");
  const count=Number(r.headers.get("content-range")?.split("/")[1]??0);
  return {surveys,selected,responses:await r.json() as ResponseRow[],count:Number.isFinite(count)?count:0};
}
