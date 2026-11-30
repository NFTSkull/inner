"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { DURACION, EASE_RESPIRO } from "@/lib/breath";
import { LIMITS, textLimit, type AnswerValue, type ChoiceAnswer, type MultiAnswer, type Question } from "@/lib/surveys/schema";

type FieldProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue | undefined) => void;
  /** Activación explícita con puntero, incluso de una opción ya marcada. */
  onCommit?: (value: AnswerValue) => void;
  /** id del párrafo de error, para aria-describedby. */
  errorId?: string;
  invalid?: boolean;
  /** Enter en un campo de una línea: continuar. */
  onSubmitShortcut?: () => void;
};

/* ------------------------------------------------------------------ */
/* Fila seleccionable: toda la superficie es el <label>.               */
/* ------------------------------------------------------------------ */

function OptionRow({
  type,
  name,
  label,
  checked,
  onToggle,
  onCommit,
  note,
  describedBy,
}: {
  type: "radio" | "checkbox";
  name: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
  onCommit?: () => void;
  note?: string;
  describedBy?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.label
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ duration: DURACION.corta, ease: EASE_RESPIRO }}
      className={`group relative flex min-h-14 cursor-pointer items-start gap-3.5 rounded-[14px_12px_16px_12px] border px-4 py-3.5 text-[1.0625rem] leading-snug transition-[background-color,border-color,color,box-shadow] duration-[400ms] ease-[var(--ease-respiro)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-azul-hondo motion-reduce:transition-none ${
        checked
          ? "border-bosque bg-lima/45 text-tinta shadow-[inset_0_0_0_1px_var(--color-bosque)]"
          : "border-tierra/15 bg-papel text-tinta hover:border-tierra/35 hover:bg-crema/45"
      }`}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onToggle}
        onClick={e => { if (e.detail > 0) onCommit?.(); }}
        aria-describedby={describedBy}
        className="peer sr-only"
      />
      <Indicator type={type} checked={checked} />
      <span className="min-w-0 flex-1 pt-px">
        <span className={checked ? "font-normal" : undefined}>{label}</span>
        {note && <span className="mt-1 block text-sm text-tinta-suave">{note}</span>}
      </span>
    </motion.label>
  );
}

