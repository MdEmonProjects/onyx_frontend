import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseProduct } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

/** GET → every product, published or not, in shop order, with what the list needs. */
export const GET = adminRoute(async () => {
  const rows = await prisma.product.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      finishes: { orderBy: { sortOrder: "asc" }, select: { name: true, base: true, photos: true } },
      _count: { select: { reviews: true } },
    },
  });
  return json({
    products: rows.map((p) => ({
      id: p.id,
      name: p.name,
      collection: p.collection,
      price: p.price,
      published: p.published,
      soldOut: p.soldOut,
      isNew: p.isNew,
      colours: p.finishes.map((f) => ({ name: f.name, base: f.base })),
      thumb: p.finishes[0]?.photos[0] ?? p.gallery[0] ?? null,
      reviews: p._count.reviews,
      updatedAt: p.updatedAt,
    })),
  });
});

/** POST product → creates it at the end of the list. */
export const POST = adminRoute(
  async ({ body }) => {
    const { product, finishes } = parseProduct(body);
    const last = await prisma.product.aggregate({ _max: { sortOrder: true } });
    await prisma.product.create({
      data: { ...product, sortOrder: (last._max.sortOrder ?? -1) + 1, finishes: { create: finishes } },
    });
    expire("products");
    return json({ id: product.id }, 201);
  },
  { write: true },
);
