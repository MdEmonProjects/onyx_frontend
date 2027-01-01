import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseCategory } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

type Params = { id: string };

export const GET = adminRoute<Params>(async ({ params }) => {
  const category = await prisma.category.findUnique({ where: { id: params.id } });
  if (!category) return json({ error: "That category doesn't exist." }, 404);
  return json({ category });
});

export const PUT = adminRoute<Params>(
  async ({ params, body }) => {
    const data = parseCategory(body);
    await prisma.category.update({ where: { id: params.id }, data });
    expire("categories");
    return json({ id: data.id });
  },
  { write: true },
);

export const DELETE = adminRoute<Params>(
  async ({ params }) => {
    await prisma.category.delete({ where: { id: params.id } });
    expire("categories");
    return json({ ok: true });
  },
  { write: true },
);
