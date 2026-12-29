import Link from "next/link";

export default function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-24 text-center md:py-36">
      <h1 className="text-balance font-display text-5xl leading-none text-brand-green md:text-7xl">
        Tu carrito está <em>vacío</em>
      </h1>
      <p className="mt-6 max-w-md text-lg text-muted-foreground">
        De la mayoría de las prendas entra una sola unidad por talle. Si algo te gustó, no lo dejes para mañana.
      </p>
      <Link href="/tienda" className="btn btn-vino mt-9">Ver la tienda</Link>
    </div>
  );
}
