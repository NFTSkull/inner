/**
 * Esquema de encuestas privadas Inner Flow.
 *
 * Una sola fuente de reglas para la interfaz, la API y el panel. La
 * función SQL public.innerflow_validate_survey_response replica estas
 * mismas reglas (supabase/migrations). Si cambias una, cambia la otra.
 *
 * Formas de respuesta por tipo:
 *   text | textarea          → string
 *   rating                   → entero 1–5
 *   choice (sin otherOption) → string            (compatibilidad v1)
 *   choice (con otherOption) → { selected: string, other?: string }
 *   multi                    → { selected: string[], other?: string }
 */

export const QUESTION_TYPES = ["text", "textarea", "rating", "choice", "multi"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type Question = {
  id: string;
  label: string;
  type: QuestionType;
  required?: boolean;
  options?: string[];
  /** Opción que abre el campo “Cuéntame un poco más…”. Debe estar en options. */
  otherOption?: string;
  /** Opciones que no pueden combinarse con ninguna otra (solo multi). */
  exclusiveOptions?: string[];
  /** Cinco descripciones, una por punto de la escala (solo rating). */
  scaleLabels?: string[];
  /** Capítulo del recorrido; etiqueta contextual. */
  chapter?: string;
  /** Límite de caracteres para text/textarea. */
  maxLength?: number;
};

/**
 * Regalo por completar la encuesta (ticket con folio). Activo por defecto;
 * `enabled: false` lo apaga. Los textos opcionales sobrescriben REWARD_COPY.
 */
export type SurveyReward = {
  enabled: boolean;
  headline?: string;
  body?: string;
  note?: string;
  title?: string;
  legend?: string;
  fine?: string;
};

export type SurveySettings = {
  eyebrow?: string;
  accent?: string;
  highlights?: string[];
  thanks?: { title?: string; paragraphs?: string[]; signoff?: string; signature?: string };
  reward: SurveyReward;
};

export type Survey = {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  settings: SurveySettings;
};

export type ChoiceAnswer = { selected: string; other?: string };
export type MultiAnswer = { selected: string[]; other?: string };
export type AnswerValue = string | number | ChoiceAnswer | MultiAnswer;
export type Answers = Record<string, AnswerValue>;

export const LIMITS = {
  questions: 60,
  options: 30,
  optionLength: 300,
  labelLength: 600,
  defaultText: 2000,
  maxText: 4000,
  other: 500,
  /** Bytes del cuerpo de la petición y de las respuestas ya validadas. */
  body: 80_000,
  answers: 64_000,
} as const;

const RESERVED = ["__proto__", "constructor", "prototype"];
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const nonEmptyString = (v: unknown, max: number): v is string => typeof v === "string" && !!v.trim() && v.length <= max;

export function validToken(token: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(token);
}

export function textLimit(q: Question) {
  return q.maxLength ?? LIMITS.defaultText;
}

function validQuestion(q: unknown, ids: Set<string>): q is Question {
  if (!isObject(q)) return false;
  const { id, label, type, required, options, otherOption, exclusiveOptions, scaleLabels, chapter, maxLength } = q;
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(id) || RESERVED.includes(id) || ids.has(id)) return false;
  if (!nonEmptyString(label, LIMITS.labelLength) || !QUESTION_TYPES.includes(type as QuestionType)) return false;
  if (required !== undefined && typeof required !== "boolean") return false;
  if (chapter !== undefined && !nonEmptyString(chapter, 120)) return false;
  if (maxLength !== undefined && (typeof maxLength !== "number" || !Number.isInteger(maxLength) || maxLength < 1 || maxLength > LIMITS.maxText)) return false;

  const hasOptions = type === "choice" || type === "multi";
  if (hasOptions) {
    if (!Array.isArray(options) || options.length < 2 || options.length > LIMITS.options) return false;
    if (options.some(o => !nonEmptyString(o, LIMITS.optionLength)) || new Set(options).size !== options.length) return false;
    if (otherOption !== undefined && (typeof otherOption !== "string" || !options.includes(otherOption))) return false;
    if (exclusiveOptions !== undefined) {
      if (type !== "multi" || !Array.isArray(exclusiveOptions) || exclusiveOptions.some(o => typeof o !== "string" || !options.includes(o))) return false;
    }
  } else if (options !== undefined || otherOption !== undefined || exclusiveOptions !== undefined) return false;

  if (scaleLabels !== undefined) {
    if (type !== "rating" || !Array.isArray(scaleLabels) || scaleLabels.length !== 5 || scaleLabels.some(l => !nonEmptyString(l, 200))) return false;
  }
  return true;
}

function parseSettings(value: unknown): SurveySettings {
  if (!isObject(value)) return { reward: { enabled: true } };
  const s = value as SurveySettings;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()) : undefined);
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  const thanks = isObject(s.thanks)
    ? { title: str(s.thanks.title), paragraphs: strings(s.thanks.paragraphs), signoff: str(s.thanks.signoff), signature: str(s.thanks.signature) }
    : undefined;
  const r: Record<string, unknown> = isObject(s.reward) ? s.reward : {};
  const reward: SurveyReward = {
    enabled: r.enabled !== false,
    headline: str(r.headline),
    body: str(r.body),
    note: str(r.note),
    title: str(r.title),
    legend: str(r.legend),
    fine: str(r.fine),
  };
  return { eyebrow: str(s.eyebrow), accent: str(s.accent), highlights: strings(s.highlights), thanks, reward };
}

