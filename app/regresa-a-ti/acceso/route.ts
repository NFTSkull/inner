import {courseRegistrationOpen,login,ROOT,type CourseSession} from "@/lib/course/server";
import {sameSite,sessionRedirect} from "@/lib/course/session";
export async function POST(request:Request){
 if(!sameSite(request)){console.warn("[course-auth] rejected request origin");return sessionRedirect(request,ROOT+"?notice=error");}
 if(Number(request.headers.get("content-length")??0)>10000)return sessionRedirect(request,ROOT+"?notice=error");
 try{
  const f=await request.formData(),email=String(f.get("email")??"").trim(),password=String(f.get("password")??"");
  const signup=f.get("mode")==="signup";
  if(signup&&!courseRegistrationOpen())return sessionRedirect(request,ROOT+"?notice=closed");
  if(!email||email.length>254||!password||password.length>128||(signup&&password.length<8))return sessionRedirect(request,ROOT+"?notice=error");
  const session=await login(email,password,signup);
  if(!session){console.warn("[course-auth] authentication rejected");return sessionRedirect(request,ROOT+"?notice=error");}
  if(!session.access_token||!session.refresh_token)return sessionRedirect(request,ROOT+"?notice=confirm");
  return sessionRedirect(request,ROOT,session as CourseSession);
 }catch{console.warn("[course-auth] request failed");return sessionRedirect(request,ROOT+"?notice=error");}
}
