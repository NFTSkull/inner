"use client";

import { motion, useReducedMotion } from "motion/react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { pad2, remainingCopy, type Progress, type StepState } from "@/lib/surveys/progress";

const STEP_LABEL: Record<StepState, string> = {
  answered: "respondida",
  skipped: "opcional, sin respuesta",
  current: "pregunta actual",
  pending: "pendiente",
};

/**
 * “Tu recorrido”: posición, barra orgánica y un mapa de puntos que
 * distingue respondidas, opcionales omitidas, actual y pendientes.
 * Los puntos ya alcanzados permiten volver a esa pregunta.
 */
export function SurveyProgress({
  progress,
  furthest,
  onJump,
}: {
  progress: Progress;
  furthest: number;
  onJump: (index: number) => void;
}) {
  const reduce = useReducedMotion();
  const pct = Math.round(progress.ratio * 100);
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-etiqueta uppercase text-bosque">Tu recorrido</p>
          <p className="mt-1 text-[1.0625rem] text-tinta numero-tabular" aria-live="polite">
            Pregunta <span className="font-normal">{pad2(progress.position)}</span> de {pad2(progress.total)}
          </p>
        </div>
        <p className="pb-0.5 text-sm text-tinta-suave numero-tabular">
          {progress.answered} {progress.answered === 1 ? "respondida" : "respondidas"}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Progreso del recorrido"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}% · ${progress.answered} de ${progress.total} respondidas`}
        className="relative mt-3 h-2.5 rounded-full bg-arena/70"
      >
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-salvia-doc"
          initial={false}
          animate={{ width: `${Math.max(pct, 2)}%` }}
          transition={{ duration: reduce ? 0 : DURACION.larga, ease: EASE_RESPIRO }}
        >
          {/* La semilla: un punto que respira al final del avance. */}
          <span aria-hidden className="absolute top-1/2 right-0 h-4 w-4 translate-x-1/2 -translate-y-1/2">
            <span className="respira absolute inset-0 rounded-full bg-lima ring-2 ring-salvia-doc" />
          </span>
        </motion.div>
      </div>

      <ol className="mt-2.5 flex items-center gap-[3px]" aria-label="Mapa del recorrido">
        {progress.steps.map((state, i) => {
          const reachable = i <= furthest && state !== "current";
          return (
            <li key={i} className="flex-1">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onJump(i)}
                aria-label={`Pregunta ${i + 1}: ${STEP_LABEL[state]}${reachable ? ". Ir a esta pregunta" : ""}`}
                aria-current={state === "current" ? "step" : undefined}
                className="group flex h-6 w-full items-center justify-center rounded-sm disabled:cursor-default"
              >
                <span
                  className={`block h-1.5 w-full max-w-5 rounded-full transition-colors duration-[400ms] motion-reduce:transition-none ${
                    state === "current"
                      ? "bg-bosque"
                      : state === "answered"
                        ? "bg-salvia-doc/70 group-enabled:group-hover:bg-salvia-doc"
                        : state === "skipped"
                          ? "border border-dashed border-cielo bg-transparent"
                          : "bg-arena"
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-1 text-sm text-tinta-suave">{remainingCopy(progress)}</p>
    </div>
  );
}
