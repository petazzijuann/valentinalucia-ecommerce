import type { Metadata } from "next";
import CartView from "@/components/checkout/CartView";

export const metadata: Metadata = { title: "Tu carrito", robots: { index: false, follow: true } };

export default function CarritoPage() {
  return <CartView />;
}
