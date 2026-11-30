import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/surveys/admin";
export async function POST(request:Request) {
  const response=NextResponse.redirect(new URL("/encuestas/admin",request.url),303);
  if(request.headers.get("sec-fetch-site")!=="cross-site") response.cookies.set(ADMIN_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/encuestas/admin",maxAge:0});
  return response;
}
