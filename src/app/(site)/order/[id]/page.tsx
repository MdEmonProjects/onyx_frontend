import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import styles from "@/components/cart/Cart.module.css";
import { BagIcon, CheckIcon } from "@/components/Icons";
import { taka } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { orderNumber, paymentLabels, type OrderStatus } from "@/lib/orders";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Dhaka" });

const steps: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Received" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "SHIPPED", label: "On its way" },
  { status: "DELIVERED", label: "Delivered" },
];

const messages: Record<OrderStatus, string> = {
  PENDING: "We'll call you to confirm it before we send it out.",
  CONFIRMED: "It's confirmed and we're getting it ready to send.",
  SHIPPED: "It's with the courier. Keep your phone close.",
  DELIVERED: "It's been delivered. Enjoy your new case.",
  CANCELLED: "This order was cancelled. Contact us if that's a surprise.",
};

/**
 * Orders are never prerendered. Cache Components wants one entry so the shop
 * header can be part of the page's shell, so this is a placeholder that 404s.
 */
export function generateStaticParams() {
  return [{ id: "_" }];
}

/** Confirmation after checkout, and the shopper's private page to follow the order. The random id is the key. */
export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <div className={styles.page}>
      <div className="wrap">
        <Suspense
          fallback={
            <p className={styles.loading} role="status">
              Loading your order…
            </p>
          }
        >
          <OrderDetails params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function OrderDetails({ params }: Pick<PageProps<"/order/[id]">, "params">) {
  const { id } = await params;
  await connection(); // always the order's current state
  const order = UUID.test(id)
    ? await prisma.order.findUnique({
        where: { id },
        omit: { adminNote: true, checkoutKey: true },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      })
    : null;
  if (!order) notFound();
  const reached = steps.findIndex((s) => s.status === order.status);

  return (
    <div className={styles.order}>
      <header className={styles.orderHead}>
        {order.status !== "CANCELLED" && (
          <span className={styles.tick}>
            <CheckIcon />
          </span>
        )}
        <h1 className="title">
          {order.status === "PENDING"
            ? `Thank you, ${order.customerName.split(" ")[0]}`
            : `Order ${order.status === "CANCELLED" ? "cancelled" : orderNumber(order.number)}`}
        </h1>
        <p>
          Order <strong>{orderNumber(order.number)}</strong>. {messages[order.status]}
        </p>
      </header>

      {order.status !== "CANCELLED" && (
        <ol className={styles.steps} aria-label="Order progress">
          {steps.map((s, i) => (
            <li key={s.status} data-done={i <= reached} aria-current={i === reached ? "step" : undefined}>
              {s.label}
            </li>
          ))}
        </ol>
      )}

      <section className={styles.card} aria-labelledby="items-title">
        <h2 id="items-title" className={styles.cardTitle}>
          What you ordered
        </h2>
        <ul className={styles.mini}>
          {order.items.map((i) => (
            <li key={i.id}>
              <span className={styles.photo}>{i.image ? <Image src={i.image} alt="" fill sizes="112px" /> : <BagIcon />}</span>
              <span>
                <strong>{i.productName}</strong>
                {[i.finishName, i.caseType, i.deviceName].filter(Boolean).join(", ")}
                <br />
                Qty {i.qty}
              </span>
              <b>{taka(i.unitPrice * i.qty)}</b>
            </li>
          ))}
        </ul>
        <dl className={styles.totals}>
          <div>
            <dt>Subtotal</dt>
            <dd>{taka(order.subtotal)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{taka(order.deliveryFee)}</dd>
          </div>
          <div className={styles.grand}>
            <dt>Total</dt>
            <dd>{taka(order.total)}</dd>
          </div>
        </dl>
      </section>

      <section className={`${styles.card} ${styles.facts}`} aria-label="Delivery and payment">
        <div>
          <h2 className={styles.cardTitle}>Delivery</h2>
          <p>
            {order.customerName}
            <br />
            {order.phone}
            <br />
            {order.address}
            <br />
            {[order.area, order.district].filter(Boolean).join(", ")}
          </p>
        </div>
        <div>
          <h2 className={styles.cardTitle}>Payment</h2>
          <p>
            {paymentLabels[order.paymentMethod]}
            {order.paid && ", paid"}
            {order.paymentRef && (
              <>
                <br />
                Transaction {order.paymentRef}
              </>
            )}
            <br />
            Placed {when.format(order.createdAt)}
          </p>
        </div>
      </section>

      <p className={styles.orderFoot}>
        Save this page&apos;s link to check on your order. Questions? Write to{" "}
        <a href={`mailto:${site.contact.email}`} className="textLink">
          {site.contact.email}
        </a>
      </p>
      <Link href="/" className="btn btnDark">
        Back to the store
      </Link>
    </div>
  );
}
