import Image from "next/image";

/**
 * El logo original es un cuadrado de 2000 px con el dibujo solo en el centro.
 * Acá se muestra esa parte y se esconde el margen; el archivo no se toca.
 * El dibujo es color crema: va siempre sobre fondo vino.
 */
export default function Logo({ className = "", eager = false }: { className?: string; eager?: boolean }) {
  return (
    <span className={`relative block aspect-[930/480] overflow-hidden ${className}`}>
      <Image
        src="/logo.png"
        alt="Valentina Lucia"
        width={2000}
        height={2000}
        sizes="420px"
        loading={eager ? "eager" : "lazy"}
        className="absolute max-w-none"
        style={{ width: "215.05%", height: "auto", left: "-59.14%", top: "-167.5%" }}
      />
    </span>
  );
}
