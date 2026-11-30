"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { IsotipoTrazo } from "@/components/ui/IsotipoTrazo";
import { AnswerField } from "@/components/surveys/AnswerInputs";
import { SurveyProgress } from "@/components/surveys/SurveyProgress";
import { SurveyThanks, type IssuedReward } from "@/components/surveys/SurveyThanks";
import { SurveyWelcome } from "@/components/surveys/SurveyWelcome";
import { canAutoAdvance, computeProgress, pad2 } from "@/lib/surveys/progress";
import { generateRewardCode, isRewardCode } from "@/lib/surveys/reward";
import { isAnswered, questionError, type AnswerValue, type Answers, type Question, type Survey } from "@/lib/surveys/schema";

type Stage = "welcome" | "question" | "sent";

/**
 * Borrador solo en sessionStorage: sobrevive a una recarga o a volver
 * desde WhatsApp, pero muere con la pestaña. Nunca en localStorage:
 * las respuestas hablan de bienestar emocional.
 */
type Draft = { v: 1; qids: string; answers: Answers; index: number; furthest: number; responseId: string; rewardCode?: string };
const draftKey = (id: string) => "innerflow-encuesta:" + id;
/** El ticket emitido (solo folio y fecha, sin respuestas) sobrevive a una recarga en la misma pestaña. */
const ticketKey = (id: string) => "innerflow-ticket:" + id;
const newRewardCode = () => generateRewardCode(n => crypto.getRandomValues(new Uint8Array(n)));

function readTicket(surveyId: string): IssuedReward | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(ticketKey(surveyId)) ?? "null");
    return t && isRewardCode(t.code) && typeof t.issuedAt === "string" ? { code: t.code, issuedAt: t.issuedAt } : null;
  } catch {
    return null;
  }
}

function readDraft(survey: Survey): Draft | null {
  try {
    const raw = sessionStorage.getItem(draftKey(survey.id));
    if (!raw) return null;
    const d = JSON.parse(raw) as Draft;
    if (d?.v !== 1 || d.qids !== survey.questions.map(q => q.id).join(",") || typeof d.answers !== "object") return null;
    const answers: Answers = {};
    for (const q of survey.questions) if (d.answers[q.id] !== undefined) answers[q.id] = d.answers[q.id];
    const max = survey.questions.length - 1;
    const clamp = (n: unknown) => (typeof n === "number" && Number.isInteger(n) ? Math.min(Math.max(n, 0), max) : 0);
    return { ...d, answers, index: clamp(d.index), furthest: clamp(d.furthest) };
  } catch {
    return null;
  }
}

const writeDraft = (id: string, d: Draft) => {
  try {
    sessionStorage.setItem(draftKey(id), JSON.stringify(d));
  } catch {}
};
const writeTicket = (id: string, t: IssuedReward) => {
  try {
    sessionStorage.setItem(ticketKey(id), JSON.stringify(t));
  } catch {}
};
const clearDraft = (id: string) => {
  try {
    sessionStorage.removeItem(draftKey(id));
  } catch {}
};

/** Solo se envía lo contestado; el texto de “Otro” viaja únicamente si Otro sigue elegido. */
function buildPayload(questions: Question[], answers: Answers): Answers {
  const out: Answers = {};
  for (const q of questions) {
    const v = answers[q.id];
    if (!isAnswered(q, v)) continue;
    if (typeof v === "object" && v !== null && "selected" in v) {
      const keepOther = !!q.otherOption && (Array.isArray(v.selected) ? v.selected.includes(q.otherOption) : v.selected === q.otherOption);
      out[q.id] = keepOther ? { ...v } : Array.isArray(v.selected) ? { selected: v.selected } : { selected: v.selected };
    } else out[q.id] = v;
  }
  return out;
}

function hintFor(q: Question) {
  if (q.type === "multi") return "Selecciona todas las que apliquen.";
  if (q.type === "choice") return q.otherOption ? "Elige una opción." : "Elige una opción para avanzar.";
  if (q.type === "rating") return "Elige la opción que mejor describa tu experiencia para avanzar.";
  return q.required ? "Escribe con tus propias palabras." : "Puedes enviar tus respuestas sin contestarla.";
}

const SUBMIT_ERRORS: Record<number, string> = {
  400: "Algo en tus respuestas no pudo validarse. Revisa las preguntas y vuelve a intentarlo.",
  404: "Esta encuesta ya no está recibiendo respuestas. Gracias por tu interés.",
  413: "Tus respuestas son demasiado largas. Intenta resumir alguna y vuelve a enviar.",
  422: "No pudimos guardar tus respuestas tal como están. Revisa las preguntas y vuelve a intentarlo.",
  429: "Recibimos varios intentos seguidos. Espera unos minutos y vuelve a intentarlo; tus respuestas siguen aquí.",
};
const NETWORK_ERROR = "No pudimos enviar tus respuestas. Revisa tu conexión y vuelve a intentarlo; tus respuestas siguen aquí.";

