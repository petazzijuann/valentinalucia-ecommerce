import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma/client";
import { invalidateCatalog } from "@/lib/catalog";
import { applyDelta, type StockState } from "@/lib/orders/stock-ops";
import type { OrderItem } from "@/types";

export type Tx = Prisma.TransactionClient;

export const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

/**
 * Bloquea los productos hasta que termine la transacción: dos compras (o una
 * compra y una venta por el bot) de la misma prenda se procesan de a una, y no
 * pueden vender las dos la última unidad.
 */
export async function lockProducts(tx: Tx, ids: string[]): Promise<void> {
  const unique = [...new Set(ids)].sort();
  if (unique.length === 0) return;
  await tx.$queryRaw`SELECT id FROM products WHERE id IN (${Prisma.join(unique)}) ORDER BY id FOR UPDATE`;
}

type StockMove = Pick<OrderItem, "product_id" | "size" | "color" | "qty">;

/** Descuenta (sign = -1) o devuelve (sign = 1) el stock. Llamar después de `lockProducts`. */
export async function moveStock(tx: Tx, items: StockMove[], sign: 1 | -1): Promise<void> {
  const rows = await tx.product.findMany({
    where:  { id: { in: [...new Set(items.map((i) => i.product_id))] } },
    select: { id: true, stock: true, color_variants: true },
  });
  for (const row of rows) {
    let state = { stock: row.stock ?? {}, color_variants: row.color_variants ?? [] } as unknown as StockState;
    for (const item of items) {
      if (item.product_id === row.id) state = applyDelta(state, item.size, item.color, sign * item.qty);
    }
    await tx.product.update({
      where: { id: row.id },
      data:  { stock: state.stock, color_variants: state.color_variants as unknown as object[] },
    });
  }
}

/**
 * Confirma el pago: marca el pedido y registra las ventas, todo junto o nada.
 * Devuelve false si el pedido no estaba pendiente, así un doble clic o un
 * aviso de pago repetido no duplican ventas.
 */
export async function fulfillOrder(orderId: string, paymentMethod: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, status: "pending_payment" },
      data:  { status: "payment_confirmed" },
    });
    if (claim.count === 0) return false;

    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    const items = order.items as unknown as OrderItem[];

    // El descuento se reparte entre las prendas, para que Ventas y el panel
    // muestren lo que se cobró de verdad.
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const factor   = subtotal > 0 ? (subtotal - Number(order.discount_amount ?? 0)) / subtotal : 1;

    const products = await tx.product.findMany({
      where:  { id: { in: items.map((i) => i.product_id) } },
      select: { id: true, price_cost: true },
    });
    const costs = new Map(products.map((p) => [p.id, p.price_cost]));

    await tx.sale.createMany({
      data: items.flatMap((item) => {
        const cost = costs.get(item.product_id);
        if (cost === undefined) return [];
        return [{
          product_id:     item.product_id,
          product_name:   item.name,
          size:           item.size,
          quantity:       item.qty,
          sale_price:     Math.round(item.price * factor * 100) / 100,
          cost_price:     cost,
          channel:        "online",
          payment_method: paymentMethod,
          order_id:       orderId,
        }];
      }),
    });
    return true;
  }, TX_OPTIONS);
}

/**
 * Cancela un pedido pendiente y devuelve el stock y el uso del cupón.
 * Devuelve false si no estaba pendiente: así un doble clic no devuelve el
 * stock dos veces.
 */
export async function cancelOrder(orderId: string): Promise<boolean> {
  const cancelled = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, status: "pending_payment" },
      data:  { status: "cancelled" },
    });
    if (claim.count === 0) return false;

    const order = await tx.order.findUniqueOrThrow({
      where:  { id: orderId },
      select: { items: true, coupon_code: true },
    });
    const items = order.items as unknown as OrderItem[];
    await lockProducts(tx, items.map((i) => i.product_id));
    await moveStock(tx, items, 1);

    if (order.coupon_code) {
      await tx.coupon.updateMany({
        where: { code: order.coupon_code, used_count: { gt: 0 } },
        data:  { stock: { increment: 1 }, used_count: { decrement: 1 } },
      });
    }
    return true;
  }, TX_OPTIONS);

  if (cancelled) invalidateCatalog();
  return cancelled;
}
