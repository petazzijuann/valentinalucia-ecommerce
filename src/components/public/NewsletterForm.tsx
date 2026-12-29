"use client";

import { useState } from "react";

type Status = "idle" | "loading" | "done" | "error";

export default function NewsletterForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    setStatus("loading");
    try {
      const res = await fetch("/api/subscriptions", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email }),
      });
      if (res.ok || res.status === 409) {
        setMessage(res.ok ? "Listo, te avisamos cuando entre algo nuevo." : "Ese email ya estaba anotado. ¡Gracias!");
        setStatus("done");
        return;
      }
      const data = await res.json().catch(() => null) as { error?: string } | null;
      setMessage(data?.error ?? "No pudimos anotarte. Probá de nuevo.");
    } catch {
      setMessage("Parece que no hay conexión. Probá de nuevo.");
    }
    setStatus("error");
  }

  if (status === "done") return <p role="status" className="text-lg">{message}</p>;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <div className="flex gap-2 rounded-full border border-brand-cream/50 p-1 focus-within:border-brand-cream">
        <input
          type="email"
          name="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder="Tu email"
          aria-label="Tu email"
          className="min-w-0 flex-1 rounded-full bg-transparent px-5 py-2.5 text-base outline-none placeholder:text-brand-cream/70"
        />
        <button type="submit" disabled={status === "loading"} className="btn btn-rosa min-h-11 px-6 py-2">
          {status === "loading" ? "Enviando…" : "Anotarme"}
        </button>
      </div>
      {status === "error" && <p role="alert" className="mt-3 text-sm">{message}</p>}
    </form>
  );
}
