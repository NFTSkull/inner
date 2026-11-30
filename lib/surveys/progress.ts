import { isAnswered, questionError, type AnswerValue, type Answers, type Question } from "./schema";

export type StepState = "answered" | "skipped" | "current" | "pending";

export type Progress = {
  /** Posición actual, base 1. */
  position: number;
  total: number;
  /** Preguntas aún no resueltas, no depende de la posición. */
  remaining: number;
  answered: number;
  /** Opcionales que la persona ya dejó atrás sin contestar. */
  skipped: number;
  /** Obligatorias aún sin respuesta. */
  requiredPending: number;
  /** 0–1. Resueltas / total: una opcional cuenta como resuelta en cuanto se alcanza. */
  ratio: number;
  steps: StepState[];
  /** Capítulos en orden de aparición. */
  chapters: string[];
  chapterIndex: number;
};

/**
 * El progreso se deriva solo del estado real: respuestas y posición.
 * Una pregunta opcional se considera resuelta al alcanzarla, para que
 * el 100% no dependa de contestarla (q18).
 */
export function computeProgress(questions: Question[], answers: Answers, index: number): Progress {
  const total = questions.length;
  const current = Math.min(Math.max(index, 0), total - 1);
  let answered = 0;
  let skipped = 0;
  let resolved = 0;
  let requiredPending = 0;
  const steps: StepState[] = questions.map((q, i) => {
    const done = isAnswered(q, answers[q.id]);
    if (done) answered++;
    if (done || (!q.required && i <= current)) resolved++;
    if (q.required && !done) requiredPending++;
    if (i === current) return "current";
    if (done) return "answered";
    if (!q.required && i < current) {
      skipped++;
      return "skipped";
    }
    return "pending";
  });
  const chapters: string[] = [];
  for (const q of questions) if (q.chapter && !chapters.includes(q.chapter)) chapters.push(q.chapter);
  const chapter = questions[current]?.chapter;
  return {
    position: current + 1,
    total,
    remaining: total - resolved,
    answered,
    skipped,
    requiredPending,
    ratio: total ? resolved / total : 0,
    steps,
    chapters,
    chapterIndex: chapter ? chapters.indexOf(chapter) : -1,
  };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

export function remainingCopy(p: Progress) {
  if (p.remaining === 0) return p.position === p.total ? "Esta es la última pregunta." : "Ya completaste las preguntas pendientes.";
  if (p.remaining === 1) return "Te falta 1 pregunta.";
  return `Te faltan ${p.remaining} preguntas.`;
}

/** Nunca avanza por sí sola una selección múltiple, texto, Otro o el envío final. */
export function canAutoAdvance(q: Question, value: AnswerValue, index: number, last: number): boolean {
  if (index >= last || q.otherOption || questionError(q, value)) return false;
  if (q.type === "choice") return typeof value === "string" && !!q.options?.includes(value);
  return q.type === "rating" && typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}
