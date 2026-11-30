import type { Metadata } from "next";
import { adminData } from "@/lib/surveys/admin";
import { validToken } from "@/lib/surveys/schema";
import type { Question } from "@/lib/surveys/schema";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Administración de encuestas · Inner Flow",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer"};
const field="w-full rounded-xl border border-tierra/25 bg-papel px-4 py-3 font-normal text-tinta";
const button="inline-flex min-h-12 items-center justify-center rounded-full bg-tierra px-6 py-3 font-normal text-papel hover:bg-tinta";
const date=(value:string)=>new Intl.DateTimeFormat("es-MX",{timeZone:"America/Monterrey",dateStyle:"medium",timeStyle:"short"}).format(new Date(value));

export default async function AdminPage({searchParams}:{searchParams:Promise<{error?:string;survey?:string;page?:string}>}) {
  const query=await searchParams;
  const selectedId=typeof query.survey==="string"&&validToken(query.survey)?query.survey:undefined;
  const page=Math.min(10000,Math.max(0,Math.floor(Number(query.page)||0)));
  let data: Awaited<ReturnType<typeof adminData>> | undefined;
  let unavailable=false;
  try { data=await adminData(selectedId,page); } catch {unavailable=true;}
  return <main className="min-h-svh bg-crema px-5 py-10 sm:px-8 sm:py-14">
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3"><span className="font-display text-3xl text-tierra">Inner Flow</span><span className="text-etiqueta uppercase text-bosque">Área privada</span></header>
      {unavailable?<section className="rounded-[26px] bg-papel p-8"><h1 className="text-2xl font-normal">No pudimos cargar el panel.</h1><p className="mt-3">Intenta de nuevo más tarde.</p></section>:!data?<section className="mx-auto max-w-md overflow-hidden rounded-[26px] bg-papel shadow-papel">
        <div className="h-2 bg-salvia-doc"/><div className="p-7 sm:p-10"><p className="text-etiqueta uppercase text-bosque">Solo administración</p><h1 className="mt-3 text-3xl font-normal tracking-tight">Tus encuestas</h1><p className="mt-3 text-tinta-suave">Inicia sesión con la cuenta autorizada para consultar las respuestas.</p>
        <form action="/encuestas/admin/login" method="post" className="mt-7 space-y-5">
          <div><label htmlFor="email" className="mb-2 block font-normal">Correo electrónico</label><input id="email" name="email" type="email" autoComplete="username" required maxLength={254} className={field}/></div>
          <div><label htmlFor="password" className="mb-2 block font-normal">Contraseña</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={1024} className={field}/></div>
          {query.error&&<p role="alert" className="text-sm font-normal text-red-800">No pudimos iniciar sesión. Revisa tus datos y permisos.</p>}
          <button className={button+" w-full"}>Entrar al panel →</button>
        </form></div></section>:<>
        <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl font-normal tracking-tight">Respuestas</h1><form action="/encuestas/admin/logout" method="post"><button className="rounded-full border border-tierra/30 px-5 py-2.5 font-normal">Cerrar sesión</button></form></div>
        <div className="mt-6 flex flex-wrap gap-2">{data.surveys.map(s=><a key={s.id} href={"/encuestas/admin?survey="+s.id} className={"rounded-full border px-4 py-2 font-normal "+(s.id===data.selected?.id?"border-bosque bg-bosque text-papel":"border-tierra/25 bg-papel")}>{s.title}</a>)}</div>
        {data.selected?<><section className="mt-7 rounded-[24px] bg-papel p-6 shadow-papel sm:p-8"><div className="flex flex-wrap items-start justify-between gap-5"><div><p className="text-etiqueta uppercase text-bosque">{data.selected.active?"Encuesta abierta":"Borrador / cerrada"}</p><h2 className="mt-2 text-2xl font-normal">{data.selected.title}</h2><p className="mt-3 text-tinta-suave">{data.selected.questions.length} preguntas</p></div><div><p className="text-5xl font-normal text-bosque">{data.count}</p><p className="mt-1 text-sm">Respuestas recibidas</p></div></div>{data.selected.active&&<div className="mt-6 border-t border-tierra/15 pt-4"><p className="text-sm font-normal">Enlace para compartir</p><a href={"/encuestas/"+data.selected.id} className="mt-2 block break-all underline underline-offset-4" target="_blank" rel="noreferrer">https://www.innerflow.com.mx/encuestas/{data.selected.id}</a></div>}</section>
        <section aria-label="Respuestas individuales" className="mt-6 space-y-3">{data.responses.length===0?<p className="rounded-[24px] bg-papel p-8 text-tinta-suave">Todavía no hay respuestas en esta página.</p>:data.responses.map((r,i)=><details key={r.id} className="rounded-[20px] border border-tierra/10 bg-papel p-5 sm:p-6"><summary className="cursor-pointer font-normal">Respuesta {Math.max(1,data.count-page*50-i)} · {date(r.submitted_at)}</summary><dl className="mt-5 space-y-4">{data.selected?.questions.map((q:Question)=><div key={q.id}><dt className="font-normal">{q.label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-tinta-suave">{r.answers[q.id]===undefined?"Sin respuesta":String(r.answers[q.id])}</dd></div>)}</dl></details>)}</section>
        <div className="mt-6 flex justify-between gap-4">{page>0?<a className="underline" href={"/encuestas/admin?survey="+data.selected.id+"&page="+(page-1)}>← Anterior</a>:<span/>}{(page+1)*50<data.count&&<a className="underline" href={"/encuestas/admin?survey="+data.selected.id+"&page="+(page+1)}>Siguiente →</a>}</div></>:<p className="mt-8">No hay encuestas configuradas.</p>}
      </>}
    </div>
  </main>;
}
