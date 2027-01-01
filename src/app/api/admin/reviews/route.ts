import { adminRoute, json } from "@/lib/admin/http";
import { prisma } from "@/lib/db";

const STATUSES = ["PENDING", "APPROVED", "HIDDEN"] as const;

/** GET ?status=PENDING|APPROVED|HIDDEN → reviews in that state, newest first, plus a count per state. */
export const GET = adminRoute(async ({ request }) => {
  const param = new URL(request.url).searchParams.get("status");
  const status = STATUSES.find((s) => s === param) ?? "PENDING";

  const [reviews, counts] = await Promise.all([
    prisma.review.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { product: { select: { name: true } } },
    }),
    prisma.review.groupBy({ by: ["status"], _count: true }),
  ]);

  return json({
    reviews: reviews.map(({ product, ...r }) => ({ ...r, productName: product.name })),
    counts: Object.fromEntries(STATUSES.map((s) => [s, counts.find((c) => c.status === s)?._count ?? 0])),
  });
});
