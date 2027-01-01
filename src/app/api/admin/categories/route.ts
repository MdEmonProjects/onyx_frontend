import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseCategory } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

/** GET → every category tile, in grid order. */
export const GET = adminRoute(async () => {
  const categories = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return json({ categories });
});

/** POST category → adds a tile at the end of the grid. */
export const POST = adminRoute(
  async ({ body }) => {
    const data = parseCategory(body);
    const last = await prisma.category.aggregate({ _max: { sortOrder: true } });
    await prisma.category.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    expire("categories");
    return json({ id: data.id }, 201);
  },
  { write: true },
);
