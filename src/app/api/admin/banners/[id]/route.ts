import { adminRoute, json } from "@/lib/admin/http";
import { expire } from "@/lib/admin/revalidate";
import { parseBanner } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";

type Params = { id: string };

export const GET = adminRoute<Params>(async ({ params }) => {
  const banner = await prisma.banner.findUnique({ where: { id: params.id } });
  if (!banner) return json({ error: "That banner doesn't exist." }, 404);
  return json({ banner });
});

export const PUT = adminRoute<Params>(
  async ({ params, body }) => {
    await prisma.banner.update({ where: { id: params.id }, data: parseBanner(body) });
    expire("banners");
    return json({ id: params.id });
  },
  { write: true },
);

export const DELETE = adminRoute<Params>(
  async ({ params }) => {
    await prisma.banner.delete({ where: { id: params.id } });
    expire("banners");
    return json({ ok: true });
  },
  { write: true },
);
