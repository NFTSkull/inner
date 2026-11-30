import type { Metadata, Viewport } from "next";
import { SinRastreo } from "@/components/surveys/SinRastreo";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true, noarchive: true },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f1e4d0",
};

export default function EncuestasLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SinRastreo />
      {children}
    </>
  );
}
