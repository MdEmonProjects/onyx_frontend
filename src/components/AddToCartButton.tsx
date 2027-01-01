"use client";

import { useEffect, useState } from "react";
import { productBrands, type Finish, type Product } from "@/lib/catalog";
import { useCart } from "./CartProvider";
import { CheckIcon } from "./Icons";
import { OptionsDialog } from "./OptionsDialog";

type Props = {
  product: Product;
  /** Colour picked on the card; the dialog starts from it. */
  finish: Finish;
  /** Phone to start from, when the shopper already said which one. */
  modelId?: string;
  className?: string;
};

/**
 * The product card's add button. It asks for the phone model and any other
 * option in a dialog first, and adds straight away only when there is
 * nothing to choose.
 */
export function AddToCartButton({ product, finish, modelId, className }: Props) {
  const { add } = useCart();
  const [choosing, setChoosing] = useState(false);
  const [added, setAdded] = useState(false);

  const devices = productBrands(product).flatMap((b) => b.devices);
  const hasChoice = devices.length !== 1 || product.finishes.length > 1 || (product.caseTypes?.length ?? 0) > 1;

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [added]);

  const itemName = `${product.name} in ${finish.name}`;

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={product.soldOut ? `${itemName} is sold out` : `Add ${itemName} to cart`}
        aria-haspopup={hasChoice ? "dialog" : undefined}
        disabled={product.soldOut}
        onClick={() => {
          if (hasChoice) {
            setChoosing(true);
            return;
          }
          add({
            productId: product.id,
            finishId: finish.id,
            modelId: devices[0].id,
            caseTypeId: product.caseTypes?.[0]?.id,
          });
          setAdded(true);
        }}
      >
        {added ? (
          <>
            <CheckIcon />
            Added
          </>
        ) : product.soldOut ? (
          "Sold out"
        ) : (
          "Add"
        )}
      </button>
      <span className="srOnly" role="status">
        {added ? "Added to cart" : ""}
      </span>

      {choosing && (
        <OptionsDialog
          product={product}
          initialFinish={finish}
          initialModelId={modelId}
          onClose={() => setChoosing(false)}
          onAdd={(line) => {
            add(line);
            setAdded(true);
          }}
        />
      )}
    </>
  );
}
