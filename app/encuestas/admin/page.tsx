import type { Metadata } from "next";
import Image from "next/image";
import { adminData, type AdminSurvey, type ResponseRow } from "@/lib/surveys/admin";
import { questionStats, type OptionCount, type QuestionStats, type TextEntry } from "@/lib/surveys/analytics";
import { answerToText, otherText, selectedOptions, validToken } from "@/lib/surveys/schema";
import { pad2 } from "@/lib/surveys/progress";
import { CopyLink } from "@/components/surveys/CopyLink";
import { REWARD_CHANNELS, REWARD_CHANNEL_LABEL, REWARD_STATUS_LABEL, normalizeRewardCode, type RewardChannel, type RewardStatus } from "@/lib/surveys/reward";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Administración de encuestas · Inner Flow",
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  referrer: "no-referrer",
};

const SITE = "https://www.innerflow.com.mx";
const PER_PAGE = 25;
const VIEWS = [
  { id: "resumen", label: "Resumen" },
  { id: "preguntas", label: "Resultados por pregunta" },
  { id: "respuestas", label: "Respuestas individuales" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const field = "w-full rounded-[10px] border border-tierra/25 bg-papel px-4 py-3 font-normal text-tinta focus:border-bosque";
const date = (value: string) =>
  new Intl.DateTimeFormat("es-MX", { timeZone: "America/Monterrey", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const TYPE_LABEL = { choice: "Selección única", multi: "Selección múltiple", rating: "Escala 1–5", text: "Respuesta abierta", textarea: "Respuesta abierta" } as const;

type Query = { error?: string; survey?: string; page?: string; view?: string; r?: string; folio?: string; regalo?: string };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const surveyId = typeof query.survey === "string" && validToken(query.survey) ? query.survey : undefined;
  const view: View = VIEWS.some(v => v.id === query.view) ? (query.view as View) : "resumen";
  const page = Math.min(10000, Math.max(0, Math.floor(Number(query.page) || 0)));
  const focus = typeof query.r === "string" && validToken(query.r) ? query.r : undefined;
  const folio = typeof query.folio === "string" && query.folio.trim() ? normalizeRewardCode(query.folio.slice(0, 40)) : undefined;
  const notice = query.regalo === "ok" ? "ok" : query.regalo === "error" ? "error" : undefined;

  let data: Awaited<ReturnType<typeof adminData>> | undefined;
  let unavailable = false;
  try {
    data = await adminData(surveyId);
  } catch {
    unavailable = true;
  }

  return (
    <main className="min-h-svh bg-crema px-4 py-8 text-tinta sm:px-8 sm:py-12">
      <div className="mx-auto max-w-[68rem]">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Image src="/inner.png" alt="Inner Flow" width={64} height={64} className="logo-tinta h-12 w-auto" sizes="48px" priority />
            <span className="text-etiqueta uppercase text-bosque">Área privada · Encuestas</span>
          </div>
          {data && (
            <form action="/encuestas/admin/logout" method="post">
              <button className="min-h-11 rounded-full border-[1.5px] border-tierra/30 px-5 font-normal text-tierra hover:border-tierra">Cerrar sesión</button>
            </form>
          )}
        </header>

        {unavailable ? (
          <section className="rounded-[24px_20px_26px_22px] bg-papel p-8 shadow-papel">
            <h1 className="text-2xl font-normal">No pudimos cargar el panel.</h1>
            <p className="mt-3 text-tinta-suave">Intenta de nuevo más tarde.</p>
          </section>
        ) : !data ? (
          <Login error={!!query.error} />
        ) : !data.selected ? (
          <p className="rounded-[24px_20px_26px_22px] bg-papel p-8 shadow-papel">No hay encuestas configuradas.</p>
        ) : (
          <Dashboard surveys={data.surveys} survey={data.selected} responses={data.responses} rewards={data.rewards} view={view} page={page} focus={focus} folio={folio} notice={notice} />
        )}
      </div>
    </main>
  );
}

function Login({ error }: { error: boolean }) {
  return (
    <section className="mx-auto max-w-md overflow-hidden rounded-[24px_20px_26px_22px] bg-papel shadow-papel">
      <div className="h-1.5 bg-salvia-doc" />
      <div className="p-7 sm:p-10">
        <p className="text-etiqueta uppercase text-bosque">Solo administración</p>
        <h1 className="mt-3 text-3xl font-normal tracking-tight">Tus encuestas</h1>
        <p className="mt-3 text-tinta-suave">Inicia sesión con la cuenta autorizada para consultar las respuestas.</p>
        <form action="/encuestas/admin/login" method="post" className="mt-7 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block font-normal">Correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} className={field} />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block font-normal">Contraseña</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={1024} className={field} />
          </div>
          {error && <p role="alert" className="text-sm font-normal text-tierra">No pudimos iniciar sesión. Revisa tus datos y permisos.</p>}
          <button className="pildora min-h-12 w-full px-6">Entrar al panel →</button>
        </form>
      </div>
    </section>
  );
}

function href(survey: string, params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams({ survey });
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, String(v));
  return "/encuestas/admin?" + qs;
}

function Dashboard({
  surveys,
  survey,
  responses,
  view,
  page,
  focus,
  rewards,
  folio,
  notice,
}: {
  surveys: AdminSurvey[];
  survey: AdminSurvey;
  responses: ResponseRow[];
  view: View;
  page: number;
  focus?: string;
  rewards: boolean;
  folio?: string;
  notice?: "ok" | "error";
}) {
  const stats = survey.questions.map(q => questionStats(q, responses));
  return (
    <>
      {surveys.length > 1 && (
        <nav aria-label="Encuestas" className="mb-6 flex flex-wrap gap-2">
          {surveys.map(s => (
            <a
              key={s.id}
              href={href(s.id, { view })}
              aria-current={s.id === survey.id ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-normal ${s.id === survey.id ? "border-bosque bg-bosque text-papel" : "border-tierra/20 bg-papel hover:border-tierra/50"}`}
            >
              {s.title || "Sin título"} {!s.active && <span className="opacity-70">· cerrada</span>}
            </a>
          ))}
        </nav>
      )}

      <section className="flex flex-wrap items-end justify-between gap-6 border-b border-tierra/15 pb-7">
        <div>
          <p className="flex items-center gap-2 text-etiqueta uppercase">
            <span aria-hidden className={`h-2 w-2 rounded-full ${survey.active ? "bg-salvia-doc" : "bg-arena-hondo"}`} />
            <span className={survey.active ? "text-bosque" : "text-tinta-suave"}>{survey.active ? "Abierta" : "Cerrada"}</span>
          </p>
          <h1 className="mt-2 text-[clamp(2rem,5vw,3rem)] leading-tight font-light tracking-[-0.03em]">{survey.title}</h1>
        </div>
        <a href={`/encuestas/admin/export?survey=${survey.id}`} className="min-h-11 rounded-full border-[1.5px] border-bosque px-5 py-2.5 font-normal text-bosque hover:bg-bosque hover:text-papel" download>
          Exportar CSV ↓
        </a>
      </section>

      <nav aria-label="Vistas del panel" className="mt-6 flex gap-1 overflow-x-auto rounded-full border border-tierra/10 bg-papel/70 p-1 sm:inline-flex">
        {VIEWS.map(v => (
          <a
            key={v.id}
            href={href(survey.id, { view: v.id })}
            aria-current={v.id === view ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-[0.95rem] whitespace-nowrap ${v.id === view ? "bg-tierra font-normal text-papel" : "text-tinta hover:bg-crema"}`}
          >
            {v.label}
          </a>
        ))}
      </nav>

      <div className="mt-8">
        {view === "resumen" && <Summary survey={survey} responses={responses} stats={stats} rewards={rewards} />}
        {view === "preguntas" && <Results stats={stats} survey={survey} />}
        {view === "respuestas" && <Individual survey={survey} responses={responses} page={page} focus={focus} rewards={rewards} folio={folio} notice={notice} />}
      </div>
    </>
  );
}

function Summary({ survey, responses, stats, rewards }: { survey: AdminSurvey; responses: ResponseRow[]; stats: QuestionStats[]; rewards: boolean }) {
  const rating = stats.find((s): s is Extract<QuestionStats, { kind: "rating" }> => s.kind === "rating");
  const link = `${SITE}/encuestas/${survey.id}`;
  return (
    <div className="space-y-6">
      <dl className="grid gap-px overflow-hidden rounded-[24px_20px_26px_22px] bg-tierra/10 shadow-papel sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Respuestas recibidas" value={String(responses.length)} />
        <Stat label="Última respuesta" value={responses[0] ? date(responses[0].submitted_at) : "—"} small />
        {rewards ? (
          <Stat label="Regalos usados" value={String(responses.filter(r => r.reward_status === "claimed").length)} suffix={`/ ${responses.filter(r => r.reward_code).length} tickets`} />
        ) : (
          <Stat label="Preguntas" value={String(survey.questions.length)} />
        )}
        <Stat label={rating ? "Satisfacción promedio" : "Estado"} value={rating ? (rating.average?.toFixed(2) ?? "—") : survey.active ? "Abierta" : "Cerrada"} suffix={rating?.average != null ? "/ 5" : undefined} />
      </dl>

      <section className="rounded-[24px_20px_26px_22px] bg-papel p-6 shadow-papel sm:p-8">
        <h2 className="text-etiqueta uppercase text-bosque">Enlace privado para compartir</h2>
        <p className="mt-2 mb-4 text-sm text-tinta-suave">
          {survey.active
            ? "Quien tenga este enlace puede contestar. No es una autenticación individual: puede reenviarse."
            : "La encuesta está cerrada: el enlace mostrará “no disponible” hasta activarla."}
        </p>
        <CopyLink url={link} />
      </section>

      {rating && (
        <section className="rounded-[24px_20px_26px_22px] bg-papel p-6 shadow-papel sm:p-8">
          <h2 className="text-etiqueta uppercase text-bosque">Experiencia general</h2>
          <p className="mt-2 text-lg">{rating.question.label}</p>
          <RatingBlock stats={rating} />
        </section>
      )}

      {survey.questions.length === 0 && (
        <p className="rounded-[24px_20px_26px_22px] bg-papel p-6 text-tinta-suave shadow-papel">Esta encuesta aún no tiene preguntas configuradas.</p>
      )}
    </div>
  );
}

function Stat({ label, value, suffix, small }: { label: string; value: string; suffix?: string; small?: boolean }) {
  return (
    <div className="bg-papel px-6 py-6">
      <dt className="text-sm text-tinta-suave">{label}</dt>
      <dd className={`mt-2 numero-tabular text-bosque ${small ? "text-xl" : "text-[2.6rem] leading-none"}`}>
        {value}
        {suffix && <span className="ml-1 text-base text-tinta-suave">{suffix}</span>}
      </dd>
    </div>
  );
}

function Bars({ counts, tone }: { counts: OptionCount[]; tone: "salvia" | "bosque" }) {
  return (
    <ul className="mt-5 space-y-3.5">
      {counts.map(c => (
        <li key={c.option}>
          <div className="flex items-baseline justify-between gap-4 text-[0.98rem]">
            <span className="min-w-0">{c.option}</span>
            <span className="shrink-0 numero-tabular text-tinta-suave">
              <span className="font-normal text-tinta">{c.count}</span> · {c.pct}%
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-arena/55" aria-hidden>
            <div className={`h-full rounded-full ${tone === "salvia" ? "bg-salvia-doc" : "bg-bosque"}`} style={{ width: `${Math.min(100, c.pct)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function RatingBlock({ stats }: { stats: Extract<QuestionStats, { kind: "rating" }> }) {
  return (
    <div className="mt-5 grid gap-8 md:grid-cols-[12rem_1fr]">
      <div>
        <p className="numero-tabular text-[3.5rem] leading-none text-bosque">{stats.average?.toFixed(2) ?? "—"}</p>
        <p className="mt-2 text-sm text-tinta-suave">promedio de 1 a 5 · {stats.base} {stats.base === 1 ? "respuesta válida" : "respuestas válidas"}</p>
      </div>
      <Bars counts={stats.distribution} tone="salvia" />
    </div>
  );
}

function Entries({ entries, survey, title }: { entries: TextEntry[]; survey: AdminSurvey; title?: string }) {
  if (!entries.length) return <p className="mt-4 text-tinta-suave">Sin respuestas todavía.</p>;
  return (
    <div className="mt-4">
      {title && <p className="mb-2 text-sm font-normal">{title}</p>}
      <ul className="divide-y divide-tierra/10 border-y border-tierra/10">
        {entries.map(e => (
          <li key={e.responseId + e.text.slice(0, 8)} className="py-4">
            {e.text.length > 280 ? (
              <details className="group">
                <summary className="cursor-pointer list-none whitespace-pre-wrap break-words">
                  <span className="group-open:hidden">{e.text.slice(0, 280)}… <span className="text-sm text-bosque underline underline-offset-4">Leer completo</span></span>
                  <span className="hidden group-open:inline">{e.text}</span>
                </summary>
              </details>
            ) : (
              <p className="whitespace-pre-wrap break-words">{e.text}</p>
            )}
            <p className="mt-2 text-xs text-tinta-suave">
              {date(e.at)} ·{" "}
              <a className="underline underline-offset-4 hover:text-bosque" href={href(survey.id, { view: "respuestas", r: e.responseId }) + `#r-${e.responseId}`}>
                Ver participante
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Results({ stats, survey }: { stats: QuestionStats[]; survey: AdminSurvey }) {
  if (!stats.length) return <p className="text-tinta-suave">Esta encuesta aún no tiene preguntas configuradas.</p>;
  let chapter: string | undefined;
  return (
    <div className="space-y-5">
      {stats.map((s, i) => {
        const q = s.question;
        const newChapter = q.chapter && q.chapter !== chapter;
        chapter = q.chapter ?? chapter;
        return (
          <div key={q.id}>
            {newChapter && <h2 className="mt-10 mb-4 text-etiqueta uppercase text-bosque first:mt-0">{q.chapter}</h2>}
            <section id={q.id} className="rounded-[24px_20px_26px_22px] bg-papel p-6 shadow-papel sm:p-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-tinta-suave">
                <span className="numero-tabular font-normal text-bosque">{pad2(i + 1)}</span>
                <span>{TYPE_LABEL[q.type]}</span>
                {!q.required && <span>· Opcional</span>}
                <span>· {s.base} {s.base === 1 ? "persona respondió" : "personas respondieron"}</span>
              </div>
              <h3 className="mt-2 text-[1.3rem] leading-snug font-normal">{q.label}</h3>

              {(s.kind === "choice" || s.kind === "multi") && (
                <>
                  {s.kind === "multi" && <p className="mt-2 text-sm text-tinta-suave">Porcentaje de quienes respondieron que eligió cada opción. Los porcentajes pueden sumar más de 100%.</p>}
                  <Bars counts={s.counts} tone={s.kind === "multi" ? "bosque" : "salvia"} />
                  {q.otherOption && (
                    <details className="mt-5 rounded-[12px] bg-crema/40 px-4 py-3">
                      <summary className="cursor-pointer font-normal">Textos de “Otro” ({s.others.length})</summary>
                      <Entries entries={s.others} survey={survey} />
                    </details>
                  )}
                </>
              )}
              {s.kind === "rating" && <RatingBlock stats={s} />}
              {s.kind === "text" && <Entries entries={s.entries} survey={survey} />}
            </section>
          </div>
        );
      })}
    </div>
  );
}

function Individual({
  survey,
  responses: all,
  page,
  focus: focusId,
  rewards,
  folio,
  notice,
}: {
  survey: AdminSurvey;
  responses: ResponseRow[];
  page: number;
  focus?: string;
  rewards: boolean;
  folio?: string;
  notice?: "ok" | "error";
}) {
  // Búsqueda por folio: valida un ticket recibido por WhatsApp.
  const responses = folio ? all.filter(r => r.reward_code === folio) : all;
  const focus = folio && responses.length === 1 ? responses[0].id : focusId;
  // Si se llegó desde “Ver participante”, abrir la página que contiene esa respuesta.
  const focusIndex = focus ? responses.findIndex(r => r.id === focus) : -1;
  const current = focusIndex >= 0 ? Math.floor(focusIndex / PER_PAGE) : page;
  const slice = responses.slice(current * PER_PAGE, (current + 1) * PER_PAGE);
  const pages = Math.max(1, Math.ceil(responses.length / PER_PAGE));
  return (
    <div>
      {notice && (
        <p role="status" className={`mb-4 rounded-[14px] px-4 py-3 text-[0.95rem] ${notice === "ok" ? "bg-lima/40 text-bosque" : "bg-papel text-tierra shadow-papel"}`}>
          {notice === "ok" ? "Listo: el estado del regalo se actualizó." : "No pudimos actualizar el regalo. Revisa tu sesión e inténtalo de nuevo."}
        </p>
      )}
      {rewards && (
        <form action="/encuestas/admin" method="get" role="search" className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input type="hidden" name="survey" value={survey.id} />
          <input type="hidden" name="view" value="respuestas" />
          <label htmlFor="folio" className="sr-only">Buscar por folio</label>
          <input
            id="folio"
            name="folio"
            defaultValue={folio}
            placeholder="Validar folio · IF-ENC-XXXXX"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            className="min-h-11 flex-1 rounded-full border border-tierra/20 bg-papel px-5 font-normal uppercase tracking-[0.06em] text-tinta placeholder:normal-case placeholder:tracking-normal placeholder:text-tinta-suave/70 focus:border-bosque"
          />
          <button className="pildora min-h-11 px-6 text-[0.95rem]">Buscar</button>
          {folio && <a href={href(survey.id, { view: "respuestas" })} className="px-2 text-sm text-tinta-suave underline underline-offset-4">Ver todas</a>}
        </form>
      )}
      {!responses.length ? (
        <p className="rounded-[24px_20px_26px_22px] bg-papel p-8 text-tinta-suave shadow-papel">
          {folio ? `No encontramos el folio ${folio} en esta encuesta.` : "Todavía no hay respuestas."}
        </p>
      ) : (
      <>
      <p className="mb-4 text-sm text-tinta-suave numero-tabular">
        {responses.length} {responses.length === 1 ? "respuesta" : "respuestas"} · página {current + 1} de {pages}
      </p>
      <ul className="space-y-3">
        {slice.map(r => {
          const n = all.length - all.indexOf(r);
          return (
            <li key={r.id} id={`r-${r.id}`} className="scroll-mt-6">
              <details open={r.id === focus} className="group rounded-[20px_18px_22px_18px] border border-tierra/10 bg-papel p-5 shadow-papel sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-normal">Participante {pad2(n)}</span>
                    {rewards && r.reward_code && <RewardPill status={r.reward_status ?? "available"} code={r.reward_code} />}
                  </span>
                  <span className="text-sm text-tinta-suave">{date(r.submitted_at)} <span aria-hidden className="ml-2 inline-block transition-transform group-open:rotate-90">›</span></span>
                </summary>
                {rewards && <RewardPanel row={r} surveyId={survey.id} />}
                <dl className="mt-5 grid gap-5 border-t border-tierra/10 pt-5">
                  {survey.questions.map((q, qi) => {
                    const v = r.answers?.[q.id];
                    const other = otherText(v);
                    return (
                      <div key={q.id} className="grid gap-1 sm:grid-cols-[2.5rem_1fr]">
                        <span className="numero-tabular text-sm text-bosque">{pad2(qi + 1)}</span>
                        <div>
                          <dt className="text-[0.95rem] text-tinta-suave">{q.label}</dt>
                          <dd className="mt-1 whitespace-pre-wrap break-words">
                            {v === undefined ? (
                              <span className="text-tinta-suave/70">Sin respuesta</span>
                            ) : q.type === "multi" || (q.type === "choice" && typeof v === "object") ? (
                              <>
                                {selectedOptions(v).join(" · ")}
                                {other && <span className="mt-1 block rounded-[8px] bg-crema/50 px-3 py-1.5 text-[0.95rem]">Otro: {other}</span>}
                              </>
                            ) : (
                              answerToText(q, v)
                            )}
                          </dd>
                        </div>
                      </div>
                    );
                  })}
                </dl>
              </details>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav aria-label="Paginación" className="mt-6 flex justify-between gap-4">
          {current > 0 ? <a className="underline underline-offset-4" href={href(survey.id, { view: "respuestas", page: current - 1 })}>← Anteriores</a> : <span />}
          {current + 1 < pages && <a className="underline underline-offset-4" href={href(survey.id, { view: "respuestas", page: current + 1 })}>Siguientes →</a>}
        </nav>
      )}
      </>
      )}
    </div>
  );
}

function RewardPill({ status, code }: { status: RewardStatus; code: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="numero-tabular tracking-[0.06em] text-bosque" translate="no">{code}</span>
      <span className={`rounded-full px-2.5 py-0.5 text-xs uppercase tracking-[0.12em] ${status === "claimed" ? "bg-arena/70 text-tinta-suave" : "bg-lima/50 text-bosque"}`}>
        {REWARD_STATUS_LABEL[status]}
      </span>
    </span>
  );
}

function RewardPanel({ row, surveyId }: { row: ResponseRow; surveyId: string }) {
  if (!row.reward_code) {
    return <p className="mt-5 border-t border-tierra/10 pt-4 text-sm text-tinta-suave">Respuesta enviada antes de los tickets: sin folio de regalo.</p>;
  }
  const claimed = row.reward_status === "claimed";
  const channel = row.reward_claimed_channel as RewardChannel | null | undefined;
  return (
    <section aria-label="Regalo" className="mt-5 flex flex-col gap-4 rounded-[14px_12px_16px_12px] bg-crema/45 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:flex sm:gap-8">
        <div>
          <dt className="text-tinta-suave">Folio</dt>
          <dd className="numero-tabular text-base tracking-[0.06em] text-bosque" translate="no">{row.reward_code}</dd>
        </div>
        <div>
          <dt className="text-tinta-suave">Estado</dt>
          <dd className="text-base">{REWARD_STATUS_LABEL[claimed ? "claimed" : "available"]}</dd>
        </div>
        {claimed && row.reward_claimed_at && (
          <div className="col-span-2">
            <dt className="text-tinta-suave">Usado</dt>
            <dd className="text-base">
              {date(row.reward_claimed_at)}
              {channel && REWARD_CHANNEL_LABEL[channel] ? ` · ${REWARD_CHANNEL_LABEL[channel]}` : ""}
            </dd>
          </div>
        )}
      </dl>
      <form action="/encuestas/admin/regalo" method="post" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="survey" value={surveyId} />
        <input type="hidden" name="response" value={row.id} />
        {claimed ? (
          <>
            <input type="hidden" name="status" value="available" />
            <button className="min-h-10 rounded-full px-3 text-sm text-tinta-suave underline underline-offset-4 hover:text-tierra">Deshacer: marcar disponible</button>
          </>
        ) : (
          <>
            <input type="hidden" name="status" value="claimed" />
            <label htmlFor={`canal-${row.id}`} className="sr-only">Canal de uso</label>
            <select id={`canal-${row.id}`} name="channel" defaultValue="whatsapp" className="min-h-10 rounded-full border border-tierra/20 bg-papel px-3 text-sm text-tinta">
              {REWARD_CHANNELS.map(c => (
                <option key={c} value={c}>{REWARD_CHANNEL_LABEL[c]}</option>
              ))}
            </select>
            <button className="pildora min-h-10 px-5 text-sm">Marcar como usado</button>
          </>
        )}
      </form>
    </section>
  );
}
