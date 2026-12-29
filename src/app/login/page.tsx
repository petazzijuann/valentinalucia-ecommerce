import type { Metadata } from "next";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default async function LoginPage({
  searchParams,
}: { searchParams: Promise<{ redirectTo?: string; error?: string }> }) {
  const { redirectTo, error } = await searchParams;
  // Solo se vuelve a páginas del panel: nunca a otro sitio.
  const safe = typeof redirectTo === "string" && /^\/admin(\/[\w/-]*)?$/.test(redirectTo) ? redirectTo : "/admin";
  return <LoginForm redirectTo={safe} forbidden={error === "sin-permiso"} />;
}
