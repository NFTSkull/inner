"use client";
import { useState, useRef, type FormEvent } from "react";
import type { Survey, Answers } from "@/lib/surveys/schema";

const control = "w-full rounded-xl border border-tierra/25 bg-papel px-4 py-3 text-base font-normal text-tinta focus:border-bosque";

export function SurveyForm({survey}:{survey:Survey}) {
  const [answers,setAnswers]=useState<Answers>({});
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState("");
  const responseId=useRef<string | null>(null);
  const complete=survey.questions.filter(q=>answers[q.id]!==undefined && String(answers[q.id]).trim()).length;
  const progress=Math.round(100*complete/survey.questions.length);
  const set=(id:string,value:string|number)=>setAnswers(prev=>({...prev,[id]:value}));
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(busy) return;
    setBusy(true);setError("");
    try {
      responseId.current ??= crypto.randomUUID();
      const r=await fetch("/api/encuestas/"+survey.id,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:responseId.current,answers})});
      if(!r.ok) throw new Error();
      setSent(true);
      window.scrollTo({top:0,behavior:"instant"});
    } catch {setError("No pudimos enviar tus respuestas. Revisa tu conexión y vuelve a intentarlo.");}
    finally {setBusy(false);}
  }
  return <main className="min-h-svh bg-crema px-5 py-10 sm:px-8 sm:py-16">
    <div className="mx-auto max-w-[43rem]">
      <header className="mb-8 flex items-center justify-between gap-3">
        <span className="font-display text-[2rem] leading-none text-tierra">Inner Flow</span>
        <span className="text-xs uppercase tracking-[.13em] text-tinta-suave">Encuesta privada</span>
      </header>
      <section className="overflow-hidden rounded-[26px] border border-tierra/10 bg-papel shadow-papel">
        <div className="h-2 bg-salvia-doc" />
        {sent ? <div role="status" className="px-7 py-16 text-center sm:p-14">
          <span aria-hidden className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lima text-3xl text-bosque">✓</span>
          <h1 className="mt-7 font-display text-[clamp(2.2rem,7vw,3.5rem)] leading-tight text-tierra">¡Gracias por compartir!</h1>
          <p className="mx-auto mt-4 max-w-sm text-cuerpo-l text-tinta-suave">Tus respuestas se han guardado. Gracias por ser parte de Inner Flow.</p>
        </div> : <>
          <div className="border-b border-tierra/10 px-6 pb-7 pt-8 sm:px-10 sm:pt-10">
            <p className="text-etiqueta uppercase text-bosque">Tu voz importa</p>
            <h1 className="mt-3 text-[clamp(2rem,5vw,3rem)] font-normal leading-tight tracking-[-.03em] text-tinta">{survey.title}</h1>
            {survey.description && <p className="mt-4 whitespace-pre-line text-cuerpo-l text-tinta-suave">{survey.description}</p>}
            <div className="mt-6 flex justify-between text-sm text-tinta-suave"><span>{complete} de {survey.questions.length} respondidas</span><span>{progress}%</span></div>
            <div role="progressbar" aria-label="Preguntas respondidas" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-arena"><div style={{width:progress+"%"}} className="h-full rounded-full bg-salvia-doc transition-[width] duration-300 motion-reduce:transition-none" /></div>
          </div>
          <form onSubmit={submit} className="px-6 pb-9 sm:px-10 sm:pb-12">
            {survey.questions.map((q,i)=><fieldset key={q.id} className="border-b border-tierra/10 py-7">
              <legend className="sr-only">{q.label}</legend>
              <label htmlFor={q.type==="text"||q.type==="textarea"?q.id:undefined} className="mb-4 block text-[1.125rem] font-normal leading-snug text-tinta"><span className="mr-2 text-sm text-tinta-suave">{String(i+1).padStart(2,"0")}.</span>{q.label}{q.required?<span aria-hidden className="ml-1 text-tierra">*</span>:<span className="ml-2 text-sm font-light text-tinta-suave">(opcional)</span>}</label>
              {q.type==="text" && <input id={q.id} className={control} value={String(answers[q.id]??"")} onChange={e=>set(q.id,e.target.value)} required={q.required} maxLength={2000} />}
              {q.type==="textarea" && <textarea id={q.id} className={control+" min-h-28 resize-y"} value={String(answers[q.id]??"")} onChange={e=>set(q.id,e.target.value)} required={q.required} maxLength={2000} />}
              {q.type==="choice" && <div className="grid gap-2">{q.options?.map(o=><label key={o} className={"flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 font-normal transition-colors motion-reduce:transition-none "+(answers[q.id]===o?"border-bosque bg-lima/40":"border-tierra/20 hover:bg-crema/50")}><input type="radio" name={q.id} checked={answers[q.id]===o} onChange={()=>set(q.id,o)} required={q.required} className="accent-bosque"/>{o}</label>)}</div>}
              {q.type==="rating" && <><div className="grid grid-cols-5 gap-2">{[1,2,3,4,5].map(n=><label key={n} className={"relative grid min-h-12 cursor-pointer place-items-center rounded-xl border text-xl font-normal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bosque "+(answers[q.id]===n?"border-bosque bg-bosque text-papel":"border-tierra/25 hover:bg-lima/30")}><input className="sr-only" type="radio" name={q.id} value={n} checked={answers[q.id]===n} onChange={()=>set(q.id,n)} required={q.required} /><span>{n}</span></label>)}</div><div className="mt-2 flex justify-between text-xs text-tinta-suave"><span>Muy bajo</span><span>Muy alto</span></div></>}
            </fieldset>)}
            <p className="mt-6 text-sm leading-relaxed text-tinta-suave">Las respuestas no se publican. Se guardan para que el equipo autorizado de Inner Flow pueda revisarlas. No incluyas información sensible innecesaria.</p>
            {error&&<p role="alert" className="mt-4 font-normal text-red-800">{error}</p>}
            <button type="submit" disabled={busy} className="mt-6 min-h-14 w-full rounded-full bg-tierra px-6 py-3 text-base font-normal text-papel transition-colors hover:bg-tinta disabled:opacity-60 motion-reduce:transition-none">{busy?"Enviando…":"Enviar mis respuestas →"}</button>
          </form>
        </>}
      </section>
      <p className="mt-7 text-center text-sm text-tinta-suave">Un espacio para escuchar y seguir creciendo.</p>
    </div>
  </main>;
}
