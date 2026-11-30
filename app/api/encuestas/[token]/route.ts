import { getSurvey, saveSurveyResponse } from "@/lib/surveys/server";
import { LIMITS, validToken, validateAnswers } from "@/lib/surveys/schema";
import { allowRequest } from "@/lib/surveys/rate-limit";
import { generateRewardCode, isRewardCode } from "@/lib/surveys/reward";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive", "Referrer-Policy": "no-referrer" };
const reply = (status: number, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: status === 200, ...extra }, { status, headers });

async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > LIMITS.body) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > LIMITS.body) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

// Nunca se registran respuestas ni tokens: los errores se responden sin log.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!validToken(token)) return reply(404);
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowRequest(ip + ":" + token)) return reply(429);
  try {
    const body = await readBody(request);
    if (body === null) return reply(413);
    const raw = JSON.parse(body);
    if (!raw || typeof raw.id !== "string" || !validToken(raw.id)) return reply(400);
    const survey = await getSurvey(token);
    if (!survey) return reply(404);
    const answers = validateAnswers(survey, raw.answers);
    if (!answers || Buffer.byteLength(JSON.stringify(answers), "utf8") > LIMITS.answers) return reply(400);
    // Clientes anteriores no envían folio: se genera aquí (sin idempotencia de folio).
    if (raw.rewardCode !== undefined && !isRewardCode(raw.rewardCode)) return reply(400);
    const rewardCode = raw.rewardCode ?? generateRewardCode(n => randomBytes(n));
    const result = await saveSurveyResponse(token, raw.id, answers, rewardCode);
    if (result.status === "rejected") return reply(422);
    if (result.status === "reward_collision") return reply(409, { reason: "reward_collision" });
    return reply(200, { reward: result.reward ? { code: result.reward, issuedAt: new Date().toISOString() } : null });
  } catch (e) {
    return reply(e instanceof SyntaxError ? 400 : 503);
  }
}
