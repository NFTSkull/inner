import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../lib/course/catalog.ts",import.meta.url),"utf8");
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const C=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
const member=(n,status="active")=>({user_id:"test",email:"test@example.invalid",completed_days:n,welcome_completed:true,status,joined_at:"2026-12-08"});
test("diez días, tres capítulos sin huecos",()=>{assert.equal(C.DAYS.length,10);assert.deepEqual(C.PHASES.flatMap(p=>Array.from({length:p.to-p.from+1},(_,i)=>p.from+i)),Array.from({length:10},(_,i)=>i+1));});
test("solo días consecutivos, incluyendo bienvenida y cierre",()=>{for(let n=0;n<=10;n++){for(let d=0;d<=11;d++)assert.equal(C.canOpen(d,member(n)),d<=n+1);}assert.equal(C.canOpen(10,member(0)),false);assert.equal(C.canOpen(11,member(9)),false);});
test("no hay acceso por registro pendiente, revocado ni anónimo",()=>{for(const m of [null,member(10,"pending"),member(10,"revoked")])assert.equal(C.canOpen(1,m),false);assert.equal(C.canOpen(10,null,true),true);assert.equal(C.canOpen(12,null,true),false);});
test("redirect de sesión no permite salida del curso",()=>{for(const x of ["https://example.com","//example.com","/regresa-a-ti/../encuestas","/regresa-a-ti/dia/12","/regresa-a-ti?next=evil"])assert.equal(C.safeCoursePath(x),"/regresa-a-ti");assert.equal(C.safeCoursePath("/regresa-a-ti/dia/10"),"/regresa-a-ti/dia/10");});

const originSource=readFileSync(new URL("../lib/course/origin.ts",import.meta.url),"utf8");
const originJs=ts.transpileModule(originSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {isCourseSameOrigin}=await import("data:text/javascript;base64,"+Buffer.from(originJs).toString("base64"));
const url="https://www.innerflow.com.mx/regresa-a-ti/acceso";
const post=(headers,target=url)=>new Request(target,{method:"POST",headers});
test("curso: acepta formulario del mismo origen incluso cuando no-referrer oculta Origin",()=>{
 assert.equal(isCourseSameOrigin(post({"origin":"null","sec-fetch-site":"same-origin"})),true);
 assert.equal(isCourseSameOrigin(post({"sec-fetch-site":"same-origin"})),true);
 assert.equal(isCourseSameOrigin(post({"origin":"https://www.innerflow.com.mx","sec-fetch-site":"same-origin"})),true);
 assert.equal(isCourseSameOrigin(post({"origin":"https://www.innerflow.com.mx","host":"www.innerflow.com.mx","sec-fetch-site":"same-origin"},"http://localhost:3000/regresa-a-ti/acceso")),true);
});
test("curso: no admite formularios externos ni orígenes ambiguos sin metadatos",()=>{
 assert.equal(isCourseSameOrigin(post({"origin":"null","sec-fetch-site":"cross-site"})),false);
 assert.equal(isCourseSameOrigin(post({"origin":"null"})),false);
 assert.equal(isCourseSameOrigin(post({})),false);
 assert.equal(isCourseSameOrigin(post({"origin":"https://other.innerflow.com.mx","sec-fetch-site":"same-site"})),false);
 assert.equal(isCourseSameOrigin(post({"origin":"https://example.com","sec-fetch-site":"same-origin"})),false);
});

test("la bienvenida es el primer paso y bloquea los diez días",()=>{const m={...member(0),welcome_completed:false};assert.equal(C.nextCourseDay(m),0);assert.equal(C.canOpen(0,m),true);for(let d=1;d<=11;d++)assert.equal(C.canOpen(d,m),false);assert.equal(C.nextCourseDay(member(0)),1);assert.equal(C.nextCourseDay(member(5)),6);assert.equal(C.nextCourseDay(member(10)),11);});

test("posición local válida no concede progreso ni desbloquea días",()=>{assert.equal(C.safeLessonStep(0,3),0);assert.equal(C.safeLessonStep(1,3),3);assert.equal(C.safeLessonStep(11,1),0);assert.equal(C.safeLessonStep(1,"3"),0);assert.equal(C.phaseForDay(7).name,"Comprender");assert.equal(C.phaseForDay(8).name,"Reconstruir");assert.equal(C.readingMinutes(["uno dos"]),1);});
