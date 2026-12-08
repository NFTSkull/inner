"use client";
import {useState,useRef,useEffect} from "react";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import {CourseArt} from "./CourseArt";
import {DAYS,lessonStepCount,safeLessonStep,phaseForDay,readingMinutes,type Lesson,type JournalSection} from "@/lib/course/catalog";

const ROOT="/regresa-a-ti";
type Notes=Record<string,string>;
const stages=["Lee y conecta","Haz tu check-in","Tu práctica","Integra y llévalo a tu día"];
const welcomeStages=["Conoce el programa","Prepara tu espacio","Tu punto de partida"];
const stageGuides=["Lee con calma. No necesitas memorizar nada; observa qué ideas conectan contigo.","Dedica un momento a reconocer cómo llegas. Puedes dejar preguntas sin responder.","Encuentra una postura cómoda. Realiza la práctica a tu ritmo y detente si lo necesitas.","Escribe lo que quieras conservar y elige una acción pequeña para tu día."];
const normalize=(s:string)=>s.replace(/^\d{2}\s+/,"").trim();
const prompts=/^(¿|MI CARTA$|MI VACIADO MENTAL|PUEDO RESOLVERLO$|PUEDO INFLUIR|NO DEPENDE DE MÍ$|LO QUE ME CORRESPONDE$|LO QUE NO PUEDO CONTROLAR$|ME NUTRE$|ME CONSUME$|NECESITA UN LÍMITE O AJUSTE$|INTENCIÓN 0[123]$|MIS SEÑALES DE DESCONEXIÓN$|LO QUE SUELE SATURARME$|LAS HERRAMIENTAS QUE ME AYUDAN$|MIS LÍMITES IMPORTANTES$|MIS HÁBITOS ESENCIALES$|PERSONAS Y ESPACIOS QUE ME HACEN BIEN$|MI RECORDATORIO PERSONAL$|LO QUE SÍ PUEDO CONTROLAR$)/i;
function Journal({sections,notes,setNote}:{sections:JournalSection[];notes:Notes;setNote:(key:string,value:string)=>void}){
 return <div className="rt-journal">{sections.map((section,si)=><section key={section.label+"-"+si} className="rt-journal-section"><p className="rt-eyebrow">{section.label}</p>{section.lines.map((line,i)=>{
  const clean=normalize(line);const id=section.label+"-"+si+"-"+i;
  if(i===0)return <h3 key={id}>{line}</h3>;
  if(/^¿Qué tan conectado me siento conmigo mismo\?/i.test(clean))return <div key={id} className="rt-journal-field"><strong>{clean}</strong><Scale max={10} value={notes[id]} onChange={v=>setNote(id,v)}/><small>1 · Muy poco &nbsp; / &nbsp; 10 · Mucho</small></div>;
  if(/^LO QUE (SÍ PUEDO|NO PUEDO) CONTROLAR$/.test(clean))return null;
  if(/^INTENCIÓN 0[123]$/.test(clean))return <p key={id} className="rt-subtitle">{clean}</p>;
  if(section.label==="MI MAPA DE REGRESO AL CENTRO" && !clean.startsWith("¿") && prompts.test(clean))return <p key={id} className="rt-subtitle">{clean}</p>;
  if(prompts.test(clean)&&clean.length<250){
   const separate=clean.split(/\s*·\s*(?=¿)/);
   return <div key={id} className="rt-journal-field">{separate.map((q,j)=><label key={j} className="rt-journal-prompt"><span>{q}</span><textarea className="rt-input" rows={3} maxLength={10000} placeholder="Este espacio es tuyo…" value={notes[id+(j?"-"+j:"")]??""} onChange={e=>setNote(id+(j?"-"+j:""),e.target.value)}/></label>)}</div>;
  }
  if(/^(INTENCI[ÓO]N DE HOY|LA INTENCI[ÓO]N DE HOY|CHECK-IN|EJERCICIO|TU INVITACI[ÓO]N|MI ACCI[ÓO]N CONSCIENTE|ME LLEVO CONMIGO|RECUERDA)/.test(line))return <p key={id} className="rt-subtitle">{line}</p>;
  return <p key={id}>{line}</p>;
 })}</section>)}</div>;
}
function TextReading({lines}:{lines:string[]}){return <div className="rt-reading">{lines.map((p,i)=>p.startsWith("* ")?<p key={i} className="rt-bullet">{p.slice(2)}</p>:i>0&&i<lines.length-1&&p.length<82&&!/[.!…»]$/.test(p)&&!/^\d|^\[|^¿/.test(p)?<h3 key={i}>{p}</h3>:<p key={i}>{p}</p>)}</div>;}
function Scale({max,value,onChange}:{max:number;value?:string;onChange:(v:string)=>void}){
 return <div className={"rt-scale "+(max===10?"rt-scale-ten":"")} role="group" aria-label={"Escala de 1 a "+max}>{Array.from({length:max},(_,i)=><button type="button" key={i} aria-pressed={value===String(i+1)} onClick={()=>onChange(String(i+1))}>{i+1}</button>)}</div>;
}
function ControlCircle({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <section className="rt-tool"><p className="rt-eyebrow">Mi círculo de control</p><div className="rt-control-circle"><div className="rt-circle-inner"><label>Lo que sí puedo controlar<textarea className="rt-input" rows={4} value={notes["Lo que sí puedo controlar"]??""} onChange={e=>setNote("Lo que sí puedo controlar",e.target.value)}/></label></div><label>Lo que no puedo controlar<textarea className="rt-input" rows={3} placeholder="Opiniones, expectativas o reacciones ajenas…" value={notes["Lo que no puedo controlar"]??""} onChange={e=>setNote("Lo que no puedo controlar",e.target.value)}/></label></div></section>;
}
function Routine({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 const rows=[["Mañana","Respirar conscientemente antes de revisar el celular."],["Tarde","Hacer una pausa de 5 minutos."],["Noche","Escribir cómo me sentí durante el día."]];
 return <section className="rt-tool"><p className="rt-eyebrow">Mi rutina de regreso</p>{rows.map(([label,example])=><label key={label} className="rt-journal-prompt"><span>{label}</span><input className="rt-input" value={notes["rutina "+label]??""} onChange={e=>setNote("rutina "+label,e.target.value)} placeholder={example}/></label>)}</section>;
}
function Letter({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <section className="rt-tool"><p className="rt-eyebrow">Una carta para mi yo de tres meses</p><label className="rt-journal-prompt"><span>Querido yo…</span><textarea className="rt-input" rows={9} value={notes["Mi carta a mi yo de tres meses"]??""} onChange={e=>setNote("Mi carta a mi yo de tres meses",e.target.value)}/></label><label className="rt-journal-prompt">Fecha para volver a leerla<input type="date" className="rt-input" value={notes["Fecha para releer mi carta"]??""} onChange={e=>setNote("Fecha para releer mi carta",e.target.value)}/></label></section>;
}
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
 return <div className="rt-tool"><p className="rt-eyebrow">{initial?"Mi estado actual":"Mi rueda de bienestar"}</p><div className="rt-wheel"><svg viewBox="0 0 240 240" role="img" aria-label="Visualización de tus valoraciones personales">{Array.from({length:max},(_,j)=><polygon key={j} points={labels.map((_,i)=>point(i,j+1)).join(" ")} fill="none" stroke="#76805d" opacity=".35"/>)}{labels.map((_,i)=><line key={i} x1="120" y1="120" x2={point(i,max).split(",")[0]} y2={point(i,max).split(",")[1]} stroke="#76805d" opacity=".5"/>)}<polygon points={values.map((v,i)=>point(i,v)).join(" ")} fill="#c7d2ab" fillOpacity=".8" stroke="#3a5659" strokeWidth="2"/></svg><div>{labels.map((label,i)=><label key={label} className="rt-range"><span>{label} <strong>{values[i]||"—"}</strong></span><Scale max={max} value={notes[prefix+i]} onChange={v=>setNote(prefix+i,v)}/></label>)}</div></div><p className="rt-small">Una valoración personal, no un diagnóstico. Puedes omitirla.</p></div>;
}
function HabitTracker({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <div className="rt-tool"><p className="rt-eyebrow">Mi constancia · 7 días</p>{[0,1,2].map(n=><div className="rt-habit" key={n}><label>{n===0?"Hábito principal":"Hábito adicional (opcional)"}<input className="rt-input" value={notes["habit-"+n]??""} onChange={e=>setNote("habit-"+n,e.target.value)}/></label><div className="rt-habit-days">{Array.from({length:7},(_,d)=><button type="button" key={d} aria-label={"Día "+(d+1)} aria-pressed={notes["habit-"+n+"-"+d]==="✓"} onClick={()=>setNote("habit-"+n+"-"+d,notes["habit-"+n+"-"+d]==="✓"?"":"✓")}>{notes["habit-"+n+"-"+d]==="✓"?"✓":d+1}</button>)}</div></div>)}</div>;
}
function IntentionCards({notes,setNote}:{notes:Notes;setNote:(k:string,v:string)=>void}){
 return <div className="rt-tool"><p className="rt-eyebrow">Mis tres intenciones</p>{[1,2,3].map(n=><div className="rt-intention" key={n}><label>Intención {n}<input className="rt-input" value={notes["intencion-"+n]??""} onChange={e=>setNote("intencion-"+n,e.target.value)}/></label><label>Acción concreta<input className="rt-input" value={notes["accion-"+n]??""} onChange={e=>setNote("accion-"+n,e.target.value)}/></label></div>)}</div>;
}
export function LessonExperience({lesson,media,completed,preview,storageScope}:{lesson:Lesson;media:string|null;completed:number;preview:boolean;storageScope:string}){
 const {day,content}=lesson;const [step,setStep]=useState(0);const [notes,setNotes]=useState<Notes>({});const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [finished,setFinished]=useState(false);const lock=useRef(false);const heading=useRef<HTMLHeadingElement>(null);const reduce=useReducedMotion();const special=day===0||day===11;
 const [downloaded,setDownloaded]=useState(false),[exitTo,setExitTo]=useState<string|null>(null);
 const leaving=useRef(false);
 const setNote=(key:string,value:string)=>{setDownloaded(false);setNotes(prev=>({...prev,[key]:value}));};
 const storageKey="innerflow:regresa-a-ti:v1:"+storageScope+":"+day;
 const checkpointKey=storageKey+":position";
 const hasNotes=Object.values(notes).some(n=>n.trim());

 const [remember,setRemember]=useState(false),[ready,setReady]=useState(false),[storageError,setStorageError]=useState(false);
 const unsaved=hasNotes&&!downloaded&&(!remember||storageError);
 const stepCount=lessonStepCount(day);
 const phase=phaseForDay(day);
 useEffect(()=>{
  try{
   const saved=localStorage.getItem(storageKey);
   if(saved){const parsed=JSON.parse(saved) as {notes?:Notes;step?:number};if(parsed.notes&&typeof parsed.notes==="object"&&!Array.isArray(parsed.notes)){setNotes(Object.fromEntries(Object.entries(parsed.notes).filter(([,v])=>typeof v==="string")));setRemember(true);setStep(safeLessonStep(day,parsed.step));}}
   const position=localStorage.getItem(checkpointKey);
   if(position!==null)setStep(safeLessonStep(day,Number(position)));
  }catch{setStorageError(true);}finally{setReady(true);}
 },[storageKey,checkpointKey,day]);
 useEffect(()=>{
  if(!ready)return;
  try{localStorage.setItem(checkpointKey,String(finished?0:step));if(remember)localStorage.setItem(storageKey,JSON.stringify({notes,step:finished?0:step}));}catch{setStorageError(true);}
 },[ready,remember,notes,step,storageKey,checkpointKey,finished]);
 useEffect(()=>{
  if(!unsaved)return;
  const guard=(event:BeforeUnloadEvent)=>{if(!leaving.current){event.preventDefault();event.returnValue="";}};
  window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard);
 },[unsaved]);
 function navigate(path:string){leaving.current=true;window.location.assign(path);}
 function leave(path:string){if(unsaved)setExitTo(path);else navigate(path);}
 function toggleRemember(){if(remember){try{localStorage.removeItem(storageKey);}catch{setStorageError(true);}setRemember(false);}else setRemember(true);}
 const notePreference=<div className="rt-note-preference"><label><input type="checkbox" checked={remember} disabled={!ready} onChange={toggleRemember}/> Guardar mi journal en este dispositivo</label><p className="rt-small">Opcional. Las notas no se envían a Inner Flow. Si compartes este dispositivo, evita activar esta opción. Puedes desactivarla para borrar la copia local.</p>{storageError&&<p role="status" className="rt-small">El navegador no permite guardar esta copia. Puedes descargar tus notas.</p>}</div>;
 function go(n:number){const next=safeLessonStep(day,n);setStep(next);setError("");try{localStorage.setItem(checkpointKey,String(next));}catch{setStorageError(true);}window.scrollTo({top:0,behavior:"instant"});}
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[step]);
 function saveNotes(){
  const labelFor=(id:string)=>{
   for(const section of content.journal){const prefix=section.label+"-";if(id.startsWith(prefix)){const parts=id.slice(prefix.length).split("-");const line=Number(parts[1]);const sub=Number(parts[2]??0);if(Number.isInteger(line)&&section.lines[line])return normalize(section.lines[line]).split(/\s*·\s*(?=¿)/)[sub]??normalize(section.lines[line]);}}
   const match=id.match(/^(punto|rueda)([0-4])$/);
   if(match){const labels=match[1]==="punto"?["Mi bienestar emocional","Mi claridad mental","Mi conexión con mi cuerpo","Mi descanso y energía","Mi conexión conmigo mismo"]:["Físico","Emocional","Mental","Relaciones y conexión social","Tiempo personal y descanso"];return labels[Number(match[2])];}
   return id.replaceAll("-"," ");
  };
  const data=Object.entries(notes).filter(([,v])=>v.trim()).map(([k,v])=>labelFor(k)+"\n"+v).join("\n\n");
  const blob=new Blob(["Regresa a ti · Inner Flow\n"+lesson.title+"\n\n"+data],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="innerflow-regresa-a-ti-dia-"+day+".txt";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setDownloaded(true);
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
 const practiceMedia=media?<div className="rt-media">{lesson.media_path?.match(/\.(mp4|webm|mov)$/i)?<video controls playsInline preload="metadata" src={media}/>:<audio controls preload="metadata" src={media}/>}</div>:<div className="rt-notice">{content.script.length>0?"La grabación de esta práctica todavía no está disponible. Puedes seguir el guion escrito que encontrarás debajo.":"La grabación todavía no está disponible."}</div>;
 const exitPanel=exitTo&&<dialog ref={node=>{if(node&&!node.open)node.showModal();}} className="rt-paper rt-exit-panel rt-exit-dialog" aria-labelledby="rt-exit-title" onCancel={e=>{e.preventDefault();setExitTo(null);}}><h2 id="rt-exit-title">¿Guardamos tus reflexiones?</h2><p>{storageError?"No pudimos guardar tu posición o tus notas en este navegador.":"Tu posición se recuerda en este dispositivo."} Tus notas no se envían a Inner Flow y todavía no has guardado una copia.</p><button className="rt-primary" onClick={()=>{saveNotes();navigate(exitTo);}}>Descargar mis notas y salir ↓</button><button className="rt-secondary" onClick={()=>navigate(exitTo)}>Salir sin guardar las notas</button><button className="rt-link" onClick={()=>setExitTo(null)}>Seguir aquí</button></dialog>;
 if(finished)return <main className="rt-container rt-complete"><CourseArt completed={Math.max(completed,day)}/><motion.div initial={reduce?false:{opacity:0,y:12}} animate={{opacity:1,y:0}}><p className="rt-eyebrow">{preview?"Vista de revisión":day===0?"Bienvenida completada":"Día "+String(day).padStart(2,"0")+" completado"}</p><h1 className="rt-display">{day===0?"Todo está listo ":"Un paso más "}<em>{day===0?"para comenzar.":"hacia ti."}</em></h1><p>{preview?"Has llegado al final de esta lección en la vista de revisión.":day===0?"Tu bienvenida quedó guardada. Tu primer día está listo.":day===10?"Has completado los diez días. Tu cierre ya está disponible.":"Tu avance quedó guardado. El día "+(day+1)+" ya está disponible cuando quieras continuar."}</p>{!preview&&<div className="rt-milestone"><span>Tu recorrido</span><strong>{Math.max(completed,day)} de 10 días</strong><div className="rt-progress"><span style={{width:Math.max(completed,day)*10+"%"}}/></div>{[3,7,10].includes(day)&&<p>Has completado la etapa {phase?.name}.</p>}</div>}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}<div className="rt-inline rt-center"><button className="rt-primary" onClick={()=>leave(ROOT+"/dia/"+(day+1))}>{day===10?"Ir al cierre":day===0?"Comenzar día 1":"Continuar día "+(day+1)} →</button><button className="rt-link" onClick={()=>leave(ROOT)}>Volver a mi recorrido</button></div></motion.div>{exitPanel}</main>;
 return <main className="rt-container rt-lesson"><div className="rt-toolbar"><button type="button" onClick={()=>leave(ROOT)} className="rt-link">← Mi recorrido</button><span>{preview?"Vista de revisión":special?"Regresa a ti":"Día "+String(day).padStart(2,"0")+" de 10"}</span></div>
 <header className="rt-lesson-hero"><div><p className="rt-eyebrow">{special?"Tu espacio, tu ritmo":phase?.name+" · "+DAYS[day-1]?.intention}</p><h1 className="rt-heading">{lesson.title}</h1>{!special&&<p className="rt-small">{content.duration} de práctica guiada</p>}</div><div className="rt-lesson-mark" aria-hidden="true">{special?"✳":String(day).padStart(2,"0")}</div></header>
 {day!==11&&<div className="rt-lesson-guide"><div className="rt-guide-copy" aria-live="polite"><span className="rt-eyebrow">{day===0?"Tu bienvenida":"Tu sesión de hoy"} · Paso {step+1} de {stepCount}</span><strong>{(day===0?welcomeStages:stages)[step]}</strong></div><div className="rt-guide-right"><span className="rt-small">{stepCount-step-1===0?"Último paso":(stepCount-step-1)+" después de este"}</span><button className="rt-link" type="button" onClick={()=>leave(ROOT)}>Guardar posición y salir</button></div><div className="rt-guide-track" aria-hidden="true">{Array.from({length:stepCount},(_,i)=><span key={i} className={i<=step?"active":""}/>)}</div></div>}
 {day===0?<>
 <nav aria-label="Pasos de bienvenida" className="rt-steps rt-welcome-steps">{welcomeStages.map((label,i)=><div key={label} className={"rt-step "+(i===step?"rt-step-active":i<step?"rt-step-done":"")} aria-current={i===step?"step":undefined}><span>{i<step?"✓":i+1}</span><small>{label}</small></div>)}</nav>
 <AnimatePresence mode="wait"><motion.section key={"welcome-"+step} className="rt-paper rt-content" initial={reduce?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={reduce?undefined:{opacity:0,y:-8}} transition={{duration:reduce?0:.24}} onAnimationComplete={()=>heading.current?.focus({preventScroll:true})}>
 <p className="rt-eyebrow">Bienvenida · Paso {step+1} de 3</p>
 <h2 ref={heading} tabIndex={-1}>{["Qué bonito que estés aquí","Prepara tu espacio","¿Cómo llegas hoy?"][step]}</h2>
 {step===0&&<><TextReading lines={content.reading}/>{media&&practiceMedia}<div className="rt-onboard">{journal.filter(j=>j.label==="ANTES DE COMENZAR"||j.label==="EL PROPÓSITO").map(j=><details key={j.label} className="rt-details"><summary>{j.lines[0]}</summary><TextReading lines={j.lines.slice(1)}/></details>)}</div></>}
 {step===1&&<><p>Estos diez días son para ti. Busca un lugar cómodo y recuerda que puedes avanzar a tu propio ritmo.</p>{journal.filter(j=>j.label==="TU RECORRIDO"||j.label==="PREPARA TU ESPACIO").map(j=><section key={j.label} className="rt-onboard"><p className="rt-eyebrow">{j.label}</p><TextReading lines={j.lines}/></section>)}</>}
 {step===2&&<><p className="rt-small">No necesitas contestar todo. Este es tu punto de partida, no una evaluación.</p><Wheel notes={notes} setNote={setNote} initial/><Journal sections={journal.filter(j=>j.label==="MI PUNTO DE PARTIDA")} notes={notes} setNote={setNote}/>{notePreference}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}</>}
 {error&&<p role="alert" className="rt-notice">{error}</p>}
 <div className="rt-bottom">{step>0?<button type="button" className="rt-link" onClick={()=>go(step-1)} disabled={busy}>← Atrás</button>:<span/>}{step<2?<button type="button" className="rt-primary" onClick={()=>go(step+1)}>{step===0?"Preparar mi espacio":"Ir a mi punto de partida"} →</button>:<button type="button" className="rt-primary" onClick={complete} disabled={busy}>{busy?"Guardando…":"Terminar bienvenida y desbloquear día 1"} →</button>}</div>
 </motion.section></AnimatePresence></>:day===11?<section className="rt-paper rt-content"><p className="rt-eyebrow">Cierre del recorrido</p><TextReading lines={content.reading}/>{media&&practiceMedia}<section className="rt-tool"><h2>Mis notas</h2><label className="rt-journal-prompt">Ideas, reflexiones o palabras que quieras guardar.<textarea className="rt-input" rows={6} value={notes["Mis notas finales"]??""} onChange={e=>setNote("Mis notas finales",e.target.value)}/></label></section>{notePreference}{content.kit&&<section className="rt-tool"><h2>Mi kit de emergencia emocional</h2><ol>{content.kit.map(t=><li key={t}>{t}</li>)}</ol></section>}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}<button className="rt-primary" onClick={()=>leave(ROOT)}>Volver a mi recorrido →</button></section>:<>
 <nav aria-label="Pasos de la lección" className="rt-steps">{stages.map((label,i)=><div key={label} className={"rt-step "+(i===step?"rt-step-active":i<step?"rt-step-done":"")} aria-current={i===step?"step":undefined}><span>{i<step?"✓":i+1}</span><small>{label}</small></div>)}</nav>
 <AnimatePresence mode="wait"><motion.section key={step} className="rt-paper rt-content" initial={reduce?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={reduce?undefined:{opacity:0,y:-8}} transition={{duration:reduce?0:.24}}><p className="rt-eyebrow">Paso {step+1} de 4 {step===0?"· Lectura de aprox. "+readingMinutes(content.reading)+" min":step===2?"· "+content.duration:""}</p><h2 ref={heading} tabIndex={-1}>{step===0?(content.readingTitle??"Lee y conecta"):step===1?"¿Cómo llego hoy?":step===2?content.practice:"Llévalo a tu día"}</h2>
 <p className="rt-stage-guide">{stageGuides[step]}</p>{step===0&&<><details open className="rt-details rt-letter"><summary>Una carta de Analú</summary><TextReading lines={content.letter}/></details><TextReading lines={content.reading}/></>}
 {step===1&&<><p className="rt-small">No hay respuestas correctas. Puedes dejar cualquier pregunta sin contestar.</p><Journal sections={check} notes={notes} setNote={setNote}/>{notePreference}</>}
 {step===2&&<><p className="rt-eyebrow">{content.duration}</p><div className="rt-practice-art"><CourseArt compact completed={day-1}/></div>{practiceMedia}<Journal sections={practice} notes={notes} setNote={setNote}/>{content.script.length>0&&<details open={!media} className="rt-details"><summary>Leer el guion de la práctica</summary><TextReading lines={content.script}/></details>}</>}
 {step===3&&<><p className="rt-small">Escribe únicamente aquello que hoy se sienta posible. Tus notas no se envían a Inner Flow; puedes descargarlas o conservar una copia solo en tu dispositivo.</p>{day===2&&<Timer/>}{day===6&&<Wheel notes={notes} setNote={setNote}/>}<Journal sections={integration} notes={notes} setNote={setNote}/>{day===5&&<ControlCircle notes={notes} setNote={setNote}/ >}{day===8&&<><Routine notes={notes} setNote={setNote}/><HabitTracker notes={notes} setNote={setNote}/></>}{day===9&&<IntentionCards notes={notes} setNote={setNote}/ >}{day===10&&<Letter notes={notes} setNote={setNote}/ >}{notePreference}{hasNotes&&<button className="rt-secondary" onClick={saveNotes}>Guardar mis notas ↓</button>}</>}
 {error&&<p role="alert" className="rt-notice">{error}</p>}
 <div className="rt-bottom">{step>0?<button type="button" className="rt-link" onClick={()=>go(step-1)} disabled={busy}>← Atrás</button>:<span/>}{step<3?<button type="button" className="rt-primary" onClick={()=>go(step+1)}>{["Ir a mi check-in","Comenzar mi práctica","Ir a mi journal"][step]} →</button>:<button type="button" className="rt-primary" onClick={complete} disabled={busy}>{busy?"Guardando…":preview?"Finalizar revisión":completed>=day?"Volver a completar":"Completar día "+day} →</button>}</div>
 </motion.section></AnimatePresence></>}
 {exitPanel}</main>;
}
