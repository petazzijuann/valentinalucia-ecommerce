import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brand-cream px-5 text-center text-brand-green">
      <h1 className="text-balance font-display text-6xl leading-[0.95] md:text-8xl">Esta página <em>no está</em></h1>
      <p className="mt-6 max-w-md text-lg">Puede que la prenda ya no se venda o que el link esté mal escrito.</p>
      <Link href="/tienda" className="btn btn-vino mt-9">Ver la tienda</Link>
    </main>
  );
}
