"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/public/Logo";

interface Props {
  redirectTo: string;
  /** La cuenta existe pero no está en la lista de administradoras. */
  forbidden: boolean;
}

const inputClass = "w-full rounded-lg border border-transparent bg-white px-4 py-3 text-base text-foreground focus:outline-none";

export default function LoginForm({ redirectTo, forbidden }: Props) {
  const router = useRouter();
  const [error, setError] = useState(forbidden ? "Esa cuenta no tiene permiso para entrar al panel." : "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    setLoading(true);
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email:    String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (!error) {
        router.push(redirectTo);
        router.refresh();
        return;
      }
      setError(error.status === 400 ? "Email o contraseña incorrectos." : "No pudimos entrar. Probá de nuevo en un momento.");
    } catch {
      setError("Parece que no hay conexión. Probá de nuevo.");
    }
    setLoading(false);
  }

  return (
    <main className="on-vino flex min-h-screen items-center justify-center bg-brand-green px-5 py-10 text-brand-cream">
      <div className="w-full max-w-sm">
        <Logo eager className="mx-auto w-56" />
        <h1 className="mb-9 mt-5 text-center font-sans text-lg font-normal">Panel de administración</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="block">
            <span className="mb-1.5 block">Email</span>
            <input name="email" type="email" required autoComplete="username" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block">Contraseña</span>
            <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
          </label>
          {error && <p role="alert" className="rounded-lg bg-white px-4 py-3 text-vl-error">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn-rosa mt-1">{loading ? "Entrando…" : "Entrar"}</button>
        </form>
      </div>
    </main>
  );
}
