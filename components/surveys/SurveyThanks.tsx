"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { IsotipoTrazo } from "@/components/ui/IsotipoTrazo";
import type { SurveySettings } from "@/lib/surveys/schema";

const DEFAULT_THANKS = {
  title: "Gracias por ser parte de esto.",
  paragraphs: ["Tus respuestas se guardaron. Gracias por compartir tu experiencia con Inner Flow."],
};

/**
 * Momento de gratitud. Solo se monta después de que la API confirmó
 * que la base guardó la respuesta.
 */
export function SurveyThanks({ settings }: { settings: SurveySettings }) {
  const reduce = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    // Lectores de pantalla: anunciar el cierre moviendo el foco al título.
    const focus = setTimeout(() => document.getElementById("gracias")?.focus({ preventScroll: true }), 50);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(focus);
    };
  }, []);
  const thanks = { ...DEFAULT_THANKS, ...settings.thanks };
  const paragraphs = thanks.paragraphs?.length ? thanks.paragraphs : DEFAULT_THANKS.paragraphs;
  const gift = settings.gift;
  const enter = (delay: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: DURACION.corta } }
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: DURACION.larga, ease: EASE_RESPIRO, delay } };

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[40rem] flex-col items-center justify-center px-5 py-14 text-center sm:px-8">
      <div className="relative h-28 w-28">
        <IsotipoTrazo
          dibujado={drawn || reduce ? 1 : 0}
          className="encuesta-trazo absolute inset-0 h-full w-full text-tierra"
          titulo="Inner Flow"
        />
        <motion.span
          aria-hidden
          className="absolute -right-2 -bottom-1 grid h-9 w-9 place-items-center rounded-full bg-salvia-doc text-papel shadow-papel"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: DURACION.larga, ease: EASE_RESPIRO, delay: reduce ? 0 : 1.2 }}
        >
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
            <motion.path
              d="M5 12.5 L10 17 L19 7.5"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: DURACION.corta, ease: EASE_RESPIRO, delay: reduce ? 0 : 1.45 }}
            />
          </svg>
        </motion.span>
      </div>

      <motion.h1 {...enter(0.5)} tabIndex={-1} id="gracias" className="firma-trazo mt-10 text-[clamp(2.2rem,8vw,3.4rem)] leading-[1.08] text-tierra outline-none">
        {thanks.title}
      </motion.h1>

      <svg aria-hidden viewBox="0 0 240 24" className="mt-4 h-5 w-48 text-salvia-doc" fill="none">
        <motion.path
          d="M4 14 C 40 4, 70 22, 110 12 C 140 5, 160 18, 186 12 C 200 9, 214 6, 222 10 C 228 13, 226 19, 220 18 C 214 17, 216 9, 224 8 C 230 7, 234 10, 236 12"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: DURACION.velo * 1.5, ease: EASE_RESPIRO, delay: reduce ? 0 : 0.8 }}
        />
      </svg>

      <motion.div {...enter(0.9)} className="mt-8 space-y-4 text-[1.0625rem] leading-[1.75] text-tinta sm:text-cuerpo-l">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </motion.div>

      {(thanks.signoff || thanks.signature) && (
        <motion.p {...enter(1.15)} className="firma-trazo mt-9 text-[1.5rem] leading-snug text-bosque">
          {thanks.signoff}
          {thanks.signoff && <br />}
          {thanks.signature}
        </motion.p>
      )}

      {/* Desactivado hasta que el propietario confirme cómo se entrega la meditación. */}
      {gift?.enabled && (gift.body || gift.href) && (
        <motion.section {...enter(1.3)} className="tarjeta-papel-b mt-10 w-full px-6 py-7 text-left">
          <h2 className="text-etiqueta uppercase text-bosque">{gift.title ?? "Tu regalo por acompañarnos"}</h2>
          {gift.body && <p className="mt-3 text-tinta">{gift.body}</p>}
          {gift.href && (
            <a href={gift.href} rel="noreferrer noopener" target="_blank" className="pildora mt-5 min-h-12 px-7">
              {gift.cta ?? "Recibir mi meditación →"}
            </a>
          )}
        </motion.section>
      )}
    </div>
  );
}
