import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseBanner } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

/** GET → every hero banner, in slide order. */
export const GET = adminRoute(async () => {
  const banners = await prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return json({ banners });
});

/** POST banner → adds a slide at the end. */
export const POST = adminRoute(
  async ({ body }) => {
    const data = parseBanner(body);
    const last = await prisma.banner.aggregate({ _max: { sortOrder: true } });
    const banner = await prisma.banner.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    expire("banners");
    return json({ id: banner.id }, 201);
  },
  { write: true },
);
