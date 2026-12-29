/** Foto de Cloudinary achicada a ese ancho y en formato liviano. La original no se toca. */
export function cloudinarySrc(src: string, width: number, quality?: number): string {
  return transform(src, `f_auto,${quality ? `q_${quality}` : "q_auto"},c_limit,w_${width}`);
}

/** Recorte cuadrado en JPG para la vista previa al compartir el link. */
export function shareImage(src: string): string {
  return transform(src, "f_jpg,q_auto,c_fill,g_auto,w_1200,h_1200");
}

function transform(src: string, options: string): string {
  const marker = "/image/upload/";
  if (!src.includes("res.cloudinary.com") || !src.includes(marker)) return src;
  return src.replace(marker, `${marker}${options}/`);
}
