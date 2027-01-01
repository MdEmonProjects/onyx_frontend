"use client";

import { useState } from "react";
import { taka } from "@/lib/catalog";
import {
  orderNumber,
  orderStatuses,
  orderStatusLabels,
  paymentLabels,
  type DeliveryZone,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/orders";
import { site } from "@/lib/site";
import { api } from "../../../client";
import { useAdmin } from "../../_ui/AdminContext";
import { Loading, PageHead, Switch, Thumb, styles, useLoad } from "../../_ui/ui";
import { StatusPill } from "../StatusPill";

type Order = {
  id: string;
  number: number;
  status: OrderStatus;
  customerName: string;
  phone: string;
  zone: DeliveryZone;
  district: string;
  /** Empty on newer orders, where it is part of the address. */
  area: string;
  address: string;
  note: string;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  paid: boolean;
  subtotal: number;
  deliveryFee: number;
  total: number;
  adminNote: string;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    finishName: string;
    deviceName: string;
    caseType: string;
    image: string | null;
    unitPrice: number;
    qty: number;
  }[];
};

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

/** The usual next step for each status, offered as one button. */
const nextStep: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  PENDING: { status: "CONFIRMED", label: "Confirm order" },
  CONFIRMED: { status: "SHIPPED", label: "Mark as shipped" },
  SHIPPED: { status: "DELIVERED", label: "Mark as delivered" },
};

export function OrderDetail({ id }: { id: string }) {
  const { refreshCounts } = useAdmin();
  const { data, error, setData } = useLoad<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`);
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const back = { href: "/admin/orders", label: "All orders" };
  if (!data) {
    return (
      <>
        <PageHead title="Order" back={back} />
        <Loading error={error} />
      </>
    );
  }
  const { order } = data;
  const next = nextStep[order.status];
  const note = draftNote ?? order.adminNote;

  const save = async (body: Partial<Pick<Order, "status" | "paid" | "adminNote">>, done: string) => {
    setSaving(true);
    setMessage(null);
    const res = await api<{ order: Order }>(`/api/admin/orders/${order.id}`, { method: "PATCH", body });
    setSaving(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setData(res.data);
    if (body.adminNote !== undefined) setDraftNote(null);
    setMessage({ ok: true, text: done });
    refreshCounts();
  };

  const setStatus = (status: OrderStatus) => {
    if (
      status === "CANCELLED" &&
      !window.confirm(`Cancel ${orderNumber(order.number)}? The customer sees this on their order page.`)
    )
      return;
    save({ status }, `${orderNumber(order.number)} is now ${orderStatusLabels[status].toLowerCase()}.`);
  };

  return (
    <>
      <PageHead title={orderNumber(order.number)} lede={`Placed ${when.format(new Date(order.createdAt))}`} back={back}>
        {next && (
          <button type="button" className={styles.btn} disabled={saving} onClick={() => setStatus(next.status)}>
            {next.label}
          </button>
        )}
      </PageHead>

      {message && (
        <p className={message.ok ? styles.ok : styles.error} role={message.ok ? "status" : "alert"} style={{ marginBottom: 16 }}>
          {message.text}
        </p>
      )}

      <div className={styles.formLayout}>
        <div className={styles.formMain}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Items</h2>
            <div className={styles.tableWrap} style={{ marginTop: 12 }}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Price</th>
                    <th scope="col">Qty</th>
                    <th scope="col" className={styles.end}>
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <div className={styles.cellMain}>
                          <Thumb src={i.image} />
                          <div>
                            <span className={styles.rowTitle}>{i.productName}</span>
                            <small>{[i.deviceName, i.finishName, i.caseType].filter(Boolean).join(" · ")}</small>
                            <small className={styles.phoneQty}>
                              Qty {i.qty} × {taka(i.unitPrice)}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td className={styles.nowrap}>{taka(i.unitPrice)}</td>
                      <td>{i.qty}</td>
                      <td className={`${styles.nowrap} ${styles.price} ${styles.end}`}>{taka(i.unitPrice * i.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={styles.orderTotals}>
              <div>
                <span>Subtotal</span>
                <span>{taka(order.subtotal)}</span>
              </div>
              <div>
                <span>Delivery</span>
                <span>{taka(order.deliveryFee)}</span>
              </div>
              <div>
                <span>Total</span>
                <span>{taka(order.total)}</span>
              </div>
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Customer and delivery</h2>
            <dl className={`${styles.facts} ${styles.grid2}`} style={{ marginTop: 12 }}>
              <div>
                <dt>Name</dt>
                <dd>{order.customerName}</dd>
              </div>
              <div>
                <dt>Mobile</dt>
                <dd>
                  <a href={`tel:+88${order.phone}`}>{order.phone}</a> ·{" "}
                  <a href={`https://wa.me/88${order.phone}`} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{order.address}</dd>
              </div>
              <div>
                <dt>District</dt>
                <dd>
                  {[order.area, order.district].filter(Boolean).join(", ")} ({site.delivery[order.zone].label.toLowerCase().replace("dhaka", "Dhaka")})
                </dd>
              </div>
              {order.note && (
                <div className={styles.span2}>
                  <dt>Note from the customer</dt>
                  <dd>{order.note}</dd>
                </div>
              )}
            </dl>
          </section>
        </div>

        <div className={styles.formAside}>
          <section className={`${styles.card} ${styles.stack}`}>
            <div className={styles.subHead}>
              <h2 className={styles.cardTitle}>Status</h2>
              <StatusPill status={order.status} />
            </div>
            <label className={styles.field}>
              Change status
              <select
                className={styles.select}
                value={order.status}
                disabled={saving}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
              >
                {orderStatuses.map((s) => (
                  <option key={s} value={s}>
                    {orderStatusLabels[s]}
                  </option>
                ))}
              </select>
              <span className={styles.hint}>The customer sees this on their order page.</span>
            </label>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Payment</h2>
            <dl className={styles.facts} style={{ marginTop: 12 }}>
              <div>
                <dt>Method</dt>
                <dd>{paymentLabels[order.paymentMethod]}</dd>
              </div>
              {order.paymentRef && (
                <div>
                  <dt>Transaction ID (check it before you mark this paid)</dt>
                  <dd>{order.paymentRef}</dd>
                </div>
              )}
            </dl>
            <Switch
              label="Paid"
              hint={order.paid ? `${taka(order.total)} received` : `${taka(order.total)} not received yet`}
              checked={order.paid}
              onChange={(paid) => {
                if (!saving) save({ paid }, paid ? "Marked as paid." : "Marked as not paid.");
              }}
            />
          </section>

          <section className={`${styles.card} ${styles.stack}`}>
            <label className={styles.field}>
              Staff note
              <span className={styles.hint}>Courier tracking, call notes. Customers can&apos;t see it.</span>
              <textarea
                className={styles.textarea}
                value={note}
                maxLength={2000}
                onChange={(e) => setDraftNote(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={`${styles.btn} ${styles.ghost}`}
              disabled={saving || note === order.adminNote}
              onClick={() => save({ adminNote: note }, "Note saved.")}
            >
              Save note
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
