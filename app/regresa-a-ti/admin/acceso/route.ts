import {NextResponse} from "next/server";
import {courseContext,requestCourse,ROOT} from "@/lib/course/server";
import {sameSite} from "@/lib/course/session";
export async function POST(request:Request){
 if(!sameSite(request))return new NextResponse("No autorizado",{status:403});
 const ctx=await courseContext(ROOT+"/admin");
 if(!ctx?.admin)return new NextResponse("No autorizado",{status:403});
 const f=await request.formData(),id=String(f.get("id")??""),status=String(f.get("status")??"");
 if(!/^[0-9a-f-]{36}$/.test(id)||!["active","revoked"].includes(status))return new NextResponse("Solicitud inválida",{status:400});
 const r=await requestCourse("/rest/v1/innerflow_course_members?user_id=eq."+id,ctx.token,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({status})});
 if(!r.ok)return new NextResponse("No se pudo actualizar el acceso",{status:409});
 return NextResponse.redirect(new URL(ROOT+"/admin",request.url),303);
}
