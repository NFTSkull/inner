import {notFound,redirect} from "next/navigation";
import {courseContext,getLesson,getMedia,ROOT} from "@/lib/course/server";
import {canOpen} from "@/lib/course/catalog";
import {LessonExperience} from "@/components/course/LessonExperience";
export const dynamic="force-dynamic";
export default async function DayPage({params}:{params:Promise<{day:string}>}){
 const {day:raw}=await params;
 if(!/^(?:0|[1-9]|10|11)$/.test(raw))notFound();
 const day=Number(raw);
 const ctx=await courseContext(ROOT+"/dia/"+day);
 if(!ctx||!canOpen(day,ctx.member,ctx.admin))redirect(ROOT);
 const lesson=await getLesson(day,ctx.token);
 if(!lesson)notFound();
 const media=await getMedia(lesson,ctx.token);
 return <LessonExperience lesson={lesson} media={media} completed={ctx.member?.completed_days??0} preview={ctx.admin&&!ctx.member} storageScope={ctx.user.id} />;
}
