import { adminRoute, json } from "@/lib/admin/http";
import { Invalid, obj, oneOf, parsePassword, text } from "@/lib/admin/validate";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";

type Params = { id: string };

/** Throws when the change would leave the store without a super admin. */
async function keepOneSuperAdmin(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "SUPER_ADMIN") return;
  const supers = await prisma.user.count({ where: { role: "SUPER_ADMIN" } });
  if (supers <= 1) throw new Invalid("The store needs at least one super admin.");
}

/**
 * PATCH { name?, role?, password? } → edits an admin. A new password signs
 * them out everywhere. You can't change your own role here, so a super
 * admin can't lock themselves out by accident.
 */
export const PATCH = adminRoute<Params>(
  async ({ params, body, admin }) => {
    const o = obj(body);
    const data: { name?: string; role?: "ADMIN" | "SUPER_ADMIN"; passwordHash?: string } = {};
    if (o.name !== undefined) data.name = text(o, "name", "Name", { max: 80, min: 2 });
    if (o.role !== undefined) {
      data.role = oneOf(o, "role", "role", ["ADMIN", "SUPER_ADMIN"] as const);
      if (params.id === admin.id && data.role !== admin.role) throw new Invalid("You can't change your own role.");
      if (data.role === "ADMIN") await keepOneSuperAdmin(params.id);
    }
    if (o.password !== undefined) data.passwordHash = await hashPassword(parsePassword(o));

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: params.id }, data });
      if (data.passwordHash) await tx.session.deleteMany({ where: { userId: params.id } });
    });
    return json({ ok: true });
  },
  { write: true, superOnly: true },
);

/** DELETE → removes an admin and signs them out. You can't delete yourself. */
export const DELETE = adminRoute<Params>(
  async ({ params, admin }) => {
    if (params.id === admin.id) throw new Invalid("You can't delete your own account.");
    await keepOneSuperAdmin(params.id);
    await prisma.user.delete({ where: { id: params.id } });
    return json({ ok: true });
  },
  { write: true, superOnly: true },
);
