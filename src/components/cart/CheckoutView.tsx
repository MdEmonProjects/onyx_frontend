"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { lineKey, resolveLine, type ResolvedLine } from "@/lib/cart";
import { taka, type Product } from "@/lib/catalog";
import {
  deliveryZones,
  districts,
  isPaymentOn,
  parsePhone,
  paymentLabels,
  paymentMethods,
  type DeliveryZone,
  type PaymentMethod,
} from "@/lib/orders";
import { site } from "@/lib/site";
import { useCart } from "../CartProvider";
import { EmptyCart } from "./CartView";
import { LinePhoto } from "./LinePhoto";
import styles from "./Cart.module.css";

type Form = {
  name: string;
  phone: string;
  zone: DeliveryZone;
  district: string;
  address: string;
  note: string;
  paymentMethod: PaymentMethod;
  paymentRef: string;
};
type Errors = Partial<Record<keyof Form, string>>;

const methods = paymentMethods.filter(isPaymentOn);

/** The same rules as the server (src/app/api/orders), so most mistakes show without a round trip. */
function check(form: Form): Errors {
  const errors: Errors = {};
  if (form.name.trim().length < 2) errors.name = "Enter your name.";
  if (!parsePhone(form.phone)) errors.phone = "Enter a mobile number like 01712 345678.";
  if (form.zone === "OUTSIDE" && !form.district) errors.district = "Choose your district.";
  if (form.address.trim().length < 5) errors.address = "Enter your full address: house, road and area.";
  if (form.paymentMethod !== "COD" && form.paymentRef.trim().length < 6)
    errors.paymentRef = "Enter the transaction ID from your payment message.";
  return errors;
}

