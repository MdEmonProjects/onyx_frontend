"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { collections, taka } from "@/lib/catalog";
import { orderStatusLabels, type OrderStatus } from "@/lib/orders";
import { useAdmin } from "./_ui/AdminContext";
import { Icon, type IconName } from "./_ui/icons";
import { Stars, styles, useLoad } from "./_ui/ui";

type Range = 7 | 30 | 90;
type Status = "PENDING" | "APPROVED" | "HIDDEN";
type ReviewDay = { date: string; received: number; approved: number };
type Stats = {
  generatedAt: string;
  products: number;
  published: number;
  soldOut: number;
  collections: { id: string; count: number }[];
  categories: number;
  banners: number;
  pending: number;
  pendingOrders: number;
  confirmedOrders: number;
  newOrders24h: number;
  latestPending: { id: string; rating: number; name: string; text: string; productName: string; createdAt: string }[];
  report: {
    received: number;
    averageRating: number | null;
    statuses: Record<Status, number>;
    daily: ReviewDay[];
    topProducts: { id: string; name: string; count: number }[];
  } | null;
  sales: {
    orders: number;
    value: number;
    average: number;
    statuses: { status: OrderStatus; count: number }[];
    daily: { date: string; orders: number; value: number }[];
  } | null;
};

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const integer = new Intl.NumberFormat("en-US");
const statusLabels: [Status, string][] = [
  ["PENDING", "Waiting for approval"],
  ["APPROVED", "Approved"],
  ["HIDDEN", "Hidden"],
];
const collectionName = (id: string) => collections.find((c) => c.id === id)?.name ?? (id === "everyday" ? "Everyday" : id);

