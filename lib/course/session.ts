import "server-only";
import {NextResponse} from "next/server";
import {ACCESS,REFRESH,ROOT,type CourseSession} from "./server";
const options={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict" as const,path:ROOT};
export function sessionRedirect(request:Request,path:string,session?:CourseSession|null){
 const res=NextResponse.redirect(new URL(path,request.url),303);
 res.headers.set("Cache-Control","no-store");
 if(session?.access_token&&session.refresh_token){
  res.cookies.set(ACCESS,session.access_token,{...options,maxAge:Math.min(3600,Number(session.expires_in)||3600)});
  res.cookies.set(REFRESH,session.refresh_token,{...options,maxAge:604800});
 }else{
  res.cookies.set(ACCESS,"",{...options,maxAge:0});
  res.cookies.set(REFRESH,"",{...options,maxAge:0});
 }
 return res;
}
export function sameSite(request:Request){const origin=request.headers.get("origin");return request.headers.get("sec-fetch-site")!=="cross-site"&&(!origin||origin===new URL(request.url).origin);}