export function CheckoutView({ products }: { products: Product[] }) {
  const router = useRouter();
  const { lines, ready, clear } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  /** The id of this checkout. A changed order gets a new one; the same order sent twice keeps it. */
  const attempt = useRef({ order: "", key: "" });
  const [form, setForm] = useState<Form>({
    name: "",
    phone: "",
    zone: "DHAKA",
    district: "",
    address: "",
    note: "",
    paymentMethod: "COD",
    paymentRef: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<{ text: string; stale?: boolean } | null>(null);
  const [state, setState] = useState<"editing" | "sending" | "placed">("editing");

  const resolved = lines.map((line) => resolveLine(line, products));
  const items = resolved.filter((i): i is ResolvedLine => i !== null && i.device !== undefined);

  if (!ready || state === "placed") {
    return (
      <div className={styles.page}>
        <div className="wrap">
          <p className={styles.loading} role="status">
            {state === "placed" ? "Order placed. Opening your confirmation…" : "Loading checkout…"}
          </p>
        </div>
      </div>
    );
  }
  if (lines.length === 0 || items.length !== lines.length) {
    return (
      <div className={styles.page}>
        <div className="wrap">
          {lines.length === 0 ? (
            <EmptyCart />
          ) : (
            <div className={styles.empty}>
              <h1 className="title">Your cart needs a look</h1>
              <p>An item is no longer available or still needs a phone model.</p>
              <Link href="/cart" className="btn btnDark">
                Go to your cart
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.line.qty, 0);
  const fee = site.delivery[form.zone].fee;
  const total = subtotal + fee;

  const set = <K extends keyof Form>(field: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (state !== "editing") return;
    setProblem(null);
    const found = check(form);
    if (Object.keys(found).length) return showErrors(found);

    const order = JSON.stringify({ ...form, lines, total });
    if (attempt.current.order !== order) attempt.current = { order, key: crypto.randomUUID() };
    setState("sending");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, lines, total, checkoutKey: attempt.current.key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setState("placed");
        clear();
        router.replace(`/order/${data.id}`);
        return;
      }
      if (data.field in form) showErrors({ [data.field]: data.error });
      else setProblem({ text: data.error ?? "We couldn't place your order. Please try again.", stale: data.stale });
    } catch {
      setProblem({ text: "We couldn't reach the store. Check your connection and try again; you won't be charged twice." });
    }
    setState("editing");
  };

  /** Props every text field shares. */
  const field = (name: "name" | "phone" | "address" | "note" | "paymentRef") => ({
    name,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(name, e.target.value),
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const error = (name: keyof Form) =>
    errors[name] && (
      <span id={`${name}-error`} className={styles.fieldError} role="alert">
        {errors[name]}
      </span>
    );

  return (
    <div className={styles.page}>
      <div className="wrap">
        <header className={styles.head}>
          <h1 className="title">Checkout</h1>
          <p>
            <Link href="/cart" className="textLink">
              Edit cart
            </Link>
          </p>
        </header>

        <form ref={formRef} className={styles.layout} onSubmit={submit} noValidate>
          <div className={styles.cards}>
            <section className={styles.card} aria-labelledby="contact-title">
              <h2 id="contact-title" className={styles.cardTitle}>
                Contact
              </h2>
              <div className={styles.grid}>
                <label className={styles.field}>
                  Full name
                  <input {...field("name")} autoComplete="name" maxLength={80} />
                  {error("name")}
                </label>
                <label className={styles.field}>
                  Mobile number
                  <input
                    {...field("phone")}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={30}
                    placeholder="01XXX XXXXXX"
                  />
                  {error("phone")}
                </label>
              </div>
              <p className={styles.hint}>We call this number to confirm your order.</p>
            </section>

            <section className={styles.card} aria-labelledby="delivery-title">
              <h2 id="delivery-title" className={styles.cardTitle}>
                Delivery
              </h2>
              <fieldset className={styles.choices}>
                <legend className="srOnly">Delivery area</legend>
                {deliveryZones.map((zone) => (
                  <label key={zone} className={styles.choice}>
                    <input type="radio" name="zone" checked={form.zone === zone} onChange={() => set("zone", zone)} />
                    <span>
                      <strong>{site.delivery[zone].label}</strong>
                      {site.delivery[zone].time}
                    </span>
                    <b>{taka(site.delivery[zone].fee)}</b>
                  </label>
                ))}
              </fieldset>
              <div className={styles.grid}>
                {form.zone === "OUTSIDE" && (
                  <label className={`${styles.field} ${styles.full}`}>
                    District
                    <select
                      name="district"
                      value={form.district}
                      onChange={(e) => set("district", e.target.value)}
                      aria-invalid={errors.district ? true : undefined}
                      aria-describedby={errors.district ? "district-error" : undefined}
                    >
                      <option value="" disabled>
                        Choose a district
                      </option>
                      {districts.map((d) => (
                        <option key={d} value={d}>
                          {d === "Dhaka" ? "Dhaka (outside the city)" : d}
                        </option>
                      ))}
                    </select>
                    {error("district")}
                  </label>
                )}
                <label className={`${styles.field} ${styles.full}`}>
                  Full address
                  <textarea
                    {...field("address")}
                    autoComplete="street-address"
                    rows={3}
                    maxLength={300}
                    placeholder="House, road, area, landmark"
                  />
                  {error("address")}
                </label>
                <label className={`${styles.field} ${styles.full}`}>
                  Note for us (optional)
                  <textarea {...field("note")} rows={2} maxLength={500} />
                  {error("note")}
                </label>
              </div>
            </section>

            <section className={styles.card} aria-labelledby="payment-title">
              <h2 id="payment-title" className={styles.cardTitle}>
                Payment
              </h2>
              <fieldset className={styles.choices}>
                <legend className="srOnly">Payment method</legend>
                {methods.map((method) => (
                  <label key={method} className={styles.choice}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={form.paymentMethod === method}
                      onChange={() => set("paymentMethod", method)}
                    />
                    <span>
                      <strong>{paymentLabels[method]}</strong>
                      {method === "COD"
                        ? "Pay the courier when your case arrives"
                        : "Send the total, then enter the transaction ID"}
                    </span>
                  </label>
                ))}
              </fieldset>
              {form.paymentMethod !== "COD" && (
                <div className={styles.payNow}>
                  <p>
                    Send <strong>{taka(total)}</strong> to <strong>{site.payment[form.paymentMethod]}</strong> with{" "}
                    {paymentLabels[form.paymentMethod]}.
                  </p>
                  <label className={styles.field}>
                    Transaction ID
                    <input {...field("paymentRef")} autoComplete="off" maxLength={40} spellCheck={false} />
                    {error("paymentRef")}
                  </label>
                </div>
              )}
            </section>
          </div>

          <aside className={styles.summary} aria-labelledby="summary-title">
            <h2 id="summary-title" className={styles.cardTitle}>
              Order summary
            </h2>
            <ul className={styles.mini}>
              {items.map((i) => (
                <li key={lineKey(i.line)}>
                  <LinePhoto finish={i.finish} device={i.device} src={i.finish.photos?.[0] ?? i.product.gallery?.[0]} />
                  <span>
                    <strong>{i.product.name}</strong>
                    {[i.finish.name, i.caseType?.name, i.device?.name].filter(Boolean).join(", ")}
                    <br />
                    Qty {i.line.qty}
                  </span>
                  <b>{taka(i.unitPrice * i.line.qty)}</b>
                </li>
              ))}
            </ul>
            <dl className={styles.totals}>
              <div>
                <dt>Subtotal</dt>
                <dd>{taka(subtotal)}</dd>
              </div>
              <div>
                <dt>Delivery, {site.delivery[form.zone].label.toLowerCase().replace("dhaka", "Dhaka")}</dt>
                <dd>{taka(fee)}</dd>
              </div>
              <div className={styles.grand}>
                <dt>Total</dt>
                <dd>{taka(total)}</dd>
              </div>
            </dl>
            {problem && (
              <p className={styles.problem} role="alert">
                {problem.text}{" "}
                {problem.stale && (
                  <button type="button" className="textLink" onClick={() => window.location.reload()}>
                    Reload
                  </button>
                )}
              </p>
            )}
            <button type="submit" className={styles.primary} disabled={state === "sending"}>
              {state === "sending" ? "Placing your order…" : "Place order"}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
