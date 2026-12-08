"use client";

import { useId } from "react";

/** A living landscape: breath, roots, growth. Pure SVG/CSS, no video or autoplay audio. */
export function CourseArt({completed=0,compact=false}:{completed?:number;compact?:boolean}){
 const id=useId();
 const sky=id+"-sky",sun=id+"-sun",hill=id+"-hill";
 const leaves=[
  {path:"M241 154 C213 152 190 135 184 110 C213 109 237 126 241 154Z",vein:"M241 154 Q212 131 190 116",color:"#76805d"},
  {path:"M247 137 C250 111 273 92 301 90 C296 116 273 135 247 137Z",vein:"M247 137 Q274 114 295 96",color:"#a0ad83"},
  {path:"M238 121 C219 108 212 88 217 65 C239 77 249 99 238 121Z",vein:"M238 121 Q226 93 220 72",color:"#a9b590"},
  {path:"M243 99 C246 76 264 59 284 55 C284 79 264 97 243 99Z",vein:"M243 99 Q262 78 278 61",color:"#526b56"},
  {path:"M236 78 C223 59 228 36 244 22 C257 43 250 65 236 78Z",vein:"M236 78 Q242 52 244 29",color:"#87966d"},
 ];
 return <div className={"rt-art rt-living-art "+(compact?"rt-art-compact":"")} aria-hidden="true">
  <svg viewBox="0 0 480 220" fill="none" className="rt-art-svg" preserveAspectRatio="xMidYMid meet">
   <defs>
    <linearGradient id={sky} x1="240" y1="0" x2="240" y2="220" gradientUnits="userSpaceOnUse"><stop stopColor="#faf5e7"/><stop offset="1" stopColor="#e5e9d4"/></linearGradient>
    <radialGradient id={sun}><stop stopColor="#f8e7bf"/><stop offset=".72" stopColor="#edcf93" stopOpacity=".66"/><stop offset="1" stopColor="#edcf93" stopOpacity="0"/></radialGradient>
    <linearGradient id={hill} x1="120" y1="100" x2="350" y2="220" gradientUnits="userSpaceOnUse"><stop stopColor="#c5cfac"/><stop offset="1" stopColor="#a5b493"/></linearGradient>
   </defs>
   <rect x="0" y="0" width="480" height="220" rx="22" fill={"url(#"+sky+")"}/>
   <g className="rt-art-sun">
    <circle cx="240" cy="83" r="78" fill={"url(#"+sun+")"}/>
    <circle cx="240" cy="83" r="47" fill="#f5e2b3" opacity=".76"/>
   </g>
   <path d="M0 156 Q67 121 133 142 T274 154 T480 129 V220 H0Z" fill="#d8dfc6"/>
   <path className="rt-art-hill" d="M0 181 Q90 126 176 160 T334 166 T480 153 V220 H0Z" fill={"url(#"+hill+")"} opacity=".82"/>
   <path d="M0 202 Q97 166 173 186 T329 194 T480 177 V220 H0Z" fill="#a6b38f" opacity=".66"/>
   <g stroke="#f8f2de" strokeWidth=".9" opacity=".85" strokeLinecap="round">
    <path d="M13 184 Q89 142 160 171 T319 178 T466 157"/>
    <path d="M17 200 Q94 168 170 188 T325 197 T463 181"/>
   </g>
   <g className="rt-art-wind" stroke="#76805d" strokeWidth="1.15" strokeLinecap="round" opacity=".55">
    <path d="M32 91 C64 78 96 85 128 76"/>
    <path d="M51 100 C69 95 85 96 99 91"/>
    <path d="M351 79 C379 66 413 75 445 63"/>
    <path d="M374 91 Q396 82 422 83"/>
   </g>
   <g className="rt-art-plant">
    <path className="rt-art-stem" pathLength="1" d="M242 193 C251 167 243 144 241 122 C239 103 238 86 236 77" stroke="#526b56" strokeWidth="2.5" strokeLinecap="round"/>
    {leaves.map((leaf,i)=><g key={i} className="rt-art-leaf" style={{animationDelay:(.20+i*.16)+"s"}}><path d={leaf.path} fill={leaf.color}/><path d={leaf.vein} stroke="#f6f0dc" strokeWidth=".9" strokeLinecap="round" opacity=".76"/></g>)}
   </g>
   <g stroke="#695537" strokeWidth="1.1" opacity=".48" strokeLinecap="round" strokeDasharray="2 5">
    <path d="M242 193 Q218 198 205 207"/>
    <path d="M242 193 Q253 201 277 208"/>
    <path d="M242 193 Q239 203 242 214"/>
   </g>
   <g fill="#a38a54">
    <circle className="rt-art-seed" cx="164" cy="73" r="2.3" style={{animationDelay:"0s"}}/>
    <circle className="rt-art-seed" cx="325" cy="107" r="2" style={{animationDelay:"1.5s"}}/>
    <circle className="rt-art-seed" cx="305" cy="37" r="1.7" style={{animationDelay:"2.6s"}}/>
   </g>
  </svg>
  <span className="rt-art-label">volver <em>es una práctica</em></span>
  {!compact&&<div className="rt-art-progress" aria-hidden="true">{Array.from({length:10},(_,i)=><span key={i} className={i<completed?"rt-art-progress-done":""}/>)}</div>}
 </div>;
}