export default function OverviewPage() {
  const { admin } = useAdmin();
  const [days, setDays] = useState<Range>(30);
  const { data, error, loading, reload } = useLoad<Stats>(`/api/admin/stats?days=${days}`);

  // Keep an open dashboard current.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) reload();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const report = data?.report;
  const sales = data?.sales;

  return (
    <div className={styles.dash}>
      <div className={styles.hero}>
        <div className={styles.heroTop}>
          <div>
            <p className={styles.heroEyebrow}>Onyx Q · Control center</p>
            <h1 className={styles.heroTitle}>Good to see you, {admin.name.split(" ")[0] || admin.email.split("@")[0]}.</h1>
            <p className={styles.heroText}>Your orders, products and customer reviews in one place.</p>
          </div>
          <div className={styles.heroTools}>
            <div className={styles.ranges} role="group" aria-label="Report period">
              {([7, 30, 90] as const).map((range) => (
                <button key={range} type="button" aria-pressed={days === range} onClick={() => setDays(range)}>
                  {range} days
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.refresh}
              onClick={reload}
              disabled={loading}
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
            >
              <Icon name="refresh" size={17} />
            </button>
          </div>
        </div>
        <div className={styles.heroFoot}>
          <span>
            <Icon name="calendar" size={14} /> Report dates use Dhaka time
          </span>
          {data && <span>Updated {when.format(new Date(data.generatedAt))}</span>}
        </div>
      </div>

      {!data && !error && (
        <div role="status" className={styles.notice}>
          Loading dashboard reports…
        </div>
      )}
      {error && (
        <div role="alert" className={`${styles.notice} ${styles.noticeBad}`}>
          <span>{error}</span>
          <button type="button" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {data && (
        <section className={styles.section} aria-labelledby="operations-heading">
          <SectionHead
            id="operations-heading"
            eyebrow="01 / Live"
            title="Daily operations"
            note="A live view of the store and the tasks that need attention."
          />
          <div className={styles.cards2}>
            <Stat href="/admin/orders" icon="orders" tone="blue" label="New orders" value={data.newOrders24h}>
              Placed in the last 24 hours
            </Stat>
            <Stat href="/admin/orders?status=PENDING" icon="clock" tone="amber" label="Pending orders" value={data.pendingOrders}>
              Waiting for confirmation
            </Stat>
            <Stat href="/admin/orders?status=CONFIRMED" icon="truck" label="Ready to send" value={data.confirmedOrders}>
              Confirmed, not with the courier yet
            </Stat>
            <Stat href="/admin/products" icon="products" tone="green" label="Products in the shop" value={data.published}>
              Visible to shoppers now
            </Stat>
            <Stat href="/admin/products" icon="alert" tone="rose" label="Sold out" value={data.soldOut}>
              Products marked as sold out
            </Stat>
            <Stat href="/admin/reviews" icon="message" tone="amber" label="Reviews to moderate" value={data.pending}>
              Waiting for approval
            </Stat>
          </div>
        </section>
      )}

      {sales && (
        <section className={styles.section} aria-labelledby="sales-heading">
          <SectionHead
            id="sales-heading"
            eyebrow="02 / Commerce"
            title="Sales performance"
            note={`Orders placed in the last ${sales.daily.length} days. Cancelled orders are left out of value and average.`}
            link={{ href: "/admin/orders", label: "View orders" }}
          />
          <div className={styles.cards3}>
            <Stat icon="orders" tone="blue" label="Orders placed" value={sales.orders}>
              Includes all order statuses
            </Stat>
            <Stat icon="chart" tone="green" label="Order value" value={taka(sales.value)}>
              With delivery, without cancelled orders
            </Stat>
            <Stat icon="upRight" label="Average order value" value={taka(sales.average)}>
              Per order that wasn&apos;t cancelled
            </Stat>
          </div>
          <div className={styles.trendRow}>
            <Trend
              title="Daily sales trend"
              note="Orders placed by day · Dhaka time"
              dates={sales.daily.map((d) => d.date)}
              metrics={[
                { label: "Order value", values: sales.daily.map((d) => d.value), format: taka },
                { label: "Orders", values: sales.daily.map((d) => d.orders), format: integer.format },
              ]}
            />
            <div className={styles.tile}>
              <p className={styles.tileTitle}>Order status</p>
              <p className={styles.tileNote}>Current status of orders placed in this period</p>
              <div className={styles.tileBody}>
                <Breakdown
                  total={sales.orders}
                  rows={sales.statuses.map((s) => ({ id: s.status, label: orderStatusLabels[s.status], count: s.count }))}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {report && (
        <section className={styles.section} aria-labelledby="reviews-heading">
          <SectionHead
            id="reviews-heading"
            eyebrow="03 / Customers"
            title="Review performance"
            note={`Reviews left on product pages in the last ${report.daily.length} days.`}
            link={{ href: "/admin/reviews", label: "View reviews" }}
          />
          <div className={styles.cards3}>
            <Stat icon="message" tone="blue" label="Reviews received" value={report.received}>
              Includes all review statuses
            </Stat>
            <Stat icon="check" tone="green" label="Approved" value={report.statuses.APPROVED}>
              Received in this period and now on the store
            </Stat>
            <Stat icon="reviews" label="Average rating" value={report.averageRating?.toFixed(1) ?? "—"}>
              Out of 5 stars, all statuses
            </Stat>
          </div>
          <div className={styles.trendRow}>
            <Trend
              title="Daily review trend"
              note="Reviews by the day they were left · Dhaka time"
              dates={report.daily.map((d) => d.date)}
              metrics={[
                { label: "Received", values: report.daily.map((d) => d.received), format: integer.format },
                { label: "Approved", values: report.daily.map((d) => d.approved), format: integer.format },
              ]}
            />
            <div className={styles.tile}>
              <p className={styles.tileTitle}>Review status</p>
              <p className={styles.tileNote}>Current status of reviews received in this period</p>
              <div className={styles.tileBody}>
                <Breakdown
                  total={report.received}
                  rows={statusLabels.map(([status, label]) => ({ id: status, label, count: report.statuses[status] }))}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {data && (
        <section className={styles.section} aria-labelledby="catalogue-heading">
          <SectionHead
            id="catalogue-heading"
            eyebrow="04 / Catalogue"
            title="Product catalogue"
            note="Everything saved in the store, including hidden products."
            link={{ href: "/admin/products", label: "View products" }}
          />
          <div className={styles.cards4}>
            <Stat icon="products" label="Total products" value={data.products}>
              In the shop and hidden
            </Stat>
            <Stat icon="eyeOff" tone="amber" label="Hidden products" value={data.products - data.published}>
              Saved but not on the site
            </Stat>
            <Stat icon="banners" tone="green" label="Hero banners" value={data.banners}>
              Slides at the top of the home page
            </Stat>
            <Stat icon="categories" tone="blue" label="Category tiles" value={data.categories}>
              Shown on the home page
            </Stat>
          </div>
          <div className={styles.halves}>
            <div className={styles.tile}>
              <p className={styles.tileTitle}>Products by collection</p>
              <p className={styles.tileNote}>Share of all saved products</p>
              <div className={styles.tileBody}>
                {data.collections.length === 0 ? (
                  <p className={styles.tileEmpty}>No products yet.</p>
                ) : (
                  <Breakdown
                    total={data.products}
                    rows={data.collections.map((c) => ({ id: c.id, label: collectionName(c.id), count: c.count }))}
                  />
                )}
              </div>
            </div>
            <div className={styles.tile}>
              <p className={styles.tileTitle}>Most reviewed products</p>
              <p className={styles.tileNote}>New reviews by product in the last {report?.daily.length ?? days} days</p>
              <div className={styles.tileBody}>
                {!report?.topProducts.length ? (
                  <p className={styles.tileEmpty}>No reviews in this period.</p>
                ) : (
                  <ol className={styles.ranked} style={{ margin: 0, padding: 0, listStyle: "none" }}>
                    {report.topProducts.map((p, i) => (
                      <li key={p.id}>
                        <span className={styles.rank}>{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <div className={styles.barHead}>
                            <span>{p.name}</span>
                            <strong>{integer.format(p.count)}</strong>
                          </div>
                          <div className={styles.bar} data-tone="green">
                            <span style={{ width: `${(p.count / report.topProducts[0].count) * 100}%` }} />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {data && data.latestPending.length > 0 && (
        <section className={styles.section} aria-labelledby="inbox-heading">
          <SectionHead
            id="inbox-heading"
            eyebrow="05 / Inbox"
            title="Waiting for approval"
            note="New reviews stay off the store until you approve them."
            link={{ href: "/admin/reviews", label: `Moderate all ${data.pending}` }}
          />
          <ul className={`${styles.tile} ${styles.pendingList}`}>
            {data.latestPending.map((r) => (
              <li key={r.id} className={styles.review}>
                <div className={styles.reviewHead}>
                  <Stars value={r.rating} />
                  <strong>{r.name}</strong>
                  <span>on {r.productName}</span>
                  <span>{when.format(new Date(r.createdAt))}</span>
                </div>
                <p className={styles.reviewText}>{r.text.length > 220 ? `${r.text.slice(0, 220)}…` : r.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SectionHead({
  id,
  eyebrow,
  title,
  note,
  link,
}: {
  id: string;
  eyebrow: string;
  title: string;
  note: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className={styles.sectionHead}>
      <div>
        <p className={styles.sectionEyebrow}>{eyebrow}</p>
        <h2 id={id} className={styles.sectionTitle}>
          {title}
        </h2>
        <p className={styles.sectionNote}>{note}</p>
      </div>
      {link && (
        <Link href={link.href} className={styles.sectionLink}>
          {link.label} <Icon name="right" size={16} />
        </Link>
      )}
    </div>
  );
}

function Stat({
  href,
  icon,
  tone,
  label,
  value,
  children,
}: {
  href?: string;
  icon: IconName;
  tone?: "green" | "blue" | "amber" | "rose";
  label: string;
  value: number | string;
  children: React.ReactNode;
}) {
  const body = (
    <>
      <div className={styles.statTop}>
        <span className={styles.statIcon} data-tone={tone}>
          <Icon name={icon} />
        </span>
        {href && <Icon name="upRight" size={17} />}
      </div>
      <p className={styles.statValue}>{typeof value === "number" ? integer.format(value) : value}</p>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statNote}>{children}</p>
    </>
  );
  return href ? (
    <Link href={href} className={styles.stat}>
      {body}
    </Link>
  ) : (
    <div className={styles.stat}>{body}</div>
  );
}

function Breakdown({ rows, total }: { rows: { id: string; label: string; count: number }[]; total: number }) {
  return (
    <div className={styles.bars}>
      {rows.map(({ id, label, count }) => {
        const percentage = total ? (count / total) * 100 : 0;
        return (
          <div key={id}>
            <div className={styles.barHead}>
              <span>{label}</span>
              <strong>
                {integer.format(count)} <small>({Math.round(percentage)}%)</small>
              </strong>
            </div>
            <div className={styles.bar}>
              <span style={{ width: `${percentage}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

type Metric = { label: string; values: number[]; format: (value: number) => string };

/** One number per day as a line over a soft fill, with buttons to switch between two of them. */
function Trend({ title, note, dates, metrics }: { title: string; note: string; dates: string[]; metrics: Metric[] }) {
  const [chosen, setChosen] = useState(0);
  const fill = useId();
  const { label, values, format } = metrics[chosen];
  const peak = Math.max(1, ...values);
  const total = values.reduce((sum, value) => sum + value, 0);
  const points = values.map((value, i) => ({
    x: 34 + (i * 650) / Math.max(1, values.length - 1),
    y: 188 - (value / peak) * 145,
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <div className={styles.tile}>
      <div className={styles.trendHead}>
        <div>
          <p className={styles.tileTitle}>{title}</p>
          <p className={styles.tileNote}>{note}</p>
        </div>
        <div className={styles.segmented} role="group" aria-label={`${title}: what to show`}>
          {metrics.map((m, i) => (
            <button key={m.label} type="button" aria-pressed={chosen === i} onClick={() => setChosen(i)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <p className={styles.trendTotal}>
        <strong>{format(total)}</strong> in selected period
      </p>
      <svg
        viewBox="0 0 720 210"
        className={styles.trendChart}
        role="img"
        aria-label={`${label} per day over ${dates.length} days: ${format(total)} in total, ${format(Math.max(0, ...values))} on the busiest day`}
      >
        <defs>
          <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#C9724F" stopOpacity="0.23" />
            <stop offset="100%" stopColor="#C9724F" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[43, 91, 140, 188].map((y) => (
          <line key={y} x1="34" x2="684" y1={y} y2={y} stroke="#e9edf0" strokeDasharray="4 5" />
        ))}
        <polygon points={`34,188 ${line} 684,188`} fill={`url(#${fill})`} />
        <polyline points={line} fill="none" stroke="#C9724F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(({ x, y }, i) => (
          <circle key={dates[i]} cx={x} cy={y} r={points.length <= 30 ? 3 : 2} fill="#C9724F">
            <title>{`${dates[i]}: ${format(values[i])}`}</title>
          </circle>
        ))}
      </svg>
      <div className={styles.trendDates}>
        {[0, Math.floor((dates.length - 1) / 2), dates.length - 1].map((i) => (
          <span key={i}>{dates[i]}</span>
        ))}
      </div>
    </div>
  );
}
