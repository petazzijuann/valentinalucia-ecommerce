import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma/client";
import { getAllProducts } from "@/lib/catalog";
import { getPurchasableColors } from "@/lib/stock";
import OrderView from "@/components/pedido/OrderView";
import type { CustomerAddress, OrderItem } from "@/types";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };

export default async function PedidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, products] = await Promise.all([
    prisma.order.findUnique({ where: { id } }),
    getAllProducts().catch(() => []),
  ]);
  if (!order) notFound();

  // Los pedidos viejos no guardaban la foto: se busca la del producto.
  const imageOf = (item: OrderItem): string | null => {
    if (item.image) return item.image;
    const product = products.find((p) => p.id === item.product_id);
    if (!product) return null;
    const colors = getPurchasableColors(product);
    return (colors.find((c) => c.name === item.color) ?? colors[0]).images[0] ?? null;
  };

  const { CBU, ALIAS_CBU, TITULAR_CUENTA } = process.env;

  return (
    <OrderView
      order={{
        id:              order.id,
        status:          order.status,
        payment_method:  order.payment_method,
        customer_name:   order.customer_name,
        customer_phone:  order.customer_phone,
        address:         order.customer_address as unknown as CustomerAddress,
        items:           (order.items as unknown as OrderItem[]).map((i) => ({ ...i, image: imageOf(i) })),
        total:           Number(order.total_amount),
        discount:        Number(order.discount_amount ?? 0),
        coupon_code:     order.coupon_code,
        shipping_method: order.shipping_method,
        shipping_label:  order.shipping_carrier_name,
        shipping_days:   order.shipping_days_label,
        shippingCost:    Number(order.shipping_cost ?? 0),
        hasProof:        !!order.payment_proof_url,
      }}
      bank={CBU || ALIAS_CBU ? { alias: ALIAS_CBU ?? "", cbu: CBU ?? "", holder: TITULAR_CUENTA ?? "" } : null}
    />
  );
}
