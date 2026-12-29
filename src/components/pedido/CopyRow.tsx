"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Dato para transferir: se copia tocando en cualquier parte del renglón. */
export default function CopyRow({ label, value, copy }: { label: string; value: string; copy?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(copy ?? value);
      setState("copied");
    } catch {
      setState("failed"); // sin permiso del navegador: el dato queda a la vista
    }
    setTimeout(() => setState("idle"), 2200);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copiar ${label}: ${value}`}
      className="flex w-full items-center justify-between gap-4 border-b border-brand-cream/25 py-3.5 text-left transition-colors hover:border-brand-cream"
    >
      <span className="min-w-0">
        <span className="block text-sm text-brand-cream/80">{label}</span>
        <span className="block break-all text-lg tabular-nums">{value}</span>
      </span>
      <span aria-live="polite" className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-cream px-4 py-2 text-sm font-medium text-brand-green">
        {state === "copied" ? <Check size={15} /> : <Copy size={15} />}
        {state === "copied" ? "Copiado" : state === "failed" ? "Copialo a mano" : "Copiar"}
      </span>
    </button>
  );
}
