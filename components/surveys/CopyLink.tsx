"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setState("ok");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2400);
  };
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <code className="min-w-0 flex-1 truncate rounded-[10px] border border-tierra/15 bg-crema/40 px-4 py-3 text-sm text-tinta">{url}</code>
      <button type="button" onClick={copy} className="pildora min-h-12 shrink-0 px-6 text-[0.95rem]">
        {state === "ok" ? "Enlace copiado ✓" : state === "error" ? "Copia manualmente" : "Copiar enlace"}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "ok" ? "Enlace copiado al portapapeles" : ""}
      </span>
    </div>
  );
}
