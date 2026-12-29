"use client";

import Link from "next/link";

export default function PublicError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-28 text-center">
      <h1 className="font-display text-5xl leading-none text-brand-green">Algo falló de nuestro lado</h1>
      <p className="mt-5 text-lg text-muted-foreground">Tu carrito sigue guardado. Probá de nuevo en unos segundos.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => unstable_retry()} className="btn btn-vino">Reintentar</button>
        <Link href="/tienda" className="btn btn-linea">Ver la tienda</Link>
      </div>
    </div>
  );
}
