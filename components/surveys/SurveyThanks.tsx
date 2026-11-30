"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { enlaceReserva } from "@/lib/data/sesiones";
import { IsotipoTrazo } from "@/components/ui/IsotipoTrazo";
import { Confeti } from "@/components/surveys/Confeti";
import { RewardTicket, type TicketData } from "@/components/surveys/RewardTicket";
import { REWARD_COPY, formatIssued, rewardWhatsappMessage, type RewardCopy } from "@/lib/surveys/reward";
import type { SurveySettings } from "@/lib/surveys/schema";

export type IssuedReward = { code: string; issuedAt: string };

const DEFAULT_THANKS = {
  title: "Gracias por ser parte de esto.",
  paragraphs: ["Tus respuestas se guardaron. Gracias por compartir tu experiencia con Inner Flow."],
};

/**
 * Momento de gratitud. Solo se monta después de que la API confirmó que la
 * base guardó la respuesta. Con folio: confeti breve, ticket y acciones.
 * Sin folio (regalo desactivado o base sin migrar): agradecimiento clásico.
 */
export function SurveyThanks({ settings, surveyTitle, reward }: { settings: SurveySettings; surveyTitle: string; reward: IssuedReward | null }) {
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

  const withReward = !!reward && settings.reward?.enabled !== false;
  const thanks = { ...DEFAULT_THANKS, ...settings.thanks };
  const copy: RewardCopy = { ...REWARD_COPY, ...stripEmpty(settings.reward) };
  const title = withReward ? copy.headline : thanks.title;
  const paragraphs = withReward ? [copy.body] : thanks.paragraphs?.length ? thanks.paragraphs : DEFAULT_THANKS.paragraphs;

  const enter = (delay: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: DURACION.corta } }
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: DURACION.larga, ease: EASE_RESPIRO, delay } };

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[34rem] flex-col items-center justify-center px-5 py-12 text-center sm:px-8 sm:py-16">
      {withReward && <Confeti />}

      <div className="relative h-20 w-20">
        <IsotipoTrazo dibujado={drawn || reduce ? 1 : 0} className="encuesta-trazo absolute inset-0 h-full w-full text-tierra" titulo="Inner Flow" />
        <motion.span
          aria-hidden
          className="absolute -right-2 -bottom-1 grid h-8 w-8 place-items-center rounded-full bg-salvia-doc text-papel shadow-papel"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: DURACION.larga, ease: EASE_RESPIRO, delay: reduce ? 0 : 1.1 }}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <motion.path
              d="M5 12.5 L10 17 L19 7.5"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: DURACION.corta, ease: EASE_RESPIRO, delay: reduce ? 0 : 1.3 }}
            />
          </svg>
        </motion.span>
      </div>

      <motion.h1 {...enter(0.35)} tabIndex={-1} id="gracias" className="firma-trazo mt-8 text-[clamp(2.1rem,8vw,3.2rem)] leading-[1.08] text-tierra outline-none">
        {title}
      </motion.h1>

      <svg aria-hidden viewBox="0 0 240 24" className="mt-3 h-5 w-44 text-salvia-doc" fill="none">
        <motion.path
          d="M4 14 C 40 4, 70 22, 110 12 C 140 5, 160 18, 186 12 C 200 9, 214 6, 222 10 C 228 13, 226 19, 220 18 C 214 17, 216 9, 224 8 C 230 7, 234 10, 236 12"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: DURACION.velo * 1.5, ease: EASE_RESPIRO, delay: reduce ? 0 : 0.6 }}
        />
      </svg>

      <motion.div {...enter(0.6)} className="mt-6 space-y-4 text-[1.0625rem] leading-[1.7] text-tinta sm:text-[1.15rem]">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </motion.div>

      {withReward && reward && <RewardBlock reward={reward} copy={copy} surveyTitle={surveyTitle} />}

      {(thanks.signoff || thanks.signature) && (
        <motion.p {...enter(withReward ? 1.6 : 1.15)} className="firma-trazo mt-10 text-[1.35rem] leading-snug text-bosque">
          {thanks.signoff}
          {thanks.signoff && <br />}
          {thanks.signature}
        </motion.p>
      )}
    </div>
  );
}

function stripEmpty(r: SurveySettings["reward"] | undefined): Partial<RewardCopy> {
  if (!r) return {};
  return Object.fromEntries((Object.keys(REWARD_COPY) as (keyof RewardCopy)[]).filter(k => typeof r[k] === "string" && r[k]).map(k => [k, r[k]]));
}

