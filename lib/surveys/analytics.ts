import { answerToText, otherText, selectedOptions, type AnswerValue, type Question } from "./schema";

export type ResponseRow = {
  id: string;
  survey_id: string;
  answers: Record<string, AnswerValue>;
  submitted_at: string;
  /** Regalo: ausente si la base aún no tiene la migración del folio. */
  reward_code?: string | null;
  reward_status?: "available" | "claimed";
  reward_claimed_at?: string | null;
  reward_claimed_channel?: string | null;
};
export type TextEntry = { text: string; at: string; responseId: string };
export type OptionCount = { option: string; count: number; pct: number };

export type QuestionStats =
  | { kind: "choice" | "multi"; question: Question; base: number; counts: OptionCount[]; others: TextEntry[] }
  | { kind: "rating"; question: Question; base: number; average: number | null; distribution: OptionCount[] }
  | { kind: "text"; question: Question; base: number; entries: TextEntry[] };

/**
 * Agregados descriptivos, sin interpretación. Los porcentajes usan
 * como base a las personas que respondieron esa pregunta; en
 * selección múltiple pueden sumar más de 100%.
 */
export function questionStats(question: Question, responses: ResponseRow[]): QuestionStats {
  const answered = responses.filter(r => r.answers?.[question.id] !== undefined && r.answers[question.id] !== "");
  const base = answered.length;
  const pct = (n: number) => (base ? Math.round((n / base) * 1000) / 10 : 0);

  if (question.type === "choice" || question.type === "multi") {
    const tally = new Map((question.options ?? []).map(o => [o, 0]));
    const others: TextEntry[] = [];
    for (const r of answered) {
      const v = r.answers[question.id];
      for (const s of selectedOptions(v)) if (tally.has(s)) tally.set(s, (tally.get(s) ?? 0) + 1);
      const other = otherText(v);
      if (other) others.push({ text: other, at: r.submitted_at, responseId: r.id });
    }
    let counts = [...tally].map(([option, count]) => ({ option, count, pct: pct(count) }));
    if (question.type === "multi") counts = counts.sort((a, b) => b.count - a.count);
    return { kind: question.type, question, base, counts, others };
  }

  if (question.type === "rating") {
    const values = answered.map(r => r.answers[question.id]).filter((v): v is number => typeof v === "number" && v >= 1 && v <= 5);
    const labels = question.scaleLabels ?? ["1", "2", "3", "4", "5"];
    const distribution = [1, 2, 3, 4, 5].map(n => {
      const count = values.filter(v => v === n).length;
      return { option: `${n} — ${labels[n - 1]}`, count, pct: values.length ? Math.round((count / values.length) * 1000) / 10 : 0 };
    });
    const average = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null;
    return { kind: "rating", question, base: values.length, average, distribution };
  }

  const entries = answered
    .map(r => ({ text: answerToText(question, r.answers[question.id]), at: r.submitted_at, responseId: r.id }))
    .filter(e => e.text.trim());
  return { kind: "text", question, base: entries.length, entries };
}
