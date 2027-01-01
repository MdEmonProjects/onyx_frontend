import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductBuy } from "@/components/product/ProductBuy";
import { ProductSkeleton } from "@/components/product/ProductSkeleton";
import { ProductReviews } from "@/components/product/ProductReviews";
import { RelatedRail } from "@/components/product/RelatedRail";
import { ReviewsProvider } from "@/components/product/ReviewsProvider";
import { collections, productBrands, productDescription, productSpecs, relatedProducts } from "@/lib/catalog";
import { getProduct, getProducts } from "@/lib/store";
import styles from "./page.module.css";

/**
 * Products that exist at build time are prerendered; ones added later in
 * /admin render on first visit. Cache Components needs at least one entry,
 * so an empty store returns a placeholder id that simply 404s.
 */
export async function generateStaticParams() {
  const products = await getProducts();
  return products.length ? products.map((product) => ({ id: product.id })) : [{ id: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return {};
  return {
    title: product.name,
    description: `${product.name}: ${product.material}. For ${productBrands(product)
      .flatMap((b) => b.devices.map((d) => d.name))
      .join(", ")}. Delivered across Bangladesh.`,
  };
}

/**
 * The page itself never reads `params`: with partial prefetching the App Shell
 * is shared by every product link, so the URL-specific part renders inside
 * <Suspense> and only the stone band below is in the shell.
 */
export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <Suspense
      fallback={
        <div className={styles.top}>
          <div className="wrap">
            <ProductSkeleton />
          </div>
        </div>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/products/[id]">, "params">) {
  const { id } = await params;
  const [product, products] = await Promise.all([getProduct(id), getProducts()]);
  if (!product) notFound();

  const collection = collections.find((c) => c.id === product.collection);

  return (
    <ReviewsProvider key={product.id} productId={product.id}>
      <div className={styles.top}>
        <div className="wrap">
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <ol>
              <li>
                <Link href="/">Home</Link>
              </li>
              {collection && (
                <li>
                  <Link href={collection.href}>{collection.name}</Link>
                </li>
              )}
              <li aria-current="page">{product.name}</li>
            </ol>
          </nav>

          <ProductBuy
            product={product}
            brands={productBrands(product)}
            description={productDescription(product)}
            specs={productSpecs(product)}
          />
        </div>
      </div>

      <ProductReviews productId={product.id} productName={product.name} />

      <section className={styles.related} aria-labelledby="related-title">
        <div className="wrap">
          <RelatedRail products={relatedProducts(product, products, 8)} />
        </div>
      </section>
    </ReviewsProvider>
  );
}
