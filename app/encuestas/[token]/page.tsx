import type { Metadata } from "next";
import { getSurvey } from "@/lib/surveys/server";
import { SurveyForm } from "./survey-form";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Encuesta privada · Inner Flow",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer"};
export default async function SurveyPage({params}:{params:Promise<{token:string}>}) {
  const {token}=await params;
  let survey;
  try { survey=await getSurvey(token); } catch {
    return <main className="min-h-svh bg-papel px-6 py-24 text-center"><p className="font-display text-4xl text-tierra">Inner Flow</p><h1 className="mt-8 text-2xl">No pudimos abrir la encuesta.</h1><p className="mt-3 text-tinta-suave">Intenta de nuevo en unos momentos.</p></main>;
  }
  if (!survey) return <main className="min-h-svh bg-papel px-6 py-24 text-center"><p className="font-display text-4xl text-tierra">Inner Flow</p><h1 className="mt-8 text-2xl">Esta encuesta no está disponible.</h1><p className="mt-3 text-tinta-suave">Verifica el enlace que recibiste o comunícate con Inner Flow.</p></main>;
  return <SurveyForm survey={survey}/>;
}
