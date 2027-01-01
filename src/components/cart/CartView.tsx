"use client";

import Link from "next/link";
import { MAX_QTY, lineKey, resolveLine, type ResolvedLine } from "@/lib/cart";
import { productBrands, taka, type Product } from "@/lib/catalog";
import { site } from "@/lib/site";
import { useCart } from "../CartProvider";
import { BagIcon, CloseIcon, ServiceGlyph } from "../Icons";
import { LinePhoto } from "./LinePhoto";
import styles from "./Cart.module.css";

export function CartView({ products }: { products: Product[] }) {
  const { lines, count, ready, remove } = useCart();
  const rows = lines.map((line) => ({ key: lineKey(line), line, item: resolveLine(line, products) }));
  const subtotal = rows.reduce((sum, { item, line }) => sum + (item ? item.unitPrice * line.qty : 0), 0);
  const gone = rows.some((r) => !r.item);
  const noModel = rows.some((r) => r.item && !r.item.device);

  if (!ready || lines.length === 0) {
    return (
      <div className={styles.page}>
        <div className="wrap">
          {ready ? (
            <EmptyCart />
          ) : (
            <p className={styles.loading} role="status">
              Loading your cart…
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="wrap">
        <header className={styles.head}>
          <h1 className="title">Your cart</h1>
          <p>
            {count} {count === 1 ? "item" : "items"}
          </p>
        </header>

        <div className={styles.layout}>
          <ul className={styles.lines} aria-label="Items in your cart">
            {rows.map(({ key, line, item }) =>
              item ? (
                <Line key={key} id={key} item={item} />
              ) : (
                <li key={key} className={`${styles.line} ${styles.gone}`}>
                  <div>
                    <p className={styles.name}>
                      {products.find((p) => p.id === line.productId)?.name ?? "This case"} is no longer available
                    </p>
                    <p className={styles.meta}>Remove it to continue with the rest of your order.</p>
                  </div>
                  <button type="button" className={styles.textButton} onClick={() => remove(key)}>
                    Remove
                  </button>
                </li>
              ),
            )}
          </ul>

          <aside className={styles.summary} aria-labelledby="summary-title">
            <h2 id="summary-title" className={styles.cardTitle}>
              Order summary
            </h2>
            <dl className={styles.totals}>
              <div>
                <dt>Subtotal</dt>
                <dd>{taka(subtotal)}</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>
                  {taka(site.delivery.DHAKA.fee)} in Dhaka, {taka(site.delivery.OUTSIDE.fee)} elsewhere
                </dd>
              </div>
            </dl>
            {gone || noModel ? (
              <>
                <p className={styles.notice}>
                  {gone ? "Remove the items that are no longer available." : "Choose a phone model for every case."}
                </p>
                <button type="button" className={styles.primary} disabled>
                  Checkout
                </button>
              </>
            ) : (
              <Link href="/checkout" className={styles.primary}>
                Checkout
              </Link>
            )}
            <Link href="/#best-sellers" className={styles.keep}>
              Continue shopping
            </Link>
            <ul className={styles.promises}>
              <li>
                <ServiceGlyph name="wallet" />
                Cash on delivery across Bangladesh
              </li>
              <li>
                <ServiceGlyph name="swap" />
                7-day exchange on every case
              </li>
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Line({ id, item }: { id: string; item: ResolvedLine }) {
  const { setQty, setModel, remove } = useCart();
  const { line, product, finish, device, caseType, unitPrice } = item;
  const name = `${product.name} in ${finish.name}`;

  return (
    <li className={styles.line}>
      <Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden="true">
        <LinePhoto finish={finish} device={device} src={finish.photos?.[0] ?? product.gallery?.[0]} />
      </Link>

      <div className={styles.info}>
        <div className={styles.infoTop}>
          <div>
            <h2 className={styles.name}>
              <Link href={`/products/${product.id}`}>{product.name}</Link>
            </h2>
            <p className={styles.meta}>
              {finish.name}
              {caseType && `, ${caseType.name}`}
            </p>
          </div>
          <button type="button" className={styles.remove} onClick={() => remove(id)} aria-label={`Remove ${name}`}>
            <CloseIcon />
          </button>
        </div>

        <label className={styles.model}>
          <span className="srOnly">Phone model for {name}</span>
          <select value={device?.id ?? ""} data-missing={!device} onChange={(e) => setModel(id, e.target.value)}>
            {!device && (
              <option value="" disabled>
                Choose your phone model
              </option>
            )}
            {productBrands(product).map((brand) => (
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

        <div className={styles.infoFoot}>
          <div className={styles.qty} role="group" aria-label={`Quantity of ${name}`}>
            <button type="button" onClick={() => setQty(id, line.qty - 1)} disabled={line.qty <= 1} aria-label="One less">
              −
            </button>
            <span aria-live="polite">{line.qty}</span>
            <button type="button" onClick={() => setQty(id, line.qty + 1)} disabled={line.qty >= MAX_QTY} aria-label="One more">
              +
            </button>
          </div>
          <p className={styles.price}>
            {line.qty > 1 && <span>{taka(unitPrice)} each</span>}
            {taka(unitPrice * line.qty)}
          </p>
        </div>
      </div>
    </li>
  );
}

export function EmptyCart() {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>
        <BagIcon />
      </span>
      <h1 className="title">Your cart is empty</h1>
      <p>Pick a case for your phone and it will wait for you here.</p>
      <Link href="/#best-sellers" className="btn btnDark">
        See best sellers
      </Link>
    </div>
  );
}
