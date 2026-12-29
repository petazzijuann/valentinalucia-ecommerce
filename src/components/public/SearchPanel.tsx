"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { shopHref } from "@/lib/site";
import { formatARS } from "@/lib/utils";

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  price_sale: number;
  images: string[];
}

/** Buscador que se abre debajo del menú. */
export default function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ q: string; results: SearchResult[]; total: number } | null>(null);
  const q = query.trim();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const onDown = (e: PointerEvent) => { if (!panelRef.current?.contains(e.target as Node)) onClose(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data) => setFound({ q, results: data.results, total: data.total }))
        .catch((err) => { if (err.name !== "AbortError") setFound({ q, results: [], total: 0 }); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);

  const ready = q.length >= 2 && found?.q === q;

  return (
    <div ref={panelRef} className="absolute inset-x-0 top-full border-t border-border bg-white text-foreground shadow-xl">
      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.length < 2) return;
            router.push(shopHref({ q }));
            onClose();
          }}
          className="flex items-center gap-3 border-b border-brand-green pb-2"
        >
          <Search size={20} strokeWidth={1.5} className="shrink-0 text-brand-green" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscá por prenda, color o estilo"
            aria-label="Buscar productos"
            maxLength={80}
            className="min-w-0 flex-1 bg-transparent py-2 text-lg outline-none placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" onClick={onClose} aria-label="Cerrar buscador" className="-mr-2 p-2">
            <X size={20} strokeWidth={1.5} />
          </button>
        </form>

        <div aria-live="polite" className="max-h-[60vh] overflow-y-auto overscroll-contain">
          {ready && found.results.length === 0 && (
            <p className="py-6 text-muted-foreground">
              No encontramos “{q}” con stock. Probá con otra palabra, como “remera” o “negro”.
            </p>
          )}
          {ready && found.results.length > 0 && (
            <>
              <ul className="pt-3">
                {found.results.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/producto/${item.slug}`}
                      onClick={onClose}
                      className="flex items-center gap-4 rounded-lg p-2 transition-colors hover:bg-muted"
                    >
                      <span className="relative h-20 w-[60px] shrink-0 overflow-hidden rounded bg-muted">
                        {item.images[0] && (
                          <Image src={item.images[0]} alt="" fill loader={cloudinaryLoader} sizes="60px" className="object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="shrink-0 font-medium">{formatARS(item.price_sale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {found.total > found.results.length && (
                <Link href={shopHref({ q })} onClick={onClose} className="btn btn-linea mt-4 w-full">
                  Ver los {found.total} resultados
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
