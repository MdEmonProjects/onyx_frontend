import { adminRoute, json } from "@/lib/admin/http";
import { bool, obj, oneOf, text } from "@/lib/admin/validate";
import { prisma } from "@/lib/db";
import { orderStatuses } from "@/lib/orders";

type Params = { id: string };
const include = { items: { orderBy: { sortOrder: "asc" } } } as const;
const omit = { checkoutKey: true } as const;

export const GET = adminRoute<Params>(async ({ params }) => {
  const order = await prisma.order.findUnique({ where: { id: params.id }, include, omit });
  return order ? json({ order }) : json({ error: "That order doesn't exist." }, 404);
});

/** PATCH { status?, paid?, adminNote? } → moves an order along, or records its payment. */
export const PATCH = adminRoute<Params>(
  async ({ params, body }) => {
    const o = obj(body);
    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        status: o.status === undefined ? undefined : oneOf(o, "status", "status", orderStatuses),
        paid: o.paid === undefined ? undefined : bool(o, "paid"),
        adminNote: o.adminNote === undefined ? undefined : text(o, "adminNote", "Note", { max: 2000, multiline: true }),
      },
      include,
      omit,
    });
    return json({ order });
  },
  { write: true },
);
