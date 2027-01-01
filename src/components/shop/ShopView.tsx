"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { brands, collections, productBrands, type Product } from "@/lib/catalog";
import { ProductCard } from "../ProductCard";
import grid from "../ProductGrid.module.css";
import styles from "./Shop.module.css";

const sorts = [
  { id: "", label: "Featured" },
  { id: "price-low", label: "Price: low to high" },
  { id: "price-high", label: "Price: high to low" },
];

const fits = (product: Product, modelId: string) =>
  productBrands(product).some((b) => b.devices.some((d) => d.id === modelId));

/**
 * Every case, narrowed by the filters in the URL:
 * /shop?model=iphone-18-pro&collection=clear&sort=price-low
 * Values that don't exist are ignored.
 */
export function ShopView({ products, query }: { products: Product[]; query: string }) {
  const router = useRouter();
  const params = new URLSearchParams(query);

  const model = brands.flatMap((b) => b.devices).find((d) => d.id === params.get("model"));
  const collection = collections.find((c) => c.id === params.get("collection"));
  const sort = sorts.find((s) => s.id === params.get("sort"))?.id ?? "";

  const hrefWith = (key: string, value: string) => {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value);
    else next.delete(key);
    return next.size ? `/shop?${next}` : "/shop";
  };
  const go = (key: string, value: string) => router.replace(hrefWith(key, value), { scroll: false });

  const shown = products.filter(
    (p) => (!model || fits(p, model.id)) && (!collection || p.collection === collection.id),
  );
  if (sort) shown.sort((a, b) => (sort === "price-low" ? a.price - b.price : b.price - a.price));

  // Offer only what the shop has, plus whatever a link already picked.
  const modelGroups = brands
    .map((b) => ({ ...b, devices: b.devices.filter((d) => d === model || products.some((p) => fits(p, d.id))) }))
    .filter((b) => b.devices.length > 0);
  const materials = collections.filter((c) => c === collection || products.some((p) => p.collection === c.id));

  const heading = collection?.name ?? (model ? `${model.name} cases` : "All cases");

  return (
    <div className={styles.page}>
      <div className="wrap">
        <header className={styles.head}>
          <h1 className="title">{heading}</h1>
          {collection && <p>{collection.blurb}</p>}
        </header>

        <div className={styles.bar}>
          <nav className={styles.materials} aria-label="Filter by material">
            {[{ id: "", name: "All" }, ...materials].map((c) => (
              <Link
                key={c.id}
                href={hrefWith("collection", c.id)}
                replace
                scroll={false}
                aria-current={c.id === (collection?.id ?? "") ? "true" : undefined}
              >
                {c.name}
              </Link>
            ))}
          </nav>

          <div className={styles.selects}>
            <label>
              <span className="srOnly">Phone model</span>
              <select value={model?.id ?? ""} onChange={(e) => go("model", e.target.value)}>
                <option value="">All phone models</option>
                {modelGroups.map((brand) => (
                  <optgroup key={brand.id} label={brand.name}>
                    {brand.devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              <span className="srOnly">Sort by</span>
              <select value={sort} onChange={(e) => go("sort", e.target.value)}>
                {sorts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <p className={styles.count} role="status">
          {shown.length} {shown.length === 1 ? "case" : "cases"}
          {collection && model && ` for ${model.name}`}
        </p>

        {shown.length > 0 ? (
          <ul className={grid.grid}>
            {shown.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} modelId={model?.id} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <h2>{products.length ? "No cases match yet" : "New cases are on the way"}</h2>
            {products.length > 0 && (
              <>
                <p>Try another phone model or material.</p>
                <Link href="/shop" className="btn btnDark">
                  Show all cases
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