function Indicator({ type, checked }: { type: "radio" | "checkbox"; checked: boolean }) {
  const reduce = useReducedMotion();
  const shape = type === "radio" ? "rounded-full" : "rounded-[6px]";
  return (
    <span
      aria-hidden
      className={`mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center border-[1.5px] ${shape} transition-colors duration-[400ms] ease-[var(--ease-respiro)] motion-reduce:transition-none ${
        checked ? "border-bosque bg-bosque" : "border-tierra/35 bg-papel group-hover:border-tierra/60"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 overflow-visible" fill="none">
        {type === "radio" ? (
          <motion.circle
            cx={12}
            cy={12}
            r={5.5}
            fill="var(--color-papel)"
            initial={false}
            animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : DURACION.corta, ease: EASE_RESPIRO }}
          />
        ) : (
          <motion.path
            d="M5 12.5 L10 17 L19 7.5"
            stroke="var(--color-papel)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : DURACION.corta, ease: EASE_RESPIRO }}
          />
        )}
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* “Otro”: se despliega con altura natural, sin brincos.               */
/* ------------------------------------------------------------------ */

function OtherField({
  show,
  id,
  value,
  onChange,
  invalid,
  errorId,
  autoFocus,
}: {
  show: boolean;
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  errorId?: string;
  autoFocus: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (show && autoFocus) {
      const t = setTimeout(() => {
        ref.current?.focus({ preventScroll: true });
        // Centrado: nunca queda bajo la barra fija de Continuar.
        ref.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      }, reduce ? 0 : DURACION.larga * 1000);
      return () => clearTimeout(t);
    }
  }, [show, autoFocus, reduce]);
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="otro"
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={{ duration: DURACION.larga, ease: EASE_RESPIRO }}
          className="overflow-hidden"
        >
          <div className="pt-4">
            <label htmlFor={id} className="mb-2 block text-[0.95rem] font-normal text-tinta">
              Cuéntame un poco más…
            </label>
            <textarea
              ref={ref}
              id={id}
              rows={2}
              value={value}
              maxLength={LIMITS.other}
              onChange={e => onChange(e.target.value)}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              placeholder="Te leo…"
              className={`block w-full scroll-mb-44 resize-none rounded-[14px_12px_16px_12px] border bg-crema/30 px-4 py-3 text-base text-tinta placeholder:text-tinta-suave/70 [field-sizing:content] min-h-[4.5rem] focus:border-bosque focus:outline-none focus-visible:outline-2 focus-visible:outline-azul-hondo ${
                invalid ? "border-tierra" : "border-tierra/20"
              }`}
            />
            <Counter value={value.length} max={LIMITS.other} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Counter({ value, max }: { value: number; max: number }) {
  const near = value > max * 0.85;
  return (
    <p className={`mt-1.5 ml-auto text-right text-xs numero-tabular ${near ? "text-tierra" : "text-tinta-suave/80"}`} aria-live={near ? "polite" : "off"}>
      {value} / {max}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Selección única                                                     */
/* ------------------------------------------------------------------ */

export function ChoiceField({ question: q, value, onChange, onCommit, invalid, errorId }: FieldProps) {
  const options = q.options ?? [];
  const selected = typeof value === "string" ? value : (value as ChoiceAnswer | undefined)?.selected;
  const other = typeof value === "object" ? (value as ChoiceAnswer).other ?? "" : "";
  const userPicked = useRef(false);
  const pick = (o: string) => {
    userPicked.current = true;
    if (!q.otherOption) return onChange(o);
    onChange(o === q.otherOption ? { selected: o, other } : { selected: o });
  };
  return (
    <div role="radiogroup" aria-labelledby={`${q.id}-label`} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}>
      <OptionGrid count={options.length}>
        {options.map(o => (
          <OptionRow key={o} type="radio" name={q.id} label={o} checked={selected === o} onToggle={() => pick(o)} onCommit={q.otherOption ? undefined : () => onCommit?.(o)} />
        ))}
      </OptionGrid>
      {q.otherOption && (
        <OtherField
          show={selected === q.otherOption}
          id={`${q.id}-otro`}
          value={other}
          onChange={t => onChange({ selected: q.otherOption!, other: t })}
          invalid={invalid}
          errorId={errorId}
          autoFocus={userPicked.current}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Selección múltiple, con Otro y opciones excluyentes                  */
/* ------------------------------------------------------------------ */

export function toggleMulti(q: Question, current: MultiAnswer | undefined, option: string): MultiAnswer | undefined {
  const exclusive = q.exclusiveOptions ?? [];
  const selected = current?.selected ?? [];
  let next: string[];
  if (selected.includes(option)) next = selected.filter(s => s !== option);
  else if (exclusive.includes(option)) next = [option];
  else next = [...selected.filter(s => !exclusive.includes(s)), option];
  if (!next.length) return undefined;
  const keepOther = q.otherOption && next.includes(q.otherOption);
  return keepOther ? { selected: next, other: current?.other ?? "" } : { selected: next };
}

export function MultiField({ question: q, value, onChange, invalid, errorId }: FieldProps) {
  const options = q.options ?? [];
  const current = typeof value === "object" ? (value as MultiAnswer) : undefined;
  const selected = current?.selected ?? [];
  const exclusive = q.exclusiveOptions ?? [];
  const userPicked = useRef(false);
  return (
    <div role="group" aria-labelledby={`${q.id}-label`} aria-describedby={[`${q.id}-hint`, invalid ? errorId : ""].filter(Boolean).join(" ")}>
      <OptionGrid count={options.length}>
        {options.map(o => (
          <OptionRow
            key={o}
            type="checkbox"
            name={q.id}
            label={o}
            checked={selected.includes(o)}
            note={exclusive.includes(o) ? "Al elegirla, se desmarcan las demás." : undefined}
            onToggle={() => {
              userPicked.current = true;
              onChange(toggleMulti(q, current, o));
            }}
          />
        ))}
      </OptionGrid>
      {q.otherOption && (
        <OtherField
          show={selected.includes(q.otherOption)}
          id={`${q.id}-otro`}
          value={current?.other ?? ""}
          onChange={t => onChange({ selected, other: t })}
          invalid={invalid}
          errorId={errorId}
          autoFocus={userPicked.current}
        />
      )}
    </div>
  );
}

/** Columnas en desktop solo cuando la lista es larga; móvil siempre una. */
function OptionGrid({ count, children }: { count: number; children: ReactNode }) {
  return <div className={`grid gap-2.5 ${count > 8 ? "md:grid-cols-2" : ""}`}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Escala 1–5 con descripción por punto                                 */
/* ------------------------------------------------------------------ */

export function ScaleField({ question: q, value, onChange, onCommit, invalid, errorId }: FieldProps) {
  const reduce = useReducedMotion();
  const labels = q.scaleLabels ?? ["Muy bajo", "Bajo", "Medio", "Alto", "Muy alto"];
  return (
    <div role="radiogroup" aria-labelledby={`${q.id}-label`} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}>
      <div className="grid gap-2.5 sm:grid-cols-5 sm:gap-2">
        {labels.map((label, i) => {
          const n = i + 1;
          const checked = value === n;
          return (
            <motion.label
              key={n}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ duration: DURACION.corta, ease: EASE_RESPIRO }}
              className={`relative flex min-h-14 cursor-pointer items-center gap-4 rounded-[14px_12px_16px_12px] border px-4 py-3 transition-[background-color,border-color,color] duration-[400ms] ease-[var(--ease-respiro)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-azul-hondo motion-reduce:transition-none sm:min-h-[9.5rem] sm:flex-col sm:items-center sm:justify-start sm:gap-3 sm:px-2.5 sm:pt-5 sm:pb-4 sm:text-center ${
                checked ? "border-bosque bg-bosque text-papel" : "border-tierra/15 bg-papel text-tinta hover:border-tierra/35 hover:bg-crema/45"
              }`}
            >
              <input type="radio" name={q.id} checked={checked} onChange={() => onChange(n)} onClick={e => { if (e.detail > 0) onCommit?.(n); }} className="sr-only" />
              <span
                aria-hidden
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] text-xl numero-tabular transition-colors duration-[400ms] motion-reduce:transition-none ${
                  checked ? "border-papel/70 text-papel" : "border-tierra/25 text-tierra"
                }`}
              >
                {n}
              </span>
              <span className={`text-[0.98rem] leading-snug ${checked ? "font-normal" : ""}`}>
                <span className="sr-only">{n} — </span>
                {label}
              </span>
            </motion.label>
          );
        })}
      </div>
      <div aria-hidden className="mt-3 hidden items-center gap-3 px-1 text-xs uppercase tracking-[0.14em] text-tinta-suave sm:flex">
        <span>Menos</span>
        <span className="h-px flex-1 bg-gradient-to-r from-tierra/10 via-salvia-doc/40 to-bosque/50" />
        <span>Más</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Respuesta abierta                                                    */
