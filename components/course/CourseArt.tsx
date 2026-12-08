"use client";
import {motion,useReducedMotion} from "motion/react";
export function CourseArt({completed=0,compact=false}:{completed?:number;compact?:boolean}){
 const reduce=useReducedMotion();
 return <div className={"rt-art "+(compact?"rt-art-compact":"")} aria-hidden="true"><svg viewBox="0 0 480 360" fill="none" className="rt-art-svg">
 <circle cx="240" cy="180" r="128" fill="#c7d2ab" opacity=".72"/>
 <motion.g animate={reduce?undefined:{rotate:360}} transition={{duration:100,repeat:Infinity,ease:"linear"}} style={{transformOrigin:"240px 180px"}}>
 {Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2;const x=240+132*Math.cos(a),y=180+132*Math.sin(a);return <circle key={i} cx={x} cy={y} r={i<completed?8:5} fill={i<completed?"#3a5659":"#695537"} opacity={i<completed?1:.38}/>;})}
 </motion.g>
 {Array.from({length:6},(_,i)=><motion.ellipse key={i} cx="240" cy="180" rx={106-i*12} ry={76+i*6} stroke={i%2?"#695537":"#76805d"} strokeWidth="1.1" opacity=".78" transform={"rotate("+(-40+i*16)+" 240 180)"} initial={reduce?false:{pathLength:0}} animate={{pathLength:1}} transition={{duration:1.5,delay:i*.1}}/>)}
 <circle cx="240" cy="180" r="22" fill="#f1e4d0"/><path d="M226 183 Q240 161 254 177 Q241 199 226 183Z" stroke="#3a5659" strokeWidth="2" strokeLinecap="round"/>
 </svg><span className="rt-art-label">volver <em>es una práctica</em></span></div>;
}
