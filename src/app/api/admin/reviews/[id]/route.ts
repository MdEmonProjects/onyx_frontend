import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { obj, oneOf } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

type Params = { id: string };

/** PATCH { status?, featured? } → approve, hide or feature a review. Only approved reviews can be featured. */
export const PATCH = adminRoute<Params>(
  async ({ params, body }) => {
    const o = obj(body);
    const data: { status?: "PENDING" | "APPROVED" | "HIDDEN"; featured?: boolean } = {};
    if (o.status !== undefined) data.status = oneOf(o, "status", "status", ["PENDING", "APPROVED", "HIDDEN"] as const);
    if (o.featured !== undefined) data.featured = o.featured === true;
    if (data.status && data.status !== "APPROVED") data.featured = false;

    const current = await prisma.review.findUnique({ where: { id: params.id }, select: { status: true } });
    if (!current) return json({ error: "That review doesn't exist." }, 404);
    if (data.featured && (data.status ?? current.status) !== "APPROVED")
      return json({ error: "Approve the review before featuring it." }, 400);

    const review = await prisma.review.update({ where: { id: params.id }, data });
    expire("reviews");
    return json({ review });
  },
  { write: true },
);

export const DELETE = adminRoute<Params>(
  async ({ params }) => {
    await prisma.review.delete({ where: { id: params.id } });
    expire("reviews");
    return json({ ok: true });
  },
  { write: true },
);
