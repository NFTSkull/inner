import type { Metadata } from "next";
import Image from "next/image";
import { getSurvey } from "@/lib/surveys/server";
import { SurveyForm } from "./survey-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tu experiencia importa · Inner Flow",
  description: "Un momento para escucharte. Comparte tu experiencia en nuestras meditaciones y ayúdanos a construir lo que sigue. 18 preguntas, a tu propio ritmo.",
  openGraph: {
    title: "Tu experiencia importa · Inner Flow",
    description: "Tu voz nos ayuda a seguir creciendo. Una encuesta privada, a tu propio ritmo, sin crear una cuenta.",
    siteName: "Inner Flow",
    locale: "es_MX",
    type: "website",
    images: [{ url: "https://www.innerflow.com.mx/encuestas/portada", width: 1200, height: 630, alt: "Tu experiencia importa — Inner Flow" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tu experiencia importa · Inner Flow",
    description: "Un momento para escucharte.",
    images: ["https://www.innerflow.com.mx/encuestas/portada"],
  },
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
