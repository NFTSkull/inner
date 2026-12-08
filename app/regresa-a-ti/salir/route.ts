import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {ACCESS,requestCourse,ROOT} from "@/lib/course/server";
import {sameSite,sessionRedirect} from "@/lib/course/session";
export async function POST(request:Request){
 if(!sameSite(request))return new NextResponse("No autorizado",{status:403});
 const token=(await cookies()).get(ACCESS)?.value;
 if(token)await requestCourse("/auth/v1/logout?scope=local",token,{method:"POST"}).catch(()=>null);
 return sessionRedirect(request,ROOT);
}
