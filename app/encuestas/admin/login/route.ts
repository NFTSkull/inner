import { NextResponse } from "next/server";
import { ADMIN_COOKIE, authenticateAdmin } from "@/lib/surveys/admin";

export async function POST(request:Request) {
  const redirect=(error=false)=>NextResponse.redirect(new URL("/encuestas/admin"+(error?"?error=1":""),request.url),303);
  if(request.headers.get("sec-fetch-site")==="cross-site") return redirect(true);
  try {
    if(Number(request.headers.get("content-length")??0)>10000) return redirect(true);
    const form=await request.formData();
    const email=String(form.get("email")??"").trim();
    const password=String(form.get("password")??"");
    if(!email||email.length>254||!password||password.length>1024) return redirect(true);
    const session=await authenticateAdmin(email,password);
    if(!session) return redirect(true);
    const response=redirect();
    response.cookies.set(ADMIN_COOKIE,session.token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/encuestas/admin",maxAge:session.maxAge});
    return response;
  } catch {return redirect(true);}
}
