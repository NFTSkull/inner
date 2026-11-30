import { exportData } from "@/lib/surveys/admin";
import { responsesToCsv } from "@/lib/surveys/csv";
import { validToken } from "@/lib/surveys/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const base = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive", "Referrer-Policy": "no-referrer" };
const deny = (status: number) => new Response(null, { status, headers: base });

/** CSV completo (todas las páginas). Solo administradores; RLS vuelve a filtrar. */
export async function GET(request: Request) {
  const surveyId = new URL(request.url).searchParams.get("survey") ?? "";
  if (!validToken(surveyId)) return deny(400);
  try {
    const data = await exportData(surveyId);
    if (!data) return deny(401);
    if (!data.selected) return deny(404);
    const csv = responsesToCsv(data.selected.questions, data.responses, data.rewards);
    const date = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      headers: {
        ...base,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="innerflow-encuesta-${date}.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return deny(503);
  }
}
