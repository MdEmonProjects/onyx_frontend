import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { Invalid, obj, oneOf } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

/** POST { kind, ids } → saves a new order for products, category tiles or banners. */
export const POST = adminRoute(
  async ({ body }) => {
    const o = obj(body);
    const kind = oneOf(o, "kind", "list", ["products", "categories", "banners"] as const);
    const ids = Array.isArray(o.ids) ? o.ids.filter((id): id is string => typeof id === "string") : [];
    if (ids.length === 0 || ids.length > 500) throw new Invalid("Nothing to reorder.");

    await prisma.$transaction(
      ids.map((id, sortOrder) => {
        const args = { where: { id }, data: { sortOrder } };
        if (kind === "products") return prisma.product.updateMany(args);
        if (kind === "categories") return prisma.category.updateMany(args);
        return prisma.banner.updateMany(args);
      }),
    );
    expire(kind);
    return json({ ok: true });
  },
  { write: true },
);
