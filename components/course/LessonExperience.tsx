"use client";
import {useState,useRef,useEffect} from "react";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import {CourseArt} from "./CourseArt";
import {DAYS,type Lesson,type JournalSection} from "@/lib/course/catalog";

const ROOT="/regresa-a-ti";
type Notes=Record<string,string>;
const stages=["Lee y conecta","Haz tu check-in","Tu práctica","Integra y llévalo a tu día"];
const normalize=(s:string)=>s.replace(/^\d{2}\s+/,"").trim();
const prompts=/^(¿|MI CARTA$|MI VACIADO MENTAL|PUEDO RESOLVERLO$|PUEDO INFLUIR|NO DEPENDE DE MÍ$|LO QUE ME CORRESPONDE$|LO QUE NO PUEDO CONTROLAR$|ME NUTRE$|ME CONSUME$|NECESITA UN LÍMITE O AJUSTE$|INTENCIÓN 0[123]$|MIS SEÑALES DE DESCONEXIÓN$|LO QUE SUELE SATURARME$|LAS HERRAMIENTAS QUE ME AYUDAN$|MIS LÍMITES IMPORTANTES$|MIS HÁBITOS ESENCIALES$|PERSONAS Y ESPACIOS QUE ME HACEN BIEN$|MI RECORDATORIO PERSONAL$|ACCIÓN FINAL$)/i;
function Journal({sections,notes,setNote}:{sections:JournalSection[];notes:Notes;setNote:(key:string,value:string)=>void}){
 return <div className="rt-journal">{sections.map((section,si)=><section key={section.label+"-"+si} className="rt-journal-section"><p className="rt-eyebrow">{section.label}</p>{section.lines.map((line,i)=>{
  const clean=normalize(line);const id=section.label+"-"+si+"-"+i;
  if(i===0)return <h3 key={id}>{line}</h3>;
  if(prompts.test(clean)&&clean.length<250)return <label key={id} className="rt-journal-field"><span>{clean}</span><textarea className="rt-input" rows={3} maxLength={10000} placeholder="Este espacio es tuyo…" value={notes[id]??""} onChange={e=>setNote(id,e.target.value)}/></label>;
  if(/^(INTENCI[ÓO]N DE HOY|LA INTENCI[ÓO]N DE HOY|CHECK-IN|EJERCICIO|TU INVITACI[ÓO]N|MI ACCI[ÓO]N CONSCIENTE|ME LLEVO CONMIGO|RECUERDA)/.test(line))return <p key={id} className="rt-subtitle">{line}</p>;
  return <p key={id}>{line}</p>;
 })}</section>)}</div>;
}
function TextReading({lines}:{lines:string[]}){return <div className="rt-reading">{lines.map((p,i)=>p.startsWith("* ")?<p key={i} className="rt-bullet">{p.slice(2)}</p>:<p key={i}>{p}</p>)}</div>;}
function Timer({seconds=300}:{seconds?:number}){
 const [remaining,setRemaining]=useState(seconds),[running,setRunning]=useState(false);
 useEffect(()=>{if(!running||remaining<=0)return;const t=window.setTimeout(()=>setRemaining(r=>Math.max(0,r-1)),1000);return()=>window.clearTimeout(t);},[running,remaining]);
 const active=running&&remaining>0;
 return <div className="rt-tool"><p className="rt-eyebrow">Vaciado mental · 5 minutos</p><div className="rt-timer"><span>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</span><button type="button" className="rt-secondary" onClick={()=>{if(remaining===0){setRemaining(seconds);setRunning(true);}else setRunning(!running);}}>{remaining===0?"Volver a iniciar":active?"Pausar":"Comenzar"}</button></div><p className="rt-small">Escribe sin ordenar ni corregir. Puedes detenerte cuando lo necesites.</p></div>;
}
function Wheel({notes,setNote,initial=false}:{notes:Notes;setNote:(k:string,v:string)=>void;initial?:boolean}){
 const labels=initial?["Mi bienestar emocional","Mi claridad mental","Mi conexión con mi cuerpo","Mi descanso y energía","Mi conexión conmigo mismo"]:["Físico","Emocional","Mental","Relaciones y conexión social","Tiempo personal y descanso"];
 const max=initial?10:5;const prefix=initial?"punto":"rueda";
 const values=labels.map((_,i)=>Number(notes[prefix+i]??0));
 const point=(i:number,n:number)=>{const a=i*Math.PI*2/5-Math.PI/2;return [120+90*n/max*Math.cos(a),120+90*n/max*Math.sin(a)].join(",");};
 return <div className="rt-tool"><p className="rt-eyebrow">{initial?"Mi estado actual":"Mi rueda de bienestar"}</p><div className="rt-wheel"><svg viewBox="0 0 240 240" role="img" aria-label="Visualización de tus valoraciones personales">{Array.from({length:max},(_,j)=><polygon key={j} points={labels.map((_,i)=>point(i,j+1)).join(" ")} fill="none" stroke="#76805d" opacity=".35"/>)}{labels.map((_,i)=><line key={i} x1="120" y1="120" x2={point(i,max).split(",")[0]} y2={point(i,max).split(",")[1]} stroke="#76805d" opacity=".5"/>)}<polygon points={values.map((v,i)=>point(i,v)).join(" ")} fill="#c7d2ab" fillOpacity=".8" stroke="#3a5659" strokeWidth="2"/></svg><div>{labels.map((label,i)=><label key={label} className="rt-range"><span>{label} <strong>{values[i]||"—"}</strong></span><input type="range" min="1" max={max} value={values[i]||1} onChange={e=>setNote(prefix+i,e.target.value)}/></label>)}</div></div><p className="rt-small">Una valoración personal, no un diagnóstico. Puedes omitirla.</p></div>;
}
function HabitTracker({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <div className="rt-tool"><p className="rt-eyebrow">Mi constancia · 7 días</p>{[0,1,2].map(n=><div className="rt-habit" key={n}><label>{n===0?"Hábito principal":"Hábito adicional (opcional)"}<input className="rt-input" value={notes["habit-"+n]??""} onChange={e=>setNote("habit-"+n,e.target.value)}/></label><div className="rt-habit-days">{Array.from({length:7},(_,d)=><button type="button" key={d} aria-label={"Día "+(d+1)} aria-pressed={notes["habit-"+n+"-"+d]==="✓"} onClick={()=>setNote("habit-"+n+"-"+d,notes["habit-"+n+"-"+d]==="✓"?"":"✓")}>{notes["habit-"+n+"-"+d]==="✓"?"✓":d+1}</button>)}</div></div>)}</div>;
}
function IntentionCards({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <div className="rt-tool"><p className="rt-eyebrow">Mis tres intenciones</p>{[1,2,3].map(n=><div className="rt-intention" key={n}><label>Intención {n}<input className="rt-input" value={notes["intencion-"+n]??""} onChange={e=>setNote("intencion-"+n,e.target.value)}/></label><label>Acción concreta<input className="rt-input" value={notes["accion-"+n]??""} onChange={e=>setNote("accion-"+n,e.target.value)}/></label></div>)}</div>;
}
export function LessonExperience({lesson,media,completed,preview}:{lesson:Lesson;media:string|null;completed:number;preview:boolean}){
 const {day,content}=lesson;const [step,setStep]=useState(0);const [notes,setNotes]=useState<Notes>({});const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [finished,setFinished]=useState(false);const lock=useRef(false);const heading=useRef<HTMLHeadingElement>(null);const reduce=useReducedMotion();const special=day===0||day===11;
 const setNote=(key:string,value:string)=>setNotes(prev=>({...prev,[key]:value}));
 function go(n:number){setStep(n);setError("");window.scrollTo({top:0,behavior:"instant"});}
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[step]);
 function saveNotes(){
  const labelFor=(id:string)=>{for(const section of content.journal){const prefix=section.label+"-";if(id.startsWith(prefix)){const line=Number(id.split("-").at(-1));if(Number.isInteger(line)&&section.lines[line])return normalize(section.lines[line]);}}return id.replaceAll("-"," ");};
  const data=Object.entries(notes).filter(([,v])=>v.trim()).map(([k,v])=>labelFor(k)+"\n"+v).join("\n\n");
  const blob=new Blob(["Regresa a ti · Inner Flow\n"+lesson.title+"\n\n"+data],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="innerflow-regresa-a-ti-dia-"+day+".txt";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function complete(){
  if(lock.current)return;
  if(preview){setFinished(true);window.scrollTo({top:0,behavior:"instant"});return;}
  lock.current=true;setBusy(true);setError("");
  try{const r=await fetch(ROOT+"/dia/"+day+"/completar",{method:"POST"});const data=await r.json();if(!r.ok||!data.ok)throw Error();setFinished(true);window.scrollTo({top:0,behavior:"instant"});}
  catch{setError("No pudimos guardar tu avance. Tus notas siguen aquí; inténtalo de nuevo.");}
  finally{lock.current=false;setBusy(false);}
 }
 const journal=content.journal;
 const check=journal.filter(j=>/OBSERVAR|COMPRENDER|RECONSTRUIR/.test(j.label));
 const practice=journal.filter(j=>j.label==="PRÁCTICA GUIADA");
 const integration=journal.filter(j=>!check.includes(j)&&!practice.includes(j));
 const hasNotes=Object.values(notes).some(n=>n.trim());
 const practiceMedia=media?<div className="rt-media">{lesson.media_path?.match(/\.(mp4|webm|mov)$/i)?<video controls playsInline preload="metadata" src={media}/>:<audio controls preload="metadata" src={media}/>}</div>:<div className="rt-notice">La grabación original todavía no está disponible. {content.script.length>0?"Puedes consultar el guion escrito en esta vista de revisión.":""}</div>;
 if(finished)return <main className="rt-container rt-complete"><CourseArt completed={Math.max(completed,day)}/><motion.div initial={reduce?false:{opacity:0,y:12}} animate={{opacity:1,y:0}}><p className="rt-eyebrow">{preview?"Vista de revisión":"Día "+String(day).padStart(2,"0")+" completado"}</p><h1 className="rt-display">Un paso más <em>hacia ti.</em></h1><p>{preview?"Has llegado al final de esta lección en la vista de revisión.":"Tu avance quedó guardado. Date el tiempo que necesites antes de continuar."}</p>{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}<div className="rt-inline rt-center"><a className="rt-primary" href={ROOT+"/dia/"+(day+1)}>{day===10?"Ir al cierre":"Abrir día "+(day+1)} →</a><a className="rt-link" href={ROOT}>Volver a mi recorrido</a></div></motion.div></main>;
 return <main className="rt-container rt-lesson"><div className="rt-toolbar"><a href={ROOT} className="rt-link">← Mi recorrido</a><span>{preview?"Vista de revisión":special?"Regresa a ti":"Día "+String(day).padStart(2,"0")+" de 10"}</span></div>
 <header className="rt-lesson-hero"><div><p className="rt-eyebrow">{special?"Tu espacio, tu ritmo":DAYS[day-1]?.intention}</p><h1 className="rt-heading">{lesson.title}</h1>{!special&&<p className="rt-small">{content.duration} de práctica guiada</p>}</div><div className="rt-lesson-mark" aria-hidden="true">{special?"✳":String(day).padStart(2,"0")}</div></header>
 {special?<section className="rt-paper rt-content"><p className="rt-eyebrow">{day===0?"Bienvenida":"Cierre del recorrido"}</p><TextReading lines={content.reading}/>{practiceMedia}{day===0&&<Wheel notes={notes} setNote={setNote} initial/>}<Journal sections={journal} notes={notes} setNote={setNote}/>{content.kit&&<section className="rt-tool"><h2>Mi kit de emergencia emocional</h2><ol>{content.kit.map(t=><li key={t}>{t}</li>)}</ol></section>}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}<a className="rt-primary" href={day===0?ROOT+"/dia/1":ROOT}>{day===0?"Empezar día 1":"Volver a mi recorrido"} →</a></section>:<>
 <nav aria-label="Pasos de la lección" className="rt-steps">{stages.map((label,i)=><div key={label} className={"rt-step "+(i===step?"rt-step-active":i<step?"rt-step-done":"")} aria-current={i===step?"step":undefined}><span>{i<step?"✓":i+1}</span><small>{label}</small></div>)}</nav>
 <AnimatePresence mode="wait"><motion.section key={step} className="rt-paper rt-content" initial={reduce?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={reduce?undefined:{opacity:0,y:-8}} transition={{duration:reduce?0:.24}}><p className="rt-eyebrow">Paso {step+1} de 4</p><h2 ref={heading} tabIndex={-1}>{step===0?(content.readingTitle??"Lee y conecta"):step===1?"¿Cómo llego hoy?":step===2?content.practice:"Llévalo a tu día"}</h2>
 {step===0&&<><details className="rt-details"><summary>Una carta de Analú</summary><TextReading lines={content.letter}/></details><TextReading lines={content.reading}/></>}
 {step===1&&<><p className="rt-small">No hay respuestas correctas. Puedes dejar cualquier pregunta sin contestar.</p><Journal sections={check} notes={notes} setNote={setNote}/></>}
 {step===2&&<><p className="rt-eyebrow">{content.duration}</p><div className="rt-practice-art"><CourseArt compact completed={day-1}/></div>{practiceMedia}<Journal sections={practice} notes={notes} setNote={setNote}/>{content.script.length>0&&<details className="rt-details"><summary>Leer el guion de la práctica</summary><TextReading lines={content.script}/></details>}</>}
 {step===3&&<><p className="rt-small">Escribe únicamente aquello que hoy se sienta posible. Tus notas no se envían a Inner Flow; descárgalas antes de salir si quieres conservarlas.</p>{day===2&&<Timer/>}{day===6&&<Wheel notes={notes} setNote={setNote}/>}<Journal sections={integration} notes={notes} setNote={setNote}/>{day===8&&<HabitTracker notes={notes} setNote={setNote}/ >}{day===9&&<IntentionCards notes={notes} setNote={setNote}/ >}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}</>}
 {error&&<p role="alert" className="rt-notice">{error}</p>}
 <div className="rt-bottom">{step>0?<button type="button" className="rt-link" onClick={()=>go(step-1)} disabled={busy}>← Atrás</button>:<span/>}{step<3?<button type="button" className="rt-primary" onClick={()=>go(step+1)}>Continuar →</button>:<button type="button" className="rt-primary" onClick={complete} disabled={busy}>{busy?"Guardando…":preview?"Finalizar revisión":completed>=day?"Volver a completar":"Completar día "+day} →</button>}</div>
 </motion.section></AnimatePresence></>}
 </main>;
}
