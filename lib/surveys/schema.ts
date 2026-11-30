export type Question = { id: string; label: string; type: "text" | "textarea" | "rating" | "choice"; required?: boolean; options?: string[] };
export type Survey = { id: string; title: string; description: string; questions: Question[] };
export type Answers = Record<string, string | number>;

export function validToken(token: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(token);
}

export function parseSurvey(value: unknown): Survey | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Survey;
  if (typeof s.id !== "string" || !validToken(s.id) || typeof s.title !== "string" || typeof s.description !== "string" || !Array.isArray(s.questions) || !s.questions.length || s.questions.length > 40) return null;
  const ids = new Set<string>();
  for (const q of s.questions) {
    if (!q || typeof q.id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(q.id) || ["__proto__", "constructor", "prototype"].includes(q.id) || ids.has(q.id) || typeof q.label !== "string" || !q.label.trim() || !["text","textarea","rating","choice"].includes(q.type) || (q.required !== undefined && typeof q.required !== "boolean")) return null;
    if (q.type === "choice" && (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 30 || q.options.some(o => typeof o !== "string" || !o.trim()) || new Set(q.options).size !== q.options.length)) return null;
    ids.add(q.id);
  }
  return s;
}

export function validateAnswers(survey: Survey, raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const result: Answers = Object.create(null);
  const ids = new Set(survey.questions.map(q => q.id));
  if (Object.keys(input).some(k => !ids.has(k))) return null;
  for (const q of survey.questions) {
    const v = input[q.id];
    if (v === undefined || v === null || (typeof v === "string" && !v.trim())) {
      if (q.required) return null;
      continue;
    }
    if (q.type === "rating") {
      if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 5) return null;
      result[q.id] = v;
    } else {
      if (typeof v !== "string" || v.length > 2000) return null;
      if (q.type === "choice" && !q.options?.includes(v)) return null;
      result[q.id] = v.trim();
    }
  }
  return result;
}
