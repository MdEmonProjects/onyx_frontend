import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { getProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  return <CartView products={await getProducts()} />;
}
