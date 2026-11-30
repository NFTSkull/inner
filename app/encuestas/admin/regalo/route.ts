import { NextResponse } from "next/server";
import { setRewardStatus } from "@/lib/surveys/admin";
import { REWARD_CHANNELS, type RewardChannel } from "@/lib/surveys/reward";
import { validToken } from "@/lib/surveys/schema";

export const runtime = "nodejs";

/** Marca un regalo como usado (o lo revierte). Formulario POST del panel. */
export async function POST(request: Request) {
  const back = (survey: string, response: string, result: "ok" | "error") => {
    const qs = new URLSearchParams({ view: "respuestas", regalo: result });
    if (validToken(survey)) qs.set("survey", survey);
    if (validToken(response)) qs.set("r", response);
    return NextResponse.redirect(new URL("/encuestas/admin?" + qs + (validToken(response) ? "#r-" + response : ""), request.url), 303);
  };
  if (request.headers.get("sec-fetch-site") === "cross-site") return new NextResponse(null, { status: 403 });
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 2000) return new NextResponse(null, { status: 413 });
    const form = await request.formData();
    const survey = String(form.get("survey") ?? "");
    const response = String(form.get("response") ?? "");
    const status = form.get("status") === "claimed" ? "claimed" : form.get("status") === "available" ? "available" : null;
    const rawChannel = String(form.get("channel") ?? "whatsapp");
    const channel = (REWARD_CHANNELS as readonly string[]).includes(rawChannel) ? (rawChannel as RewardChannel) : "whatsapp";
    if (!status || !validToken(response)) return back(survey, response, "error");
    const ok = await setRewardStatus(response, status, status === "claimed" ? channel : null);
    return back(survey, response, ok ? "ok" : "error");
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
