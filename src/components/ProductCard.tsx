"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { finishSwatch, taka, type Product } from "@/lib/catalog";
import { AddToCartButton } from "./AddToCartButton";
import { CaseArt } from "./CaseArt";
import styles from "./ProductCard.module.css";

type Props = {
  product: Product;
  /** The phone the shopper is browsing for, chosen for them when they add the case. */
  modelId?: string;
};

export function ProductCard({ product, modelId }: Props) {
  const [finish, setFinish] = useState(product.finishes[0]);
  const href = `/products/${product.id}`;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {product.isNew && <span className={styles.tag}>New</span>}
        <Link href={href} className={styles.mediaLink} tabIndex={-1} aria-hidden="true">
          {finish.photos?.[0] ? (
            <Image
              src={finish.photos[0]}
              alt=""
              fill
              sizes="(max-width: 760px) 50vw, (max-width: 1080px) 33vw, 25vw"
              className={styles.photo}
            />
          ) : (
            <CaseArt finish={finish} className={styles.case} />
          )}
        </Link>
        <AddToCartButton product={product} finish={finish} modelId={modelId} className={styles.add} />
      </div>

      <div className={styles.info}>
        <h3 className={styles.name}>
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className={styles.price}>{taka(product.price)}</p>
        <p className={styles.material}>{product.material}</p>

        <fieldset className={styles.finishes}>
          <legend className="srOnly">{product.name} colour</legend>
          {product.finishes.map((option) => (
            <label key={option.id} className={styles.swatch}>
              <input
                type="radio"
                name={`finish-${product.id}`}
                checked={option.id === finish.id}
                onChange={() => setFinish(option)}
                className="srOnly"
              />
              <span
                className={styles.dot}
                style={{ background: finishSwatch(option) }}
              />
              <span className="srOnly">{option.name}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </article>
  );
}
