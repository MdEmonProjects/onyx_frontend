import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseProduct } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

type Params = { id: string };

/** GET → one product with its colours, for the edit form. */
export const GET = adminRoute<Params>(async ({ params }) => {
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { finishes: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) return json({ error: "That product doesn't exist." }, 404);
  return json({ product });
});

/** PUT product → replaces it, colours included. Changing the id moves its URL and keeps its reviews. */
export const PUT = adminRoute<Params>(
  async ({ params, body }) => {
    const { product, finishes } = parseProduct(body);
    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id: params.id }, data: product });
      await tx.finish.deleteMany({ where: { productId: product.id } });
      await tx.finish.createMany({ data: finishes.map((f) => ({ ...f, productId: product.id })) });
    });
    expire("products", "reviews");
    return json({ id: product.id });
  },
  { write: true },
);

/** DELETE → removes the product, its colours and its reviews. */
export const DELETE = adminRoute<Params>(
  async ({ params }) => {
    await prisma.product.delete({ where: { id: params.id } });
    expire("products", "reviews");
    return json({ ok: true });
  },
  { write: true },
);
