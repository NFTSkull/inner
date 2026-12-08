import type {Metadata} from "next";
import Image from "next/image";
import "./course.css";
export const metadata:Metadata={title:"Regresa a ti · Inner Flow",description:"10 días para volver a escucharte. Tu espacio, tu ritmo.",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer",openGraph:{title:"Regresa a ti · Inner Flow",description:"10 días para volver a escucharte.",images:[]}};
export const dynamic="force-dynamic";
export default function CourseLayout({children}:{children:React.ReactNode}){
 return <div className="rt-shell"><header className="rt-top"><a href="/regresa-a-ti" aria-label="Inicio de Regresa a ti"><Image src="/inner.png" width={90} height={90} alt="Inner Flow" className="logo-tinta rt-logo"/></a><span className="rt-eyebrow">REGRESA A TI <span aria-hidden="true">·</span> TU ESPACIO</span></header>{children}<footer className="rt-footer">Inner Flow <span>·</span> Un espacio para volver a ti</footer></div>;
}
