import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { createPaymentLink } from "@/lib/astropay/client";
import { lockProducts, moveStock, TX_OPTIONS } from "@/lib/orders/fulfill";
import { availableUnits, type StockState } from "@/lib/orders/stock-ops";
import { couponDiscount, couponProblem } from "@/lib/coupons";
import { isNational, isPickup, quoteShipping } from "@/lib/shipping";
import { invalidateCatalog } from "@/lib/catalog";
import { notifyAdmin } from "@/lib/telegram/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getPurchasableColors } from "@/lib/stock";
import { sizeLabel } from "@/lib/sizes";
import { SITE_URL } from "@/lib/site";
import { formatARS, normalizeText } from "@/lib/utils";
import type { CreateOrderResponse, OrderErrorBody, OrderItem } from "@/types";

const LOCAL_ADDRESS = { street: "Retiro en el local", city: "", province: "", zip: "" };

const orderSchema = z.object({
  customer_name:    z.string().trim().min(2).max(120),
  customer_email:   z.string().trim().toLowerCase().email().max(200),
  customer_phone:   z.string().trim().min(6).max(40),
  // Con retiro en el local no se pide dirección.
  customer_address: z.object({
    street:   z.string().trim().max(200),
    city:     z.string().trim().max(120),
    province: z.string().trim().max(120),
    zip:      z.string().trim().max(10),
  }),
  items: z.array(z.object({
    product_id: z.string().min(1).max(64),
    size:       z.string().min(1).max(20),
    color:      z.string().max(60).nullable().optional(),
    qty:        z.number().int().positive().max(50),
  })).min(1).max(50),
  payment_method:  z.enum(["astropay", "transfer"]),
  shipping_method: z.string().max(40),
  coupon_code:     z.string().trim().max(40).nullable().optional(),
  // Total que vio el cliente. Si no coincide con el real, no se crea el pedido.
  expected_total:  z.number().min(0).optional(),
});

/** Error esperable (falta de stock, cupón vencido…): corta la transacción. */
class OrderError extends Error {
  constructor(public status: number, public body: OrderErrorBody) {
    super(body.message);
  }
}

