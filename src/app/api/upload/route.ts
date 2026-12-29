import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { clientIp, rateLimit } from "@/lib/rate-limit";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_BYTES = 4 * 1024 * 1024; // Vercel corta los pedidos de más de 4,5 MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

export async function POST(request: NextRequest) {
  if (!rateLimit(`upload:${clientIp(request)}`, 6, 10 * 60_000)) {
    return NextResponse.json({ error: "Demasiados archivos. Esperá unos minutos." }, { status: 429 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Archivo requerido" }, { status: 400 });
  }

  // Validación de tipo y tamaño: evita subir contenido arbitrario a Cloudinary.
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Tipo de archivo no permitido" },
      { status: 415 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "El archivo supera el tamaño máximo (4 MB)" },
      { status: 413 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const result = await new Promise<{ secure_url: string } | null>((resolve) => {
    cloudinary.uploader
      .upload_stream({ folder: "VALENTINA LUCIA/comprobantes" }, (err, res) => {
        if (err || !res) console.error("Cloudinary comprobante:", err);
        resolve(res ?? null);
      })
      .end(buffer);
  });

  if (!result) {
    return NextResponse.json({ error: "No se pudo subir el archivo. Intentá de nuevo." }, { status: 502 });
  }

  return NextResponse.json({ url: result.secure_url });
}
