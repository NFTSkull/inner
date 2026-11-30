import type { Metadata } from "next";
import Image from "next/image";
import { getSurvey } from "@/lib/surveys/server";
import { SurveyForm } from "./survey-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tu experiencia importa · Inner Flow",
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  referrer: "no-referrer",
};

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <main className="grid min-h-svh place-items-center bg-crema px-6 py-20 text-center">
      <div className="max-w-md">
        <Image src="/inner.png" alt="Inner Flow" width={96} height={96} className="logo-tinta mx-auto h-20 w-auto" sizes="80px" priority />
        <h1 className="mt-10 text-[1.75rem] leading-tight font-normal tracking-[-0.02em] text-tinta">{title}</h1>
        <p className="mt-4 text-cuerpo-l text-tinta-suave">{body}</p>
      </div>
    </main>
  );
}

export default async function SurveyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let survey;
  try {
    survey = await getSurvey(token);
  } catch {
    return <Notice title="No pudimos abrir la encuesta." body="Intenta de nuevo en unos momentos." />;
  }
  if (!survey) return <Notice title="Esta encuesta no está disponible." body="Verifica el enlace que recibiste o comunícate con Inner Flow." />;
  return <SurveyForm survey={survey} />;
}
