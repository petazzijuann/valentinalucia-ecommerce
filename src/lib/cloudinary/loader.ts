"use client";

import type { ImageLoaderProps } from "next/image";
import { cloudinarySrc } from "@/lib/cloudinary/url";

/** Para `next/image`: pide cada foto a Cloudinary en el tamaño justo. */
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  return cloudinarySrc(src, width, quality);
}
