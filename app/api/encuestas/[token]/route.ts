import { getSurvey, saveSurveyResponse } from "@/lib/surveys/server";
import { validToken, validateAnswers } from "@/lib/surveys/schema";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
const headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"};
function reply(status:number) {return NextResponse.json({ok:status===200},{status,headers});}
export async function POST(request:Request,{params}:{params:Promise<{token:string}>}) {
  const {token}=await params;
  if(!validToken(token)) return reply(404);
  if(request.headers.get("sec-fetch-site")==="cross-site") return reply(403);
  if(!request.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  try {
    if(Number(request.headers.get("content-length")??0)>40000) return reply(413);
    const reader=request.body?.getReader();
    if(!reader) return reply(400);
    const chunks:Uint8Array[]=[];let total=0;
    while(true) {
      const {done,value}=await reader.read(); if(done) break;
      total+=value.byteLength;
      if(total>40000) {await reader.cancel();return reply(413);}
      chunks.push(value);
    }
    const raw=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(!raw||typeof raw.id!=="string"||!validToken(raw.id)) return reply(400);
    const survey=await getSurvey(token);
    if(!survey) return reply(404);
    const answers=validateAnswers(survey,raw.answers);
    if(!answers||Buffer.byteLength(JSON.stringify(answers),"utf8")>32000) return reply(400);
    await saveSurveyResponse(token,raw.id,answers);
    return reply(200);
  } catch {return reply(503);}
}
