"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { forwardRef } from "react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { IsotipoTrazo } from "@/components/ui/IsotipoTrazo";
import type { RewardCopy } from "@/lib/surveys/reward";

export type TicketData = {
  code: string;
  issuedLabel: string;
  surveyTitle: string;
  copy: RewardCopy;
};

/**
 * Ticket de regalo: hoja de papel con perforación, folio y fecha.
 * Es la versión accesible y en pantalla; la imagen descargable se dibuja
 * con el mismo diseño en lib/surveys/ticket-image.ts.
 */
export const RewardTicket = forwardRef<HTMLElement, TicketData & { delay?: number }>(function RewardTicket(
  { code, issuedLabel, surveyTitle, copy, delay = 0 },
  ref,
) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      ref={ref}
      aria-label={`Ticket de regalo: ${copy.title}. Folio ${code}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, rotate: -2.2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: DURACION.velo * 0.8, ease: EASE_RESPIRO, delay: reduce ? 0 : delay }}
      className="relative w-full max-w-[26rem] text-left drop-shadow-[0_18px_40px_rgba(75,58,36,0.12)]"
    >
      {/* Mitad superior: el regalo */}
      <div className="relative overflow-hidden rounded-t-[26px_22px] bg-papel px-6 pt-6 pb-7 sm:px-8 sm:pt-7">
        <div className="flex items-start justify-between gap-4">
          <Image src="/inner.png" alt="Inner Flow" width={72} height={72} className="logo-tinta h-12 w-auto" sizes="56px" />
          <p className="pt-1 text-right text-[0.7rem] uppercase tracking-[0.2em] text-bosque">Ticket de regalo</p>
        </div>
        <h2 className="firma-trazo mt-6 text-[clamp(2.3rem,10vw,2.9rem)] leading-[1.02] text-tierra">{copy.title}</h2>
        <p className="mt-3 text-[0.98rem] leading-relaxed text-tinta-suave">
          Gracias por completar la encuesta <span className="whitespace-nowrap">“{surveyTitle}”</span>
        </p>
        <IsotipoTrazo className="pointer-events-none absolute -right-6 -bottom-8 h-36 w-36 text-salvia-doc opacity-[0.09]" />
      </div>

      {/* Perforación: muescas laterales y línea punteada */}
      <div aria-hidden className="relative h-6 bg-papel">
        <span className="absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-crema" />
        <span className="absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-crema" />
        <span className="absolute top-1/2 right-5 left-5 border-t-[1.5px] border-dashed border-tierra/25" />
      </div>

      {/* Mitad inferior: comprobante */}
      <div className="rounded-b-[22px_26px] bg-[color-mix(in_srgb,var(--color-papel)_82%,var(--color-lima))] px-6 pt-5 pb-6 sm:px-8">
        <p className="text-[0.7rem] uppercase tracking-[0.2em] text-tinta-suave">Folio</p>
        <p className="mt-1 font-normal text-[clamp(1.7rem,7.5vw,2.1rem)] leading-none tracking-[0.08em] text-bosque numero-tabular" translate="no">
          {code}
        </p>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-tierra/10 pt-4">
          <div>
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-tinta-suave">Emitido</p>
            <p className="mt-1 text-[0.98rem] text-tinta">{issuedLabel}</p>
          </div>
          <p className="max-w-[9rem] text-right text-[0.7rem] uppercase leading-snug tracking-[0.14em] text-tinta-suave">{copy.fine}</p>
        </div>
        <p className="mt-4 text-[0.95rem] leading-snug text-tinta">{copy.legend}</p>
      </div>
    </motion.article>
  );
});
