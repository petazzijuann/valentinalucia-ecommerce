import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireAdmin } from "@/lib/auth/admin";
import { invalidateCatalog } from "@/lib/catalog";
import { normalizeStock } from "@/lib/orders/stock-ops";
import type { ColorVariant, StockMap } from "@/types";

const stockSchema = z.record(z.string(), z.number().int("El stock tiene que ser un número entero").min(0));

const colorVariantSchema = z.object({
  name:   z.string(),
  images: z.array(z.string()),
  stock:  z.record(z.string(), z.number().int("El stock tiene que ser un número entero").min(0)),
});

const putSchema = z.object({
  name:           z.string().min(1),
  description:    z.string().optional().default(""),
  category:       z.enum(["remeras", "pantalones", "buzos", "vestidos", "accesorios", "calzado"]),
  price_sale:     z.number().positive(),
  price_cost:     z.number().positive(),
  stock:          stockSchema,
  tags:           z.array(z.string()),
  is_published:   z.boolean(),
  color_variants: z.array(colorVariantSchema).optional(),
  weight_g:       z.number().int().positive().nullable().optional().default(null),
  length_cm:      z.number().int().positive().nullable().optional().default(null),
  width_cm:       z.number().int().positive().nullable().optional().default(null),
  height_cm:      z.number().int().positive().nullable().optional().default(null),
  // Cuándo se había guardado el producto que se abrió para editar.
  updated_at:     z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => null);

  if (typeof body?.is_published !== "boolean") {
    return NextResponse.json({ error: "is_published requerido" }, { status: 400 });
  }

  const updated = await prisma.product.updateMany({
    where: { id },
    data:  { is_published: body.is_published },
  });
  if (updated.count === 0) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  invalidateCatalog();

  return NextResponse.json({ id, is_published: body.is_published });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = putSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const { stock, color_variants } = normalizeStock({
    stock:          parsed.data.stock as StockMap,
    color_variants: parsed.data.color_variants ?? ((existing.color_variants ?? []) as unknown as ColorVariant[]),
  });

  // Solo se guarda si nadie lo tocó desde que se abrió el formulario: si en el
  // medio entró una venta, guardar pisaría el stock con el número viejo.
  const saved = await prisma.product.updateMany({
    where: { id, updated_at: parsed.data.updated_at ? new Date(parsed.data.updated_at) : existing.updated_at },
    data: {
      name:           parsed.data.name,
      description:    parsed.data.description,
      category:       parsed.data.category,
      price_sale:     parsed.data.price_sale,
      price_cost:     parsed.data.price_cost,
      stock,
      color_variants: color_variants as unknown as object[],
      tags:           parsed.data.tags,
      is_published:   parsed.data.is_published,
      weight_g:       parsed.data.weight_g  ?? null,
      length_cm:      parsed.data.length_cm ?? null,
      width_cm:       parsed.data.width_cm  ?? null,
      height_cm:      parsed.data.height_cm ?? null,
    },
  });
  if (saved.count === 0) {
    return NextResponse.json(
      { error: "Este producto cambió mientras lo editabas (puede ser una venta). Cerralo y abrilo de nuevo para ver el stock actual." },
      { status: 409 }
    );
  }
  invalidateCatalog();

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const salesCount = await prisma.sale.count({ where: { product_id: id } });
  if (salesCount > 0) {
    return NextResponse.json(
      { error: "Este producto tiene ventas registradas y no puede eliminarse" },
      { status: 409 }
    );
  }

  await prisma.product.delete({ where: { id } });
  invalidateCatalog();
  return NextResponse.json({ ok: true });
}