/* ------------------------------------------------------------------ */

export function OpenField({ question: q, value, onChange, invalid, errorId, onSubmitShortcut }: FieldProps) {
  const text = typeof value === "string" ? value : "";
  const max = textLimit(q);
  const common = {
    id: `${q.id}-campo`,
    value: text,
    maxLength: max,
    placeholder: "Te leo…",
    "aria-labelledby": `${q.id}-label`,
    "aria-invalid": invalid || undefined,
    "aria-describedby": [`${q.id}-contador`, invalid ? errorId : ""].filter(Boolean).join(" "),
    className: `block w-full scroll-mb-44 rounded-[18px_14px_20px_16px] border bg-crema/25 px-5 py-4 text-[1.0625rem] leading-relaxed text-tinta placeholder:text-tinta-suave/60 transition-colors duration-[400ms] focus:border-bosque focus:bg-papel focus:outline-none focus-visible:outline-2 focus-visible:outline-azul-hondo motion-reduce:transition-none ${
      invalid ? "border-tierra" : "border-tierra/20"
    }`,
  };
  return (
    <div>
      {q.type === "text" ? (
        <input
          {...common}
          type="text"
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmitShortcut?.();
            }
          }}
        />
      ) : (
        <textarea
          {...common}
          rows={5}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSubmitShortcut?.();
            }
          }}
          className={common.className + " min-h-[10rem] resize-y [field-sizing:content] max-h-[60svh]"}
        />
      )}
      <div id={`${q.id}-contador`} className="flex items-start justify-between gap-4">
        <p className="mt-1.5 hidden text-xs text-tinta-suave/80 sm:block">Escribe con calma; puedes volver a esta respuesta.</p>
        <Counter value={text.length} max={max} />
      </div>
    </div>
  );
}

export function AnswerField(props: FieldProps) {
  switch (props.question.type) {
    case "choice":
      return <ChoiceField {...props} />;
    case "multi":
      return <MultiField {...props} />;
    case "rating":
      return <ScaleField {...props} />;
    default:
      return <OpenField {...props} />;
  }
}
