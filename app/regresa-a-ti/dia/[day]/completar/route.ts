import {NextResponse} from "next/server";
import {courseContext,requestCourse,ROOT} from "@/lib/course/server";
import {sameSite} from "@/lib/course/session";
export async function POST(request:Request,{params}:{params:Promise<{day:string}>}){
 const {day:raw}=await params;
 const day=Number(raw);
 if(!sameSite(request)||!/^(?:0|[1-9]|10)$/.test(raw))return NextResponse.json({ok:false},{status:400});
 const ctx=await courseContext(ROOT+"/dia/"+day);
 if(!ctx||ctx.member?.status!=="active")return NextResponse.json({ok:false},{status:403});
 if(day===0){
  if(ctx.member.welcome_completed)return NextResponse.json({ok:true});
  const r=await requestCourse("/rest/v1/innerflow_course_members?user_id=eq."+ctx.user.id+"&welcome_completed=eq.false",ctx.token,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({welcome_completed:true})});
  if(!r.ok)return NextResponse.json({ok:false},{status:409});
  const rows=await r.json() as unknown[];
  return NextResponse.json({ok:rows.length===1},{status:rows.length===1?200:409});
 }
 if(!ctx.member.welcome_completed)return NextResponse.json({ok:false},{status:409});
 if(day<=ctx.member.completed_days)return NextResponse.json({ok:true});
 if(day!==ctx.member.completed_days+1)return NextResponse.json({ok:false},{status:409});
 const r=await requestCourse("/rest/v1/innerflow_course_members?user_id=eq."+ctx.user.id+"&completed_days=eq."+(day-1),ctx.token,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({completed_days:day})});
 if(!r.ok)return NextResponse.json({ok:false},{status:409});
 const rows=await r.json() as unknown[];
 return NextResponse.json({ok:rows.length===1},{status:rows.length===1?200:409});
}
