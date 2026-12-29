"use client";

import Image from "next/image";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { couponDiscount } from "@/lib/coupons";
import { quoteShipping } from "@/lib/shipping";
import { variantText } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import type { CouponPublic } from "@/types";

/** Totales, con el cupón ya aplicado. Es el mismo cálculo que hace el servidor. */
export function useTotals(coupon: CouponPublic | null) {
  const subtotal = useCartStore((s) => s.totalPrice());
  const shippingType = useCartStore((s) => s.shippingType);
  const shippingCp = useCartStore((s) => s.shippingCp);
  const shipping = quoteShipping(shippingType, shippingCp);

  const discount = coupon ? couponDiscount(coupon, subtotal) : 0;
  const shippingCost = coupon?.type === "free_shipping" ? 0 : (shipping?.cost ?? 0);
  return { subtotal, shipping, shippingCost, discount, total: subtotal - discount + shippingCost };
}

export default function OrderSummary({ coupon, showItems = true }: { coupon: CouponPublic | null; showItems?: boolean }) {
  const items = useCartStore((s) => s.items);
  const { subtotal, shipping, shippingCost, discount, total } = useTotals(coupon);

  return (
    <>
      {showItems && (
        <ul className="mb-5 flex flex-col gap-4">
          {items.map((item) => (
            <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex items-center gap-4">
              <div className="relative h-[72px] w-[54px] shrink-0 overflow-hidden rounded bg-muted">
                {item.image && (
                  <Image src={item.image} alt="" fill loader={cloudinaryLoader} sizes="54px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1 leading-snug">
                <p className="truncate">{item.name}</p>
                <p className="text-sm text-muted-foreground">
                  {variantText(item.size, item.color)}{item.quantity > 1 && ` · ${item.quantity} unidades`}
                </p>
              </div>
              <span className="tabular-nums">{formatARS(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
      )}

      <dl className={`flex flex-col gap-2.5 tabular-nums ${showItems ? "border-t border-border pt-5" : ""}`}>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatARS(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-brand-green">
            <dt>Cupón {coupon?.code}</dt>
            <dd>−{formatARS(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{shipping?.label ?? "Envío"}</dt>
          <dd className="shrink-0">
            {!shipping ? <span className="text-muted-foreground">A elegir</span> : shippingCost === 0 ? "Gratis" : formatARS(shippingCost)}
          </dd>
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t border-border pt-4 text-xl font-medium">
          <dt>Total</dt>
          <dd>{formatARS(total)}</dd>
        </div>
      </dl>
    </>
  );
}