type Status = { tone: "ok" | "error"; text: string } | null;

function RewardBlock({ reward, copy, surveyTitle }: { reward: IssuedReward; copy: RewardCopy; surveyTitle: string }) {
  const reduce = useReducedMotion();
  const data: TicketData = { code: reward.code, issuedLabel: formatIssued(reward.issuedAt), surveyTitle, copy };
  const blob = useRef<Promise<Blob> | null>(null);
  const [busy, setBusy] = useState<"save" | "download" | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const image = useCallback(() => {
    if (!blob.current) {
      blob.current = import("@/lib/surveys/ticket-image").then(m => m.renderTicketPng(data));
      blob.current.catch(() => (blob.current = null));
    }
    return blob.current;
    // El ticket no cambia durante la vida de la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reward.code]);

  // Pre-render discreto: iOS exige que share() ocurra dentro del gesto del usuario.
  useEffect(() => {
    const t = setTimeout(() => void image().catch(() => undefined), 1800);
    return () => clearTimeout(t);
  }, [image]);

  const fileName = `inner-flow-${reward.code.toLowerCase()}.png`;

  const download = async () => {
    setBusy("download");
    setStatus(null);
    try {
      const b = await image();
      const url = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatus({ tone: "ok", text: "Tu ticket se descargó." });
    } catch {
      setStatus({ tone: "error", text: "No pudimos generar la imagen. Toma una captura de pantalla del ticket; tu folio es válido." });
    } finally {
      setBusy(null);
    }
  };

  /** Hoja de compartir nativa (Guardar en Fotos en iOS/Android); si no existe, descarga. */
  const save = async () => {
    setBusy("save");
    setStatus(null);
    try {
      const b = await image();
      const file = new File([b], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: copy.title });
        setStatus({ tone: "ok", text: "Listo. Elige “Guardar imagen” para tenerlo en tus fotos." });
      } else {
        setBusy(null);
        await download();
        return;
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setStatus({ tone: "error", text: "No pudimos abrir las opciones para guardar. Usa “Descargar ticket”." });
    } finally {
      setBusy(null);
    }
  };

  const whatsapp = enlaceReserva(rewardWhatsappMessage(reward.code));
  const fade = (delay: number) =>
    reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 } } : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: DURACION.larga, ease: EASE_RESPIRO, delay } };

  return (
    <>
      <motion.p {...fade(0.8)} className="mt-4 text-[0.98rem] leading-relaxed text-tinta-suave">
        {copy.note}
      </motion.p>

      <div className="mt-9 flex w-full justify-center px-1">
        <RewardTicket {...data} delay={0.9} />
      </div>

      <motion.div {...fade(1.25)} className="mt-8 grid w-full max-w-[26rem] gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <ActionButton onClick={save} busy={busy === "save"} disabled={!!busy} icon={<SaveIcon />}>
            Guardar imagen
          </ActionButton>
          <ActionButton onClick={download} busy={busy === "download"} disabled={!!busy} icon={<DownloadIcon />}>
            Descargar ticket
          </ActionButton>
        </div>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="pildora min-h-14 px-6 text-[1.0625rem]">
          <WhatsappIcon />
          Enviar a WhatsApp
        </a>
      </motion.div>

      <p aria-live="polite" className={`mt-3 min-h-[1.5rem] text-sm ${status?.tone === "error" ? "text-tierra" : "text-tinta-suave"}`}>
        {status?.text}
      </p>
    </>
  );
}

function ActionButton({ children, onClick, busy, disabled, icon }: { children: React.ReactNode; onClick: () => void; busy: boolean; disabled: boolean; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy}
      className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border-[1.5px] border-tierra/30 bg-papel/70 px-3 text-[0.95rem] font-normal text-tierra transition-colors duration-[400ms] ease-[var(--ease-respiro)] hover:border-tierra hover:bg-papel disabled:opacity-60 motion-reduce:transition-none"
    >
      {busy ? <span aria-hidden className="respira h-2 w-2 rounded-full bg-salvia-doc" /> : icon}
      {children}
    </button>
  );
}

const iconProps = { viewBox: "0 0 24 24", className: "h-[1.05rem] w-[1.05rem] shrink-0", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

function SaveIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M20.5 15.5 15.5 11 7 19.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
    </svg>
  );
}

function WhatsappIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.8 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