export async function POST(request: NextRequest) {
  if (!rateLimit(`order:${clientIp(request)}`, 8, 10 * 60_000)) {
    return NextResponse.json(
      { error: "rate_limit", message: "Hiciste muchos pedidos seguidos. Esperá unos minutos e intentá de nuevo." } satisfies OrderErrorBody,
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "Revisá los datos: falta completar algo o hay un dato inválido." } satisfies OrderErrorBody,
      { status: 400 }
    );
  }
  const data = parsed.data;
  const { street, city, province, zip } = data.customer_address;

  // ── Envío: el costo se calcula acá, no se toma el del navegador ──
  const shipping = quoteShipping(data.shipping_method, zip);
  if (!shipping) {
    return NextResponse.json(
      {
        error: "shipping",
        message: isNational(data.shipping_method)
          ? "No tenemos tarifa de envío para ese código postal. Revisalo o escribinos."
          : "Elegí cómo querés recibir tu pedido.",
      } satisfies OrderErrorBody,
      { status: 400 }
    );
  }
  if (!isPickup(shipping.type) && (street.length < 3 || city.length < 2 || province.length < 2 || zip.length < 4)) {
    return NextResponse.json(
      { error: "address", message: "Completá la dirección de envío." } satisfies OrderErrorBody,
      { status: 400 }
    );
  }

  let order;
  try {
    // Todo o nada: valida stock y cupón, descuenta y crea el pedido en una
    // sola transacción, con los productos bloqueados.
    order = await prisma.$transaction(async (tx) => {
      await lockProducts(tx, data.items.map((i) => i.product_id));

      const products = await tx.product.findMany({
        where:  { id: { in: data.items.map((i) => i.product_id) }, is_published: true },
        select: { id: true, name: true, slug: true, price_sale: true, images: true, stock: true, color_variants: true },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      // Nombre y precio salen de la base (el navegador se puede manipular).
      const items: OrderItem[] = data.items.map((i) => {
        const p = byId.get(i.product_id);
        if (!p) {
          throw new OrderError(409, {
            error: "unavailable",
            message: "Uno de los productos ya no está disponible. Sacalo del carrito para seguir.",
            product_id: i.product_id,
          });
        }
        // El color se guarda como está escrito en el producto; sin colores va null.
        const colors = getPurchasableColors(p);
        const color  = colors[0].name === null
          ? null
          : colors.find((c) => normalizeText(c.name!).trim() === normalizeText(i.color ?? "").trim());
        if (color === undefined) {
          throw new OrderError(409, {
            error: "unavailable",
            message: `${p.name}: ese color ya no está disponible. Sacalo del carrito para seguir.`,
            product_id: p.id, size: i.size, color: i.color ?? null,
          });
        }
        return {
          product_id: p.id, slug: p.slug, name: p.name, size: i.size,
          color: color?.name ?? null,
          image: (color ?? colors[0]).images[0] ?? null,
          qty: i.qty, price: Number(p.price_sale),
        };
      });

      // El mismo talle/color puede venir en dos renglones: se suman.
      const wanted = new Map<string, OrderItem>();
      for (const i of items) {
        const key = JSON.stringify([i.product_id, i.size, i.color]);
        const prev = wanted.get(key);
        wanted.set(key, prev ? { ...prev, qty: prev.qty + i.qty } : i);
      }
      for (const i of wanted.values()) {
        const p = byId.get(i.product_id)!;
        const available = availableUnits(p as unknown as StockState, i.size, i.color) ?? 0;
        if (available < i.qty) {
          const what = `${i.name} (talle ${sizeLabel(i.size)}${i.color ? `, ${i.color}` : ""})`;
          throw new OrderError(409, {
            error: "stock",
            message: available > 0
              ? `De ${what} ${available === 1 ? "queda 1 unidad" : `quedan ${available} unidades`}. Ajustá la cantidad para seguir.`
              : `Se agotó ${what}. Sacalo del carrito para seguir.`,
            product_id: i.product_id, size: i.size, color: i.color ?? null, available,
          });
        }
      }

      const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

      // ── Cupón ──
      let discount = 0;
      let freeShipping = false;
      let couponCode: string | null = null;
      if (data.coupon_code) {
        const coupon = await tx.coupon.findUnique({ where: { code: data.coupon_code.toUpperCase() } });
        const invalid = new OrderError(409, {
          error: "coupon",
          message: "El cupón ya no es válido para esta compra. Quitalo para seguir.",
        });
        if (!coupon || couponProblem(coupon, subtotal)) throw invalid;
        const claim = await tx.coupon.updateMany({
          where: { id: coupon.id, stock: { gt: 0 } },
          data:  { stock: { decrement: 1 }, used_count: { increment: 1 } },
        });
        if (claim.count === 0) throw invalid;
        discount     = couponDiscount(coupon, subtotal);
        freeShipping = coupon.type === "free_shipping";
        couponCode   = coupon.code;
      }

      const shippingCost = freeShipping ? 0 : shipping.cost;
      const total        = subtotal - discount + shippingCost;

      if (data.expected_total !== undefined && Math.abs(data.expected_total - total) > 0.5) {
        throw new OrderError(409, {
          error: "total_changed",
          message: `Se actualizaron los precios: el total ahora es ${formatARS(total)}. Revisalo y confirmá de nuevo.`,
          prices: Object.fromEntries(items.map((i) => [i.product_id, i.price])),
        });
      }

      await moveStock(tx, items, -1);

      return tx.order.create({
        data: {
          customer_name:    data.customer_name,
          customer_email:   data.customer_email,
          customer_phone:   data.customer_phone,
          customer_address: isPickup(shipping.type) ? LOCAL_ADDRESS : data.customer_address,
          items:            items as unknown as object[],
          total_amount:     total,
          payment_method:   data.payment_method,
          status:           "pending_payment",

          shipping_method:     shipping.type,
          shipping_cost:       shippingCost > 0 ? shippingCost : null,
          shipping_cp:         isPickup(shipping.type) ? null : zip || null,
          shipping_days_label: shipping.days_label,
          shipping_carrier_name: shipping.label,

          coupon_code:     couponCode,
          discount_amount: discount > 0 ? discount : null,
        },
      });
    }, TX_OPTIONS);
  } catch (err) {
    if (err instanceof OrderError) return NextResponse.json(err.body, { status: err.status });
    console.error("Error al crear el pedido:", err);
    return NextResponse.json(
      { error: "server", message: "No pudimos crear el pedido. No se cobró nada: intentá de nuevo." } satisfies OrderErrorBody,
      { status: 500 }
    );
  }

  invalidateCatalog();
  const total   = Number(order.total_amount);
  const baseUrl = SITE_URL;

  after(async () => {
    const items = order.items as unknown as OrderItem[];
    await Promise.all([
      notifyAdmin(
        `🛍️ Nuevo pedido #${order.id.slice(0, 8).toUpperCase()}\n\n` +
        items.map((i) => `• ${i.name} · ${sizeLabel(i.size)}${i.color ? ` · ${i.color}` : ""} ×${i.qty}`).join("\n") +
        `\n\nTotal: ${formatARS(total)}${order.coupon_code ? ` (cupón ${order.coupon_code})` : ""}` +
        `\nEntrega: ${shipping.label}` +
        `\nClienta: ${order.customer_name} · ${order.customer_phone}` +
        `\n\nPendiente de pago: ${baseUrl}/admin/pedidos`
      ),
      // Suscribir el email (si ya existe no hace nada)
      prisma.subscriber
        .upsert({ where: { email: order.customer_email }, update: {}, create: { email: order.customer_email } })
        .catch(() => null),
    ]);
  });

  const response: CreateOrderResponse = {
    order_id:       order.id,
    total_amount:   total,
    payment_method: data.payment_method,
  };

  if (data.payment_method === "transfer") {
    response.transfer_info = {
      cbu:     process.env.CBU ?? "",
      alias:   process.env.ALIAS_CBU ?? "",
      titular: process.env.TITULAR_CUENTA ?? "",
      amount:  total,
    };
    return NextResponse.json(response, { status: 201 });
  }

  // AstroPay
  try {
    const { paymentUrl, paymentId } = await createPaymentLink({
      orderId:       order.id,
      amount:        total,
      customerEmail: data.customer_email,
      description:   `Valentina Lucia · Pedido #${order.id.slice(0, 8).toUpperCase()}`,
      redirectUrl:   `${baseUrl}/pedido/${order.id}`,
      callbackUrl:   `${baseUrl}/api/webhooks/astropay`,
    });

    await prisma.order.update({
      where: { id: order.id },
      data:  { astropay_payment_id: paymentId },
    });

    response.payment_url = paymentUrl;
  } catch (err) {
    console.error("AstroPay error:", err);
    response.payment_url = `${baseUrl}/pedido/${order.id}`;
  }

  return NextResponse.json(response, { status: 201 });
}
