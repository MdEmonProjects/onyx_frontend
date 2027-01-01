"use client";

import { useState } from "react";
import { api } from "../../client";
import { useAdmin } from "../_ui/AdminContext";
import { Empty, Loading, PageHead, Stars, styles, useLoad } from "../_ui/ui";

type Status = "PENDING" | "APPROVED" | "HIDDEN";
type Review = {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  name: string;
  title: string;
  text: string;
  device: string;
  status: Status;
  featured: boolean;
  createdAt: string;
};

const TABS: { status: Status; label: string }[] = [
  { status: "PENDING", label: "Waiting" },
  { status: "APPROVED", label: "Approved" },
  { status: "HIDDEN", label: "Hidden" },
];

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default function ReviewsPage() {
  const { refreshCounts } = useAdmin();
  const [status, setStatus] = useState<Status>("PENDING");
  const { data, error, reload } = useLoad<{ reviews: Review[]; counts: Record<Status, number> }>(
    `/api/admin/reviews?status=${status}`,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const act = async (review: Review, change: { status?: Status; featured?: boolean } | "delete") => {
    if (change === "delete" && !window.confirm(`Delete ${review.name}'s review for good?`)) return;
    setBusy(review.id);
    setActionError("");
    const res =
      change === "delete"
        ? await api(`/api/admin/reviews/${review.id}`, { method: "DELETE" })
        : await api(`/api/admin/reviews/${review.id}`, { method: "PATCH", body: change });
    setBusy(null);
    if (!res.ok) return setActionError(res.error);
    reload();
    refreshCounts();
  };

  const btn = `${styles.btn} ${styles.ghost} ${styles.small}`;

  return (
    <>
      <PageHead
        title="Ratings & reviews"
        lede="Reviews from product pages wait here until you approve them. Feature your favourite approved ones to show them on the home page."
      />

      <div className={styles.tabs} role="group" aria-label="Show reviews">
        {TABS.map((t) => (
          <button
            key={t.status}
            type="button"
            className={styles.tab}
            aria-pressed={status === t.status}
            onClick={() => setStatus(t.status)}
          >
            {t.label}
            {data && <span className={styles.tabCount}>{data.counts[t.status]}</span>}
          </button>
        ))}
      </div>

      {actionError && (
        <p className={styles.error} role="alert" style={{ marginBottom: 12 }}>
          {actionError}
        </p>
      )}

      {!data ? (
        <Loading error={error} />
      ) : data.reviews.length === 0 ? (
        <Empty icon={status === "PENDING" ? "check" : "reviews"}>
          <p style={{ margin: 0 }}>
            {status === "PENDING" ? "No reviews are waiting. You're all caught up." : "Nothing here yet."}
          </p>
        </Empty>
      ) : (
        <ul className={styles.reviewGrid}>
          {data.reviews.map((r) => (
            <li key={r.id} className={styles.reviewCard} aria-busy={busy === r.id}>
              <header>
                <div>
                  <strong>{r.name}</strong>
                  {r.device && <span> · {r.device}</span>}
                  <span className={styles.cellSub}>
                    Product:{" "}
                    <a href={`/products/${r.productId}#reviews`} target="_blank" rel="noopener">
                      {r.productName} ↗
                    </a>{" "}
                    · {when.format(new Date(r.createdAt))}
                  </span>
                  {r.featured && <span className={`${styles.pill} ${styles.pillDark}`}>Featured</span>}
                </div>
                <Stars value={r.rating} />
              </header>
              {r.title && <p className={styles.reviewTitle}>{r.title}</p>}
              <p className={styles.reviewText}>{r.text}</p>
              <footer>
                {r.status !== "APPROVED" && (
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.approve} ${styles.small}`}
                    disabled={busy === r.id}
                    onClick={() => act(r, { status: "APPROVED" })}
                  >
                    Approve
                  </button>
                )}
                {r.status === "APPROVED" && (
                  <button
                    type="button"
                    className={btn}
                    disabled={busy === r.id}
                    onClick={() => act(r, { featured: !r.featured })}
                  >
                    {r.featured ? "Remove from home page" : "Feature on home page"}
                  </button>
                )}
                {r.status !== "HIDDEN" && (
                  <button type="button" className={btn} disabled={busy === r.id} onClick={() => act(r, { status: "HIDDEN" })}>
                    Hide
                  </button>
                )}
                <button
                  type="button"
                  className={`${styles.btn} ${styles.danger} ${styles.small}`}
                  disabled={busy === r.id}
                  onClick={() => act(r, "delete")}
                >
                  Delete
                </button>
              </footer>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
