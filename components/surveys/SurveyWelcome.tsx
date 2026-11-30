"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { FlowLine } from "@/components/ui/FlowLine";
import type { Survey } from "@/lib/surveys/schema";

/** Separa el título para que Shantell acentúe la última palabra. */
function splitTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return { lead: title, accent: "" };
  return { lead: words.slice(0, -1).join(" "), accent: words[words.length - 1] };
}

export function SurveyWelcome({
  survey,
  hasDraft,
  onStart,
  onRestart,
}: {
  survey: Survey;
  hasDraft: boolean;
  onStart: () => void;
  onRestart: () => void;
}) {
  const reduce = useReducedMotion();
  const { lead, accent } = splitTitle(survey.title);
  const paragraphs = survey.description.split(/\n{2,}/).filter(Boolean);
  const highlights = [`${survey.questions.length} preguntas`, ...(survey.settings.highlights ?? [])];
  const enter = (delay: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: DURACION.corta } }
      : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: DURACION.larga, ease: EASE_RESPIRO, delay } };

  return (
    <div className="mx-auto grid w-full max-w-[72rem] gap-10 px-5 pt-8 pb-14 sm:px-8 lg:min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-16 lg:py-16">
      <div className="relative">
        <motion.div {...enter(0)}>
          <Image src="/inner.png" alt="Inner Flow" width={120} height={120} priority className="logo-tinta h-20 w-auto sm:h-24" sizes="96px" />
        </motion.div>

        <motion.p {...enter(0.08)} className="mt-8 text-etiqueta uppercase text-bosque">
          {survey.settings.eyebrow ?? "Encuesta privada"}
        </motion.p>

        <motion.h1 {...enter(0.14)} className="mt-3 text-[clamp(2.6rem,9vw,4.6rem)] leading-[1.02] font-light tracking-[-0.035em] text-tinta">
          {lead}{" "}
          {accent && (
            <span className="relative inline-block whitespace-nowrap">
              <span className="firma-trazo text-tierra">{accent}</span>
              <svg aria-hidden viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full overflow-visible text-salvia-doc">
                <motion.path
                  d="M3 13 C 40 6, 80 16, 120 10 C 150 6, 175 12, 197 8"
                  stroke="currentColor"
                  strokeWidth={4}
                  strokeLinecap="round"
                  fill="none"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: DURACION.velo, ease: EASE_RESPIRO, delay: reduce ? 0 : 0.5 }}
                />
              </svg>
            </span>
          )}
        </motion.h1>

        {survey.settings.accent && (
          <motion.p {...enter(0.22)} className="firma-trazo mt-6 text-[1.45rem] text-bosque">
            {survey.settings.accent}
          </motion.p>
        )}

        <motion.ul {...enter(0.3)} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] text-tinta-suave">
          {highlights.map(h => (
            <li key={h} className="flex items-center gap-2">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-salvia-doc" />
              {h}
            </li>
          ))}
        </motion.ul>

        {/* En desktop, la acción vive junto al título. */}
        <motion.div {...enter(0.36)} className="mt-9 hidden lg:block">
          <StartActions hasDraft={hasDraft} onStart={onStart} onRestart={onRestart} />
        </motion.div>
      </div>

      <motion.section
        {...enter(0.2)}
        aria-label="Carta de bienvenida"
        className="tarjeta-papel relative overflow-hidden px-6 pt-8 pb-16 sm:px-10 sm:pt-11 sm:pb-20"
      >
        <FlowLine variante="hero" className="absolute right-6 bottom-5 left-6 h-10 w-[calc(100%-3rem)] text-salvia-doc" />
        <div className="relative space-y-5 text-[1.0625rem] leading-[1.75] text-tinta sm:text-cuerpo-l">
          {paragraphs.map((p, i) => (
            <p key={i} className={i === paragraphs.length - 1 ? "text-tinta" : undefined}>
              {p}
            </p>
          ))}
        </div>
      </motion.section>

      <motion.div {...enter(0.3)} className="lg:hidden">
        <StartActions hasDraft={hasDraft} onStart={onStart} onRestart={onRestart} />
      </motion.div>
    </div>
  );
}

function StartActions({ hasDraft, onStart, onRestart }: { hasDraft: boolean; onStart: () => void; onRestart: () => void }) {
  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
      <button type="button" onClick={onStart} className="pildora min-h-14 px-9 text-[1.0625rem]">
        {hasDraft ? "Continuar donde lo dejé →" : "Comenzar →"}
      </button>
      {hasDraft && (
        <button type="button" onClick={onRestart} className="enlace-plumon self-center px-2 py-2 text-[0.95rem] text-tinta-suave">
          Empezar de nuevo
        </button>
      )}
    </div>
  );
}
