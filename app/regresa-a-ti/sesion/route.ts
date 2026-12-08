import {cookies} from "next/headers";
import {refreshSession,REFRESH,ROOT} from "@/lib/course/server";
import {sessionRedirect} from "@/lib/course/session";
import {safeCoursePath} from "@/lib/course/catalog";
export async function GET(request:Request){
 const token=(await cookies()).get(REFRESH)?.value;
 try{const session=token?await refreshSession(token):null;return sessionRedirect(request,session?safeCoursePath(new URL(request.url).searchParams.get("next")):ROOT,session);}
 catch{return sessionRedirect(request,ROOT);}
}