export function SurveyForm({ survey }: { survey: Survey }) {
  const reduce = useReducedMotion();
  const questions = survey.questions;
  const last = questions.length - 1;

  const [stage, setStage] = useState<Stage>("welcome");
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [direction, setDirection] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reward, setReward] = useState<IssuedReward | null>(null);

  const responseId = useRef<string | null>(null);
  const rewardCode = useRef<string | null>(null);
  const sendingRef = useRef(false);
  const focusOnMount = useRef(false);
  // Evita que un segundo clic sobre una pregunta saliente salte otro paso.
  const activeIndex = useRef(0);

  useEffect(() => {
    // Ya respondió en esta pestaña: volver directo a su ticket.
    const ticket = readTicket(survey.id);
    if (ticket) {
      setReward(ticket);
      setStage("sent");
      return;
    }
    setDraft(readDraft(survey));
  }, [survey]);

  useEffect(() => {
    if (stage !== "question" || !responseId.current) return;
    writeDraft(survey.id, { v: 1, qids: questions.map(q => q.id).join(","), answers, index, furthest, responseId: responseId.current, rewardCode: rewardCode.current ?? undefined });
  }, [stage, answers, index, furthest, survey.id, questions]);

  const progress = useMemo(() => computeProgress(questions, answers, index), [questions, answers, index]);
  const question = questions[index];

  const goTo = useCallback(
    (next: number) => {
      if (activeIndex.current !== index || sendingRef.current) return;
      activeIndex.current = next;
      setDirection(next >= index ? 1 : -1);
      setError(null);
      setSubmitError(null);
      focusOnMount.current = true;
      setIndex(next);
      setFurthest(f => Math.max(f, next));
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    },
    [index],
  );

  const start = (resume: boolean) => {
    if (resume && draft) {
      setAnswers(draft.answers);
      activeIndex.current = draft.index;
      setIndex(draft.index);
      setFurthest(draft.furthest);
      responseId.current = draft.responseId;
      rewardCode.current = isRewardCode(draft.rewardCode) ? draft.rewardCode : newRewardCode();
    } else {
      clearDraft(survey.id);
      setAnswers({});
      activeIndex.current = 0;
      setIndex(0);
      setFurthest(0);
      responseId.current = crypto.randomUUID();
      rewardCode.current = newRewardCode();
    }
    setDraft(null);
    focusOnMount.current = true;
    setStage("question");
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const setAnswer = (value: AnswerValue | undefined) => {
    if (activeIndex.current !== index || sendingRef.current) return;
    setAnswers(prev => {
      const next = { ...prev };
      if (value === undefined) delete next[question.id];
      else next[question.id] = value;
      return next;
    });
    if (error) setError(null);
    if (submitError) setSubmitError(null);
  };

  // Solo una activación explícita con puntero avanza; las flechas del teclado
  // permiten explorar radios sin cambiar de pantalla inesperadamente.
  const commitAnswer = (value: AnswerValue) => {
    if (activeIndex.current !== index || sendingRef.current) return;
    setAnswer(value);
    if (canAutoAdvance(question, value, index, last)) goTo(index + 1);
  };

  async function submit() {
    if (sendingRef.current) return;
    const firstInvalid = questions.findIndex(q => questionError(q, answers[q.id]));
    if (firstInvalid !== -1) {
      if (firstInvalid !== index) goTo(firstInvalid);
      setError(questionError(questions[firstInvalid], answers[questions[firstInvalid].id]));
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setSubmitError(null);
    responseId.current ??= crypto.randomUUID();
    rewardCode.current ??= newRewardCode();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      let r: Response | null = null;
      // Un folio repetido (≈1 en 28 millones) se resuelve con otro folio, sin molestar a la persona.
      for (let attempt = 0; attempt < 3; attempt++) {
        r = await fetch("/api/encuestas/" + survey.id, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: responseId.current, rewardCode: rewardCode.current, answers: buildPayload(questions, answers) }),
          signal: controller.signal,
        });
        if (r.status !== 409) break;
        rewardCode.current = newRewardCode();
      }
      if (!r || !r.ok) {
        setSubmitError((r && SUBMIT_ERRORS[r.status]) ?? NETWORK_ERROR);
        return;
      }
      const data = await r.json().catch(() => null);
      const issued: IssuedReward | null = data?.reward && isRewardCode(data.reward.code) ? { code: data.reward.code, issuedAt: String(data.reward.issuedAt) } : null;
      clearDraft(survey.id);
      if (issued) writeTicket(survey.id, issued);
      setReward(issued);
      setStage("sent");
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } catch {
      setSubmitError(NETWORK_ERROR);
    } finally {
      clearTimeout(timeout);
      sendingRef.current = false;
      setSending(false);
    }
  }

  const next = () => {
    if (activeIndex.current !== index || sendingRef.current) return;
    const err = questionError(question, answers[question.id]);
    if (err) {
      setError(err);
      return;
    }
    if (index === last) void submit();
    else goTo(index + 1);
  };

  const back = () => {
    if (activeIndex.current !== index || sendingRef.current) return;
    if (index === 0) {
      setStage("welcome");
      setDraft(readDraft(survey));
      return;
    }
    goTo(index - 1);
  };

  const headingRef = useCallback((node: HTMLHeadingElement | null) => {
    if (node && focusOnMount.current) {
      focusOnMount.current = false;
      node.focus({ preventScroll: true });
    }
  }, []);

  const offset = reduce ? 0 : 12;

  return (
    <main className="relative min-h-svh overflow-x-clip bg-crema text-tinta">
      <ChapterBackdrop chapter={stage === "question" ? progress.chapterIndex : stage === "sent" ? 99 : -1} />
      <AnimatePresence mode="wait" initial={false}>
        {stage === "welcome" && (
          <motion.div key="welcome" exit={{ opacity: 0, y: -offset }} transition={{ duration: DURACION.corta, ease: EASE_RESPIRO }} className="relative">
            <SurveyWelcome survey={survey} hasDraft={!!draft} onStart={() => start(!!draft)} />
          </motion.div>
        )}

        {stage === "sent" && (
          <motion.div key="sent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURACION.larga, ease: EASE_RESPIRO }} className="relative" role="status">
            <SurveyThanks settings={survey.settings} surveyTitle={survey.title} reward={reward} />
          </motion.div>
        )}

        {stage === "question" && (
          <motion.div
            key="questions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURACION.corta, ease: EASE_RESPIRO }}
            className="relative mx-auto flex min-h-svh w-full max-w-[48rem] flex-col px-4 pt-5 sm:px-8 sm:pt-8"
          >
            <header className="mb-6 flex items-center gap-3">
              <IsotipoTrazo className="h-8 w-8 shrink-0 text-tierra" titulo="Inner Flow" />
              <p className="truncate text-sm text-tinta-suave">{survey.title}</p>
            </header>

            <SurveyProgress progress={progress} furthest={furthest} onJump={goTo} />

            <form
              noValidate
              onSubmit={e => {
                e.preventDefault();
                next();
              }}
              className="flex flex-1 flex-col"
            >
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.section
                  key={question.id}
                  initial={{ opacity: 0, y: offset * direction }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -offset * 0.6 * direction }}
                  transition={{ duration: reduce ? 0 : 0.16, ease: EASE_RESPIRO }}
                  aria-labelledby={`${question.id}-label`}
                  className={`mt-6 rounded-[24px_20px_26px_22px] border bg-papel px-5 py-7 shadow-papel transition-colors duration-[400ms] sm:px-9 sm:py-10 ${
                    error ? "border-tierra/35" : "border-tierra/[0.06]"
                  }`}
                >
                  {question.chapter && (
                    <p className="text-etiqueta uppercase text-bosque">
                      <span className="numero-tabular">{pad2(progress.chapterIndex + 1)}</span>
                      <span aria-hidden className="mx-2 inline-block h-px w-5 translate-y-[-0.25em] bg-bosque/50" />
                      {question.chapter}
                    </p>
                  )}
                  <h2
                    ref={headingRef}
                    tabIndex={-1}
                    id={`${question.id}-label`}
                    className="mt-4 text-[clamp(1.45rem,4.6vw,2.05rem)] leading-[1.22] font-normal tracking-[-0.02em] text-tinta outline-none"
                  >
                    {question.label}
                  </h2>
                  <p id={`${question.id}-hint`} className="mt-3 flex items-center gap-2 text-[0.95rem] text-tinta-suave">
                    {!question.required && <span className="rounded-full bg-cielo/35 px-2.5 py-0.5 text-xs uppercase tracking-[0.12em] text-bosque">Opcional</span>}
                    {hintFor(question)}
                  </p>

                  <div className="mt-7">
                    <AnswerField
                      question={question}
                      value={answers[question.id]}
                      onChange={setAnswer}
                      onCommit={commitAnswer}
                      invalid={!!error}
                      errorId={`${question.id}-error`}
                      onSubmitShortcut={next}
                    />
                  </div>
                  {index === last && (
                    <p className="mt-7 flex items-start gap-2.5 border-t border-tierra/10 pt-5 text-sm leading-relaxed text-tinta-suave">
                      <span aria-hidden className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-salvia-doc" />
                      Tus respuestas se guardan de forma privada. Solo el equipo autorizado de Inner Flow puede leerlas.
                    </p>
                  )}
                </motion.section>
              </AnimatePresence>

              <footer className="sticky bottom-0 z-10 -mx-4 mt-6 bg-gradient-to-t from-crema from-70% to-crema/0 px-4 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8">
                <AnimatePresence initial={false}>
                  {(error || submitError) && (
                    <motion.p
                      key={error ?? submitError}
                      id={`${question.id}-error`}
                      tabIndex={-1}
                      role="alert"
                      initial={{ opacity: 0, y: reduce ? 0 : 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: DURACION.corta, ease: EASE_RESPIRO }}
                      className="mb-3 flex items-start gap-2.5 rounded-[14px_12px_16px_12px] bg-papel/90 px-4 py-3 text-[0.98rem] font-normal text-tierra shadow-papel outline-none"
                    >
                      <span aria-hidden className="mt-[0.45em] h-2 w-2 shrink-0 rounded-full bg-tierra" />
                      {error ?? submitError}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={back}
                    disabled={sending}
                    className="min-h-14 rounded-full border-[1.5px] border-tierra/30 px-5 text-[1rem] font-normal text-tierra transition-colors duration-[400ms] hover:border-tierra hover:bg-papel disabled:opacity-50 sm:px-7"
                  >
                    ← Atrás
                  </button>
                  <button type="submit" disabled={sending} aria-busy={sending} className="pildora min-h-14 flex-1 px-6 text-[1.0625rem] disabled:cursor-wait disabled:opacity-80 sm:flex-none sm:px-10 sm:ml-auto">
                    {sending ? (
                      <>
                        <span aria-hidden className="respira h-2.5 w-2.5 rounded-full bg-lima" />
                        Enviando…
                      </>
                    ) : index === last ? (
                      "Enviar mis respuestas"
                    ) : (
                      "Continuar →"
                    )}
                  </button>
                </div>
              </footer>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

/**
 * Atmósfera por capítulo: un lavado de luz en las esquinas superiores,
 * nunca un cambio de fondo completo. -1 bienvenida, 99 gratitud.
 */
const WASHES: Record<number, string> = {
  [-1]: "radial-gradient(60% 45% at 100% 0%, color-mix(in srgb, var(--color-lima) 55%, transparent), transparent 70%), radial-gradient(50% 40% at 0% 100%, color-mix(in srgb, var(--color-papel) 70%, transparent), transparent 70%)",
  0: "radial-gradient(55% 35% at 100% 0%, color-mix(in srgb, var(--color-lima) 45%, transparent), transparent 72%)",
  1: "radial-gradient(55% 35% at 0% 0%, color-mix(in srgb, var(--color-papel) 85%, transparent), transparent 72%), radial-gradient(45% 30% at 100% 0%, color-mix(in srgb, var(--color-lima) 30%, transparent), transparent 70%)",
  2: "radial-gradient(55% 35% at 100% 0%, color-mix(in srgb, var(--color-cielo) 32%, transparent), transparent 72%)",
  3: "radial-gradient(60% 38% at 0% 0%, color-mix(in srgb, var(--color-salvia-doc) 18%, transparent), transparent 72%)",
  4: "radial-gradient(60% 40% at 50% 0%, color-mix(in srgb, var(--color-papel) 90%, transparent), transparent 72%), radial-gradient(40% 30% at 100% 0%, color-mix(in srgb, var(--color-cielo) 22%, transparent), transparent 70%)",
  99: "radial-gradient(70% 55% at 50% 30%, color-mix(in srgb, var(--color-papel) 95%, transparent), transparent 75%), radial-gradient(50% 40% at 50% 100%, color-mix(in srgb, var(--color-lima) 35%, transparent), transparent 70%)",
};

function ChapterBackdrop({ chapter }: { chapter: number }) {
  const wash = WASHES[chapter] ?? WASHES[0];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <AnimatePresence initial={false}>
        <motion.div
          key={chapter}
          className="absolute inset-0"
          style={{ background: wash }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURACION.velo, ease: EASE_RESPIRO }}
        />
      </AnimatePresence>
    </div>
  );
}
