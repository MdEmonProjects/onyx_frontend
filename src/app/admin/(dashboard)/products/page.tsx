"use client";

import Link from "next/link";
import { useState } from "react";
import { collections, taka } from "@/lib/catalog";
import { Icon } from "../_ui/icons";
import { Empty, Loading, OrderButtons, PageHead, Thumb, styles, useLoad, useReorder } from "../_ui/ui";

const collectionName = (id: string) => collections.find((c) => c.id === id)?.name ?? (id === "everyday" ? "Everyday" : id);

type Row = {
  id: string;
  name: string;
  collection: string;
  price: number;
  published: boolean;
  soldOut: boolean;
  isNew: boolean;
  colours: { name: string; base: string }[];
  thumb: string | null;
  reviews: number;
};

export default function ProductsPage() {
  const { data, error, setData } = useLoad<{ products: Row[] }>("/api/admin/products");
  const { reorder, error: orderError } = useReorder<Row>("products");
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState("all");
  const [status, setStatus] = useState("all");

  const products = data?.products;
  const query = search.trim().toLowerCase();
  const filtering = query !== "" || collection !== "all" || status !== "all";
  const shown = (products ?? []).filter(
    (p) =>
      (!query || `${p.name} ${p.id} ${p.colours.map((c) => c.name).join(" ")}`.toLowerCase().includes(query)) &&
      (collection === "all" || p.collection === collection) &&
      (status === "all" ||
        (status === "published" && p.published) ||
        (status === "hidden" && !p.published) ||
        (status === "soldOut" && p.soldOut)),
  );

  return (
    <>
      <PageHead
        title="Products"
        lede="The order here is the order in the shop. Hidden products stay saved but don't appear on the site."
      >
        <Link href="/admin/products/new" className={styles.btn}>
          <Icon name="plus" size={18} />
          Add a product
        </Link>
      </PageHead>

      {orderError && (
        <p className={styles.error} role="alert" style={{ marginBottom: 12 }}>
          {orderError}
        </p>
      )}

      {!products ? (
        <Loading error={error} />
      ) : products.length === 0 ? (
        <Empty icon="products">
          <p>No products yet.</p>
          <Link href="/admin/products/new" className={styles.btn}>
            Add the first one
          </Link>
        </Empty>
      ) : (
        <>
          <div className={styles.counts}>
            <p className={styles.count}>
              Total products <strong>{products.length}</strong>
            </p>
            <p className={styles.count}>
              In the shop <strong>{products.filter((p) => p.published).length}</strong>
            </p>
            <p className={styles.count}>
              Hidden <strong>{products.filter((p) => !p.published).length}</strong>
            </p>
          </div>
          <div className={styles.filters}>
            <label className={styles.search}>
              <Icon name="search" size={17} />
              <input
                className={styles.input}
                aria-label="Search products"
                placeholder="Search name or colour"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              className={styles.select}
              aria-label="Filter by collection"
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
            >
              <option value="all">All collections</option>
              {[...new Set(products.map((p) => p.collection))].map((id) => (
                <option key={id} value={id}>
                  {collectionName(id)}
                </option>
              ))}
            </select>
            <select
              className={styles.select}
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="published">In the shop</option>
              <option value="hidden">Hidden</option>
              <option value="soldOut">Sold out</option>
            </select>
          </div>
          {shown.length === 0 ? (
            <Empty icon="search">
              <p>No products match.</p>
            </Empty>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Product</th>
                    <th scope="col">Collection</th>
                    <th scope="col">Price</th>
                    <th scope="col">Colours</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => {
                    // Moving works on the full list, so it's off while only part of it shows.
                    const i = products.indexOf(p);
                    return (
                      <tr key={p.id}>
                        <td>
                          <OrderButtons
                            name={p.name}
                            first={filtering || i === 0}
                            last={filtering || i === products.length - 1}
                            onMove={(dir) => reorder(products, i, dir, (next) => setData({ products: next }))}
                          />
                        </td>
                        <td>
                          <div className={styles.cellMain}>
                            <Thumb src={p.thumb} />
                            <div>
                              <Link href={`/admin/products/${p.id}`} className={styles.rowTitle}>
                                {p.name}
                              </Link>
                              {p.reviews > 0 && (
                                <small>
                                  {p.reviews} {p.reviews === 1 ? "review" : "reviews"}
                                </small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className={styles.nowrap}>{collectionName(p.collection)}</td>
                        <td className={`${styles.nowrap} ${styles.price}`}>{taka(p.price)}</td>
                        <td>
                          <span className={styles.dots} title={p.colours.map((c) => c.name).join(", ")}>
                            {p.colours.map((c) => (
                              <span key={c.name} className={styles.dot} style={{ background: c.base }} />
                            ))}
                          </span>
                        </td>
                        <td>
                          <div className={styles.pills}>
                            {p.published ? (
                              <span className={`${styles.pill} ${styles.pillLive}`}>In the shop</span>
                            ) : (
                              <span className={styles.pill}>Hidden</span>
                            )}
                            {p.soldOut && <span className={`${styles.pill} ${styles.pillWarn}`}>Sold out</span>}
                            {p.isNew && <span className={`${styles.pill} ${styles.pillDark}`}>New</span>}
                          </div>
                        </td>
                        <td>
                          <div className={styles.rowActions}>
                            {p.published && (
                              <a
                                href={`/products/${p.id}`}
                                target="_blank"
                                rel="noopener"
                                className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                                aria-label={`View ${p.name} in the shop`}
                                title="View in the shop"
                              >
                                <Icon name="eye" size={16} />
                              </a>
                            )}
                            <Link
                              href={`/admin/products/${p.id}`}
                              className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                              aria-label={`Edit ${p.name}`}
                              title="Edit"
                            >
                              <Icon name="edit" size={16} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
