import { adminRoute, json } from "@/lib/admin/http";
import { parseNewAdmin } from "@/lib/admin/validate";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";

const publicFields = { id: true, email: true, name: true, role: true, lastLoginAt: true, createdAt: true } as const;

/** GET → every admin account. Super admins only. */
export const GET = adminRoute(
  async () => {
    const users = await prisma.user.findMany({ select: publicFields, orderBy: { createdAt: "asc" } });
    return json({ users });
  },
  { superOnly: true },
);

/** POST { name, email, password, role } → creates an admin account. This is the only way to add one. */
export const POST = adminRoute(
  async ({ body }) => {
    const { password, ...data } = parseNewAdmin(body);
    const user = await prisma.user.create({
      data: { ...data, passwordHash: await hashPassword(password) },
      select: publicFields,
    });
    return json({ user }, 201);
  },
  { write: true, superOnly: true },
);
