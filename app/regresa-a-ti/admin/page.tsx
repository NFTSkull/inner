import {redirect} from "next/navigation";
import {allMembers,courseContext,ROOT} from "@/lib/course/server";
export const dynamic="force-dynamic";
export default async function CourseAdmin(){
 const ctx=await courseContext(ROOT+"/admin");
 if(!ctx?.admin)redirect(ROOT);
 const members=await allMembers(ctx.token);
 return <main className="rt-container"><a href={ROOT} className="rt-link">← Volver al recorrido</a><p className="rt-eyebrow">Administración · Regresa a ti</p><h1 className="rt-heading">Tu comunidad</h1><div className="rt-stats">{[["Solicitudes",members.filter(m=>m.status==="pending").length],["Activos",members.filter(m=>m.status==="active").length],["Completaron",members.filter(m=>m.completed_days===10).length]].map(([label,n])=><div key={label} className="rt-paper"><strong>{n}</strong><span>{label}</span></div>)}</div><section className="rt-paper rt-members"><h2>Participantes</h2><p>Autoriza el acceso después de confirmar su inscripción. Las reflexiones personales no se almacenan en este panel.</p>{!members.length&&<p>Todavía no hay solicitudes.</p>}{members.map(m=><div className="rt-member" key={m.user_id}><div><strong>{m.email}</strong><p>{m.status==="active"?"Activo":m.status==="pending"?"Pendiente":"Revocado"} · {m.completed_days}/10 días</p></div><form action={ROOT+"/admin/acceso"} method="post"><input type="hidden" name="id" value={m.user_id}/><input type="hidden" name="status" value={m.status==="active"?"revoked":"active"}/><button className="rt-secondary">{m.status==="active"?"Revocar acceso":"Autorizar acceso"}</button></form></div>)}</section></main>;
}
