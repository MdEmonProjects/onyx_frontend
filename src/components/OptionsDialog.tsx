"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { CartLine } from "@/lib/cart";
import { finishSwatch, productBrands, taka, type Finish, type Product } from "@/lib/catalog";
import { CaseArt } from "./CaseArt";
import { CloseIcon } from "./Icons";
import styles from "./OptionsDialog.module.css";

type Props = {
  product: Product;
  initialFinish: Finish;
  initialModelId?: string;
  onAdd: (line: Omit<CartLine, "qty">) => void;
  /** Called once the dialog has closed, whichever way that happened. */
  onClose: () => void;
};

/** Asks for the phone model, build and colour before a case goes in the cart. */
export function OptionsDialog({ product, initialFinish, initialModelId, onAdd, onClose }: Props) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const modelsRef = useRef<HTMLDivElement>(null);

  const brands = productBrands(product);
  const onlyDevice = brands.length === 1 && brands[0].devices.length === 1 ? brands[0].devices[0].id : "";

  const [finish, setFinish] = useState(initialFinish);
  const [brandId, setBrandId] = useState(
    () => (brands.find((b) => b.devices.some((d) => d.id === initialModelId)) ?? brands[0])?.id,
  );
  const [deviceId, setDeviceId] = useState(initialModelId ?? onlyDevice);
  const [caseTypeId, setCaseTypeId] = useState(product.caseTypes?.[0]?.id);
  const [missing, setMissing] = useState(false);

  const brand = brands.find((b) => b.id === brandId) ?? brands[0];
  const device = brand?.devices.find((d) => d.id === deviceId);
  const caseType = product.caseTypes?.find((c) => c.id === caseTypeId);
  const photo = finish.photos?.[0] ?? product.gallery?.[0];

  // showModal() traps focus, closes on Escape and hands focus back afterwards.
  useEffect(() => {
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    // Keep the scrollbar's space so the page behind doesn't jump sideways.
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
    };
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      // The form covers the whole dialog, so a press on the dialog itself is on the backdrop.
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      data-lenis-prevent
    >
      <form
        className={styles.sheet}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!device) {
            setMissing(true);
            modelsRef.current?.querySelector("input")?.focus();
            return;
          }
          onAdd({ productId: product.id, finishId: finish.id, modelId: device.id, caseTypeId: caseType?.id });
          close();
        }}
      >
        <header className={styles.head}>
          <div className={styles.photo}>
            {photo ? (
              <Image src={photo} alt="" fill sizes="96px" />
            ) : (
              <CaseArt finish={finish} camera={device?.camera} />
            )}
          </div>
          <div className={styles.headText}>
            <h2 id={`${id}-title`}>{product.name}</h2>
            <p>{product.material}</p>
            <p className={styles.price}>{taka(product.price + (caseType?.extra ?? 0))}</p>
          </div>
          <button type="button" className={styles.close} onClick={close} aria-label="Close">
            <CloseIcon />
          </button>
        </header>

        <div className={styles.body}>
          <fieldset aria-describedby={missing ? `${id}-error` : undefined}>
            <legend>Phone model</legend>
            {brands.length > 1 && (
              <div className={styles.brands} role="group" aria-label="Brand">
                {brands.map((b) => (
                  <button key={b.id} type="button" aria-pressed={b.id === brand.id} onClick={() => setBrandId(b.id)}>
                    {b.name}
                  </button>
                ))}
              </div>
            )}
            <div ref={modelsRef} className={styles.models} data-invalid={missing}>
              {brand?.devices.map((d) => (
                <label key={d.id} className={styles.option}>
                  <input
                    type="radio"
                    name={`${id}-model`}
                    className="srOnly"
                    checked={d.id === deviceId}
                    onChange={() => {
                      setDeviceId(d.id);
                      setMissing(false);
                    }}
                  />
                  {d.name}
                </label>
              ))}
            </div>
            {missing && (
              <p id={`${id}-error`} className={styles.error} role="alert">
                Choose your phone model first.
              </p>
            )}
          </fieldset>

          {product.caseTypes && product.caseTypes.length > 1 && (
            <fieldset>
              <legend>Case type</legend>
              <div className={styles.models}>
                {product.caseTypes.map((type) => (
                  <label key={type.id} className={styles.option}>
                    <input
                      type="radio"
                      name={`${id}-type`}
                      className="srOnly"
                      checked={type.id === caseTypeId}
                      onChange={() => setCaseTypeId(type.id)}
                    />
                    {type.name}
                    <small>{taka(product.price + type.extra)}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend>Colour</legend>
            <div className={styles.colours}>
              {product.finishes.map((option) => (
                <label key={option.id} className={`${styles.option} ${styles.colour}`}>
                  <input
                    type="radio"
                    name={`${id}-finish`}
                    className="srOnly"
                    checked={option.id === finish.id}
                    onChange={() => setFinish(option)}
                  />
                  <span style={{ background: finishSwatch(option) }} />
                  {option.name}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <footer className={styles.foot}>
          <button type="submit" className={styles.add}>
            Add to cart
          </button>
        </footer>
      </form>
    </dialog>
  );
}
