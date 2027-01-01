import type { Prisma } from "@/generated/prisma/client";
import { adminRoute, json } from "@/lib/admin/http";
import { prisma } from "@/lib/db";
import { orderStatuses } from "@/lib/orders";

const PAGE_SIZE = 25;

/**
 * GET ?status=&q=&page= → orders, newest first, with a count per status.
 * `q` matches the order number, phone number or customer name.
 */
export const GET = adminRoute(async ({ request }) => {
  const params = new URL(request.url).searchParams;
  const status = orderStatuses.find((s) => s === params.get("status"));
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(params.get("page"))) || 1));

  const where: Prisma.OrderWhereInput = { status };
  if (q) {
    where.OR = [{ customerName: { contains: q, mode: "insensitive" } }];
    const digits = q.replace(/[\s-]/g, "").replace(/^\+?88(?=0)/, "");
    if (/^\d{3,}$/.test(digits)) where.OR.push({ phone: { contains: digits } });
    const number = /^(?:oq-?)?(\d{1,9})$/i.exec(q.replace(/[\s#]/g, ""));
    if (number) where.OR.push({ number: Number(number[1]) });
  }

  const [orders, matching, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        number: true,
        status: true,
        customerName: true,
        phone: true,
        district: true,
        paymentMethod: true,
        paid: true,
        total: true,
        createdAt: true,
        items: { select: { qty: true } },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  return json({
    orders: orders.map(({ items, ...o }) => ({ ...o, pieces: items.reduce((sum, i) => sum + i.qty, 0) })),
    page,
    pages: Math.max(1, Math.ceil(matching / PAGE_SIZE)),
    counts: Object.fromEntries(orderStatuses.map((s) => [s, counts.find((c) => c.status === s)?._count ?? 0])),
  });
});
