"use client";

import { useState } from "react";

type Status = "idle" | "loading" | "done" | "error";

const FIELDS = [
  { name: "nombre",  label: "Nombre",            type: "text",  autoComplete: "name",  required: true,  minLength: 2, maxLength: 120 },
  { name: "email",   label: "Email",             type: "email", autoComplete: "email", required: true,  maxLength: 200 },
  { name: "asunto",  label: "Asunto (opcional)", type: "text",  autoComplete: "off",   required: false, maxLength: 100 },
];

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (res.ok) {
        form.reset();
        setStatus("done");
        return;
      }
      const data = await res.json().catch(() => null) as { error?: string } | null;
      setError(data?.error ?? "No pudimos enviar tu mensaje. Probá de nuevo.");
    } catch {
      setError("Parece que no hay conexión. Tu mensaje sigue acá: probá de nuevo.");
    }
    setStatus("error");
  }

  return (
    <form onSubmit={handleSubmit} onChange={() => status === "done" && setStatus("idle")} className="flex flex-col gap-5">
      {FIELDS.map(({ label, ...field }) => (
        <label key={field.name} className="block">
          <span className="mb-1.5 block">{label}</span>
          <input {...field} className="campo" />
        </label>
      ))}
      <label className="block">
        <span className="mb-1.5 block">Mensaje</span>
        <textarea name="mensaje" required minLength={10} maxLength={1000} rows={5} className="campo resize-y" />
      </label>
      <div aria-live="polite">
        {status === "done" && <p className="font-medium text-brand-green">Recibimos tu mensaje. Te respondemos por email.</p>}
        {status === "error" && <p className="text-vl-error">{error}</p>}
      </div>
      <button type="submit" disabled={status === "loading"} className="btn btn-vino">
        {status === "loading" ? "Enviando…" : "Enviar mensaje"}
      </button>
    </form>
  );
}
