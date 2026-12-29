import type { Metadata } from "next";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false, follow: true } };

export default function CheckoutPage() {
  return <CheckoutForm />;
}
