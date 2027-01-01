"use client";

import { useSearchParams } from "next/navigation";
import type { Product } from "@/lib/catalog";
import { ShopView } from "./ShopView";

/** Feeds the URL's filters to the shop. Needs a <Suspense> around it. */
export function ShopWithFilters({ products }: { products: Product[] }) {
  return <ShopView products={products} query={useSearchParams().toString()} />;
}
