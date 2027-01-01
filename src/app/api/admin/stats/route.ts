import { adminRoute, json } from "@/lib/admin/http";
import { prisma } from "@/lib/db";
import { orderStatuses } from "@/lib/orders";

const DAY = 86_400_000;
const RANGES = [7, 30, 90];
const dhakaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });

/**
 * GET → counts for the sidebar and overview, and the newest reviews waiting
 * for a decision. With ?days=7|30|90 it adds `report` and `sales`: reviews
 * and orders over that many days (Dhaka time, today included).
 */
export const GET = adminRoute(async ({ request }) => {
  const days = Number(new URL(request.url).searchParams.get("days"));
  const ranged = RANGES.includes(days);
  const now = Date.now();
  const [
    products,
    published,
    soldOut,
    byCollection,
    categories,
    banners,
    pending,
    pendingOrders,
    confirmedOrders,
    newOrders24h,
    latestPending,
    report,
    sales,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { published: true } }),
    prisma.product.count({ where: { soldOut: true } }),
    prisma.product.groupBy({ by: ["collection"], _count: true }),
    prisma.category.count({ where: { published: true } }),
    prisma.banner.count({ where: { published: true } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "CONFIRMED" } }),
    prisma.order.count({ where: { createdAt: { gte: new Date(now - DAY) } } }),
    prisma.review.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { product: { select: { name: true } } },
    }),
    ranged ? reviewReport(days, now) : null,
    ranged ? salesReport(days, now) : null,
  ]);
  return json({
    generatedAt: new Date(now).toISOString(),
    products,
    published,
    soldOut,
    collections: byCollection.map((c) => ({ id: c.collection, count: c._count })).sort((a, b) => b.count - a.count),
    categories,
    banners,
    pending,
    pendingOrders,
    confirmedOrders,
    newOrders24h,
    latestPending: latestPending.map(({ product, ...r }) => ({ ...r, productName: product.name })),
    report,
    sales,
  });
});

/** Midnight in Dhaka (UTC+6, no daylight saving) at the start of the first day. */
function firstDay(days: number, now: number) {
  return new Date(`${dhakaDay.format(now)}T00:00:00+06:00`).getTime() - (days - 1) * DAY;
}

/** Cancelled orders count as placed, but not towards value or average. */
async function salesReport(days: number, now: number) {
  const start = firstDay(days, now);
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: new Date(start) } },
    select: { createdAt: true, status: true, total: true },
  });
  const daily = new Map<string, { orders: number; value: number }>();
  for (let i = 0; i < days; i++) daily.set(dhakaDay.format(start + i * DAY), { orders: 0, value: 0 });
  let value = 0;
  let counted = 0;
  for (const o of orders) {
    const day = daily.get(dhakaDay.format(o.createdAt));
    if (day) day.orders++;
    if (o.status === "CANCELLED") continue;
    if (day) day.value += o.total;
    value += o.total;
    counted++;
  }
  return {
    orders: orders.length,
    value,
    average: counted ? Math.round(value / counted) : 0,
    statuses: orderStatuses.map((status) => ({ status, count: orders.filter((o) => o.status === status).length })),
    daily: [...daily].map(([date, counts]) => ({ date, ...counts })),
  };
}

async function reviewReport(days: number, now: number) {
  const start = firstDay(days, now);
  const reviews = await prisma.review.findMany({
    where: { createdAt: { gte: new Date(start) } },
    select: { createdAt: true, rating: true, status: true, productId: true, product: { select: { name: true } } },
  });

  const daily = new Map<string, { received: number; approved: number }>();
  for (let i = 0; i < days; i++) daily.set(dhakaDay.format(start + i * DAY), { received: 0, approved: 0 });
  const statuses = { PENDING: 0, APPROVED: 0, HIDDEN: 0 };
  const perProduct = new Map<string, { id: string; name: string; count: number }>();
  let stars = 0;

  for (const r of reviews) {
    const day = daily.get(dhakaDay.format(r.createdAt));
    if (day) {
      day.received++;
      if (r.status === "APPROVED") day.approved++;
    }
    statuses[r.status]++;
    stars += r.rating;
    const product = perProduct.get(r.productId) ?? { id: r.productId, name: r.product.name, count: 0 };
    product.count++;
    perProduct.set(r.productId, product);
  }

  return {
    received: reviews.length,
    averageRating: reviews.length ? Math.round((stars / reviews.length) * 10) / 10 : null,
    statuses,
    daily: [...daily].map(([date, counts]) => ({ date, ...counts })),
    topProducts: [...perProduct.values()].sort((a, b) => b.count - a.count).slice(0, 6),
  };
}