export function parseSurvey(value: unknown): Survey | null {
  if (!isObject(value)) return null;
  const { id, title, description, questions, settings } = value;
  if (typeof id !== "string" || !validToken(id) || typeof title !== "string" || typeof description !== "string") return null;
  if (!Array.isArray(questions) || !questions.length || questions.length > LIMITS.questions) return null;
  const ids = new Set<string>();
  for (const q of questions) {
    if (!validQuestion(q, ids)) return null;
    ids.add(q.id);
  }
  return { id, title, description, questions: questions as Question[], settings: parseSettings(settings) };
}

/** ¿La respuesta (aún sin validar) cuenta como contestada? Usado por el progreso. */
export function isAnswered(q: Question, v: AnswerValue | undefined): boolean {
  if (v === undefined || v === null) return false;
  if (q.type === "rating") return typeof v === "number";
  if (q.type === "text" || q.type === "textarea") return typeof v === "string" && !!v.trim();
  if (q.type === "choice") {
    if (typeof v === "string") return !!v;
    return isObject(v) && typeof v.selected === "string" && !!v.selected && (v.selected !== q.otherOption || (typeof v.other === "string" && !!v.other.trim()));
  }
  if (!isObject(v) || !Array.isArray(v.selected) || !v.selected.length) return false;
  return !q.otherOption || !v.selected.includes(q.otherOption) || (typeof v.other === "string" && !!v.other.trim());
}

/** Error legible para la persona; null si la pregunta está bien. */
export function questionError(q: Question, v: AnswerValue | undefined): string | null {
  if (isAnswered(q, v)) return null;
  const otherMissing =
    q.otherOption && isObject(v) &&
    (v.selected === q.otherOption || (Array.isArray(v.selected) && v.selected.includes(q.otherOption)));
  if (otherMissing) return "Cuéntame un poco más sobre tu opción “Otro”.";
  return q.required ? "Antes de continuar, responde esta pregunta." : null;
}

function cleanOther(q: Question, selectedOther: boolean, other: unknown): string | undefined | null {
  if (!selectedOther) return undefined; // Otro deseleccionado: su texto se descarta.
  if (typeof other !== "string" || !other.trim() || other.length > LIMITS.other) return null;
  return other.trim();
}

/**
 * Valida y normaliza respuestas contra la definición. Devuelve null si
 * cualquier respuesta es inválida o falta una obligatoria. Nunca lanza.
 */
export function validateAnswers(survey: Survey, raw: unknown): Answers | null {
  if (!isObject(raw)) return null;
  const result: Answers = Object.create(null);
  const ids = new Set(survey.questions.map(q => q.id));
  if (Object.keys(raw).some(k => !ids.has(k))) return null;

  for (const q of survey.questions) {
    const v = raw[q.id];
    const empty =
      v === undefined || v === null ||
      (typeof v === "string" && !v.trim()) ||
      (isObject(v) && (v.selected === "" || (Array.isArray(v.selected) && v.selected.length === 0)));
    if (empty) {
      if (q.required) return null;
      continue;
    }

    if (q.type === "rating") {
      if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 5) return null;
      result[q.id] = v;
    } else if (q.type === "text" || q.type === "textarea") {
      if (typeof v !== "string" || v.length > textLimit(q)) return null;
      result[q.id] = v.trim();
    } else if (q.type === "choice") {
      const options = q.options ?? [];
      if (!q.otherOption) {
        if (typeof v !== "string" || !options.includes(v)) return null;
        result[q.id] = v;
        continue;
      }
      if (!isObject(v) || typeof v.selected !== "string" || !options.includes(v.selected)) return null;
      if (Object.keys(v).some(k => k !== "selected" && k !== "other")) return null;
      const other = cleanOther(q, v.selected === q.otherOption, v.other);
      if (other === null) return null;
      result[q.id] = other === undefined ? { selected: v.selected } : { selected: v.selected, other };
    } else {
      const options = q.options ?? [];
      if (!isObject(v) || !Array.isArray(v.selected)) return null;
      if (Object.keys(v).some(k => k !== "selected" && k !== "other")) return null;
      const selected = v.selected;
      if (selected.some(s => typeof s !== "string" || !options.includes(s)) || new Set(selected).size !== selected.length) return null;
      const exclusive = q.exclusiveOptions ?? [];
      if (selected.length > 1 && selected.some(s => exclusive.includes(s as string))) return null;
      const other = cleanOther(q, !!q.otherOption && selected.includes(q.otherOption), v.other);
      if (other === null) return null;
      // Orden canónico: el de la definición, para que el análisis sea estable.
      const ordered = options.filter(o => selected.includes(o));
      result[q.id] = other === undefined ? { selected: ordered } : { selected: ordered, other };
    }
  }
  return result;
}

/** Texto plano de una respuesta, para el panel y el CSV. */
export function answerToText(q: Question, v: AnswerValue | undefined): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "number") return q.scaleLabels ? `${v} — ${q.scaleLabels[v - 1]}` : String(v);
  if (typeof v === "string") return v;
  const selected = Array.isArray(v.selected) ? v.selected.join(" | ") : v.selected;
  return v.other ? `${selected} (${v.other})` : selected;
}

/** Selecciones como arreglo, sin importar la forma de la respuesta. */
export function selectedOptions(v: AnswerValue | undefined): string[] {
  if (typeof v === "string") return [v];
  if (isObject(v)) return Array.isArray(v.selected) ? v.selected : typeof v.selected === "string" ? [v.selected] : [];
  return [];
}

export function otherText(v: AnswerValue | undefined): string | undefined {
  return isObject(v) && typeof v.other === "string" ? v.other : undefined;
}
