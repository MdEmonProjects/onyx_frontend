import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopView } from "@/components/shop/ShopView";
import { ShopWithFilters } from "@/components/shop/ShopWithFilters";
import { getProducts } from "@/lib/store";

export const metadata: Metadata = {
  title: "Shop all cases",
  description: "Every Onyx Q case in one place. Filter by phone model and material. Delivered across Bangladesh.",
};

/**
 * The filters live in the URL, which a prerendered page doesn't know, so the
 * static HTML carries the whole shop and the browser narrows it down.
 */
export default async function ShopPage() {
  const products = await getProducts();
  return (
    <Suspense fallback={<ShopView products={products} query="" />}>
      <ShopWithFilters products={products} />
    </Suspense>
  );
}
