import {NextResponse} from "next/server";
import {courseContext,courseRegistrationOpen,requestCourse,ROOT} from "@/lib/course/server";
import {sameSite} from "@/lib/course/session";
export async function POST(request:Request){
 if(!sameSite(request)||!courseRegistrationOpen())return NextResponse.redirect(new URL(ROOT,request.url),303);
 const ctx=await courseContext();
 if(ctx&&!ctx.member&&!ctx.admin&&ctx.user.email)await requestCourse("/rest/v1/innerflow_course_members",ctx.token,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({user_id:ctx.user.id,email:ctx.user.email})});
 return NextResponse.redirect(new URL(ROOT,request.url),303);
}
