import { adminRoute, json } from "@/lib/admin/http";
import { Invalid, obj, parsePassword } from "@/lib/admin/validate";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/** POST { current, password } → changes your own password and signs out your other browsers. */
export const POST = adminRoute(
  async ({ body, admin }) => {
    const o = obj(body);
    const current = typeof o.current === "string" ? o.current : "";
    const password = parsePassword(o);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: admin.id } });
    if (!(await verifyPassword(current, user.passwordHash)))
      throw new Invalid("Your current password isn't right.", "current");
    if (current === password) throw new Invalid("Pick a password you haven't used here.", "password");

    const session = await readSession();
    await prisma.$transaction([
      prisma.user.update({ where: { id: admin.id }, data: { passwordHash: await hashPassword(password) } }),
      prisma.session.deleteMany({ where: { userId: admin.id, NOT: { id: session?.id } } }),
    ]);
    return json({ ok: true });
  },
  { write: true },
);
