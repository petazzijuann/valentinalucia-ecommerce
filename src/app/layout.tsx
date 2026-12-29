import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Títulos: serif de moda con itálica, en la línea del "LUCIA" del logo.
const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  display: "swap",
});

const TITLE = "Valentina Lucia | Ropa de mujer en Rosario, envíos a todo el país";
const DESCRIPTION =
  "Remeras, pantalones, buzos, vestidos y accesorios de mujer. Comprá online con envío a todo el país o retirá gratis en Rosario.";
const SHARE_IMAGE = {
  url: "/publicidades/carrusel/imagen-4.jpeg", width: 1060, height: 1484,
  alt: "Look de Valentina Lucia: sweater bordó, camisa celeste y pantalón gris",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: "%s | Valentina Lucia", default: TITLE },
  description: DESCRIPTION,
  applicationName: "Valentina Lucia",
  openGraph: {
    siteName: "Valentina Lucia",
    type:     "website",
    locale:   "es_AR",
    title:    TITLE,
    description: DESCRIPTION,
    images:   [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE.url] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#860016" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${bodoni.variable} ${jost.variable}`}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
