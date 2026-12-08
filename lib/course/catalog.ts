/** Public metadata only. The complete program is private in Supabase. */
export const COURSE_TITLE = "Regresa a ti";
export const DAYS = [
  {title:"Antes de empezar, detente",intention:"Presencia y autoconocimiento",practice:"Una pausa para volver a ti",duration:"10 min",color:"salvia"},
  {title:"Salir del ruido",intention:"Respiración y regulación",practice:"Un ritmo más tranquilo",duration:"5 min",color:"cielo"},
  {title:"Habitar mi cuerpo",intention:"Consciencia corporal",practice:"Volver a sentir",duration:"12–15 min",color:"salvia"},
  {title:"Lo que llevo conmigo",intention:"Autoconocimiento emocional",practice:"Un espacio para sentir",duration:"8–10 min",color:"tierra"},
  {title:"No todo me pertenece",intention:"Límites y relaciones",practice:"Observar mis expectativas",duration:"8 min",color:"tierra"},
  {title:"Aprender a escucharme",intention:"Necesidades y autocuidado",practice:"Escucharme sin juzgarme",duration:"10 min",color:"salvia"},
  {title:"Elegir dónde pongo mi energía",intention:"Consciencia y decisiones",practice:"Volver a mis prioridades",duration:"8–10 min",color:"cielo"},
  {title:"Crear espacio para mí",intention:"Hábitos y consistencia",practice:"Elegir una intención posible",duration:"7 min",color:"salvia"},
  {title:"Mi propia dirección",intention:"Claridad y propósito",practice:"La vida que quiero cultivar",duration:"10–12 min",color:"tierra"},
  {title:"Siempre puedo regresar a mí",intention:"Integración y continuidad",practice:"Regresar a mí, una y otra vez",duration:"12–15 min",color:"bosque"},
] as const;
export const PHASES = [{name:"Observar",from:1,to:3},{name:"Comprender",from:4,to:7},{name:"Reconstruir",from:8,to:10}] as const;
export type Member={user_id:string;email:string;status:"pending"|"active"|"revoked";completed_days:number;welcome_completed:boolean;joined_at:string};
export type JournalSection={label:string;lines:string[]};
export type Lesson={day:number;title:string;media_path:string|null;content:{readingTitle?:string;reading:string[];script:string[];letter:string[];practice:string;duration:string;journal:JournalSection[];kit?:string[]}};
export function canOpen(day:number,member:Member|null,admin=false){return Number.isInteger(day)&&day>=0&&day<=11&&(admin||!!(member?.status==="active"&&(day===0||(member.welcome_completed&&day<=member.completed_days+1))));}
export function safeCoursePath(path:string|null){return path&&/^\/regresa-a-ti(?:\/dia\/(?:0|[1-9]|10|11)|\/admin)?$/.test(path)?path:"/regresa-a-ti";}

export function nextCourseDay(member:Member|null){return !member?.welcome_completed?0:Math.min(11,member.completed_days+1);}

/** Presentation only: checkpoint does not grant access or count as completion. */
export function lessonStepCount(day:number){return day===0?3:day===11?1:4;}
export function safeLessonStep(day:number,value:unknown){return typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<lessonStepCount(day)?value:0;}
export function phaseForDay(day:number){return PHASES.find(p=>day>=p.from&&day<=p.to);}
export function readingMinutes(lines:string[]){return Math.max(1,Math.ceil(lines.join(" ").trim().split(/\s+/).filter(Boolean).length/180));}
