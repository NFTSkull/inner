import "server-only";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import type {Lesson,Member} from "./catalog";
export const ACCESS="innerflow_course_access";
export const REFRESH="innerflow_course_refresh";
export const ROOT="/regresa-a-ti";
function config(){
 const url=process.env.INNERFLOW_SURVEY_SUPABASE_URL;
 const key=process.env.INNERFLOW_SURVEY_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key) throw new Error("Curso no configurado");
 return {url,key};
}
export function courseRegistrationOpen(){return process.env.INNERFLOW_COURSE_REGISTRATION_OPEN==="true";}
export async function requestCourse(path:string,token?:string,init:RequestInit={}){
 const {url,key}=config();
 return fetch(url+path,{...init,cache:"no-store",headers:{apikey:key,...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json",...init.headers}});
}
export type CourseSession={access_token:string;refresh_token:string;expires_in?:number};
export async function login(email:string,password:string,signup=false){
 const r=await requestCourse(signup?"/auth/v1/signup?redirect_to="+encodeURIComponent("https://www.innerflow.com.mx/regresa-a-ti"):"/auth/v1/token?grant_type=password",undefined,{method:"POST",body:JSON.stringify({email,password})});
 if(!r.ok) return null;
 return await r.json() as Partial<CourseSession>;
}
export async function refreshSession(refresh:string){
 const r=await requestCourse("/auth/v1/token?grant_type=refresh_token",undefined,{method:"POST",body:JSON.stringify({refresh_token:refresh})});
 return r.ok?await r.json() as CourseSession:null;
}
export async function courseContext(path=ROOT){
 const jar=await cookies();
 const token=jar.get(ACCESS)?.value;
 if(!token){
  if(jar.get(REFRESH)?.value) redirect(ROOT+"/sesion?next="+encodeURIComponent(path));
  return null;
 }
 const u=await requestCourse("/auth/v1/user",token);
 if(!u.ok){
  if(jar.get(REFRESH)?.value) redirect(ROOT+"/sesion?next="+encodeURIComponent(path));
  return null;
 }
 const user=await u.json() as {id:string;email?:string;email_confirmed_at?:string};
 if(!user.email||!user.email_confirmed_at) return null;
 const [m,a]=await Promise.all([
  requestCourse("/rest/v1/innerflow_course_members?user_id=eq."+encodeURIComponent(user.id)+"&select=*",token),
  requestCourse("/rest/v1/innerflow_course_admins?select=user_id&limit=1",token)
 ]);
 if(!m.ok||!a.ok)throw new Error("No se pudo cargar el acceso");
 const members=await m.json() as Member[];
 const admins=await a.json() as unknown[];
 return {token,user,member:members[0]??null,admin:admins.length===1};
}
export async function getLesson(day:number,token:string){
 const r=await requestCourse("/rest/v1/innerflow_course_lessons?day=eq."+day+"&select=day,title,content,media_path",token);
 if(!r.ok)throw new Error("No se pudo abrir el día");
 const rows=await r.json() as Lesson[];
 return rows[0]??null;
}
export async function getMedia(lesson:Lesson,token:string){
 if(!lesson.media_path)return null;
 const {url}=config();
 const r=await requestCourse("/storage/v1/object/sign/innerflow-course-media/"+lesson.media_path.split("/").map(encodeURIComponent).join("/"),token,{method:"POST",body:JSON.stringify({expiresIn:3600})});
 if(!r.ok)return null;
 const data=await r.json() as {signedURL?:string};
 return data.signedURL?url+"/storage/v1"+data.signedURL:null;
}
export async function allMembers(token:string){
 const r=await requestCourse("/rest/v1/innerflow_course_members?select=*&order=joined_at.desc&limit=1000",token);
 if(!r.ok)throw new Error("No se pudieron cargar participantes");
 return await r.json() as Member[];
}
