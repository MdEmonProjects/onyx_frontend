"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { taka } from "@/lib/catalog";
import { orderNumber, orderStatuses, orderStatusLabels, paymentLabels, type OrderStatus, type PaymentMethod } from "@/lib/orders";
import { Icon } from "../_ui/icons";
import { Empty, Loading, PageHead, styles, useLoad } from "../_ui/ui";
import { StatusPill } from "./StatusPill";

type Tab = OrderStatus | "ALL";
type Row = {
  id: string;
  number: number;
  status: OrderStatus;
  customerName: string;
  phone: string;
  district: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  total: number;
  pieces: number;
  createdAt: string;
};

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export function OrderList({ initialStatus }: { initialStatus: Tab }) {
  const [status, setStatus] = useState<Tab>(initialStatus);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Search once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ page: String(page) });
  if (status !== "ALL") params.set("status", status);
  if (query) params.set("q", query);
  const { data, error, reload } = useLoad<{
    orders: Row[];
    page: number;
    pages: number;
    counts: Record<OrderStatus, number>;
  }>(`/api/admin/orders?${params}`);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) reload();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const all = data ? orderStatuses.reduce((sum, s) => sum + data.counts[s], 0) : 0;

  return (
    <>
      <PageHead title="Orders" lede="Confirm new orders, track delivery and record payments. Newest first." />

      <div className={styles.tabs} role="group" aria-label="Show orders">
        {(["ALL", ...orderStatuses] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={styles.tab}
            aria-pressed={status === tab}
            onClick={() => {
              setStatus(tab);
              setPage(1);
            }}
          >
            {tab === "ALL" ? "All" : orderStatusLabels[tab]}
            {data && <span className={styles.tabCount}>{tab === "ALL" ? all : data.counts[tab]}</span>}
          </button>
        ))}
      </div>

      <div className={styles.filters}>
        <label className={styles.search}>
          <Icon name="search" size={17} />
          <input
            className={styles.input}
            aria-label="Search orders"
            placeholder="Search order number, phone or name"
            value={search}
            maxLength={80}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {error && data && <Loading error={error} />}
      {!data ? (
        <Loading error={error} />
      ) : data.orders.length === 0 ? (
        <Empty icon="orders">
          <p>{query ? "No orders match your search." : status === "ALL" ? "No orders yet." : "No orders with this status."}</p>
        </Empty>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Items</th>
                  <th scope="col">Total</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td className={styles.nowrap}>
                      <Link href={`/admin/orders/${o.id}`} className={styles.rowTitle}>
                        {orderNumber(o.number)}
                      </Link>
                      <span className={styles.cellSub}>{when.format(new Date(o.createdAt))}</span>
                    </td>
                    <td>
                      {o.customerName}
                      <span className={styles.cellSub}>
                        {o.phone} · {o.district}
                      </span>
                    </td>
                    <td>{o.pieces}</td>
                    <td className={`${styles.nowrap} ${styles.price}`}>{taka(o.total)}</td>
                    <td className={styles.nowrap}>
                      {paymentLabels[o.paymentMethod]}
                      <span className={styles.cellSub}>{o.paid ? "Paid" : "Not paid"}</span>
                    </td>
                    <td>
                      <StatusPill status={o.status} />
                    </td>
                    <td>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                        aria-label={`Open ${orderNumber(o.number)}`}
                        title="Open"
                      >
                        <Icon name="eye" size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <div className={styles.pager}>
              <button
                type="button"
                className={`${styles.btn} ${styles.ghost} ${styles.small}`}
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Newer
              </button>
              Page {data.page} of {data.pages}
              <button
                type="button"
                className={`${styles.btn} ${styles.ghost} ${styles.small}`}
                disabled={page >= data.pages}
                onClick={() => setPage(page + 1)}
              >
                Older
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
