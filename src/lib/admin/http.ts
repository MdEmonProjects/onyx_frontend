import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { isSameOriginJson, json } from "@/lib/auth/api";
import { getAdmin, type AdminUser } from "@/lib/auth/dal";
import { Invalid } from "./validate";

/*
 * The front door of every /api/admin route that needs a signed-in admin.
 *
 *   export const GET = adminRoute(async ({ admin }) => json({ ... }));
 *   export const PUT = adminRoute(async ({ body }) => ..., { write: true });
 *
 * - Checks the session in the database (401 when signed out).
 * - `superOnly` routes answer 403 to plain admins.
 * - `write` routes must be same-origin JSON (CSRF, see lib/auth/api.ts) and
 *   get the parsed body.
 * - An `Invalid` thrown by a validator becomes a 400 with its message, a
 *   unique-constraint clash a 409, a missing row a 404.
 */

type Ctx<P> = { request: Request; admin: AdminUser; body: unknown; params: P };
type Options = { write?: boolean; superOnly?: boolean };

export function adminRoute<P = Record<string, never>>(
  handler: (ctx: Ctx<P>) => Promise<Response>,
  { write = false, superOnly = false }: Options = {},
) {
  return async (request: Request, context?: { params: Promise<P> }) => {
    if (write && !isSameOriginJson(request)) return json({ error: "Bad request." }, 400);

    const admin = await getAdmin();
    if (!admin) return json({ error: "Your session has ended. Sign in again." }, 401);
    if (superOnly && admin.role !== "SUPER_ADMIN") return json({ error: "Only a super admin can do that." }, 403);

    let body: unknown = null;
    if (write && request.method !== "DELETE") {
      body = await request.json().catch(() => undefined);
      if (body === undefined) return json({ error: "Bad request." }, 400);
    }

    try {
      const params = (context ? await context.params : {}) as P;
      return await handler({ request, admin, body, params });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function errorResponse(err: unknown) {
  if (err instanceof Invalid) return json({ error: err.message, field: err.field }, 400);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return json({ error: "Something with that id or email already exists." }, 409);
    if (err.code === "P2025") return json({ error: "Not found. It may have been deleted." }, 404);
  }
  console.error(err);
  return json({ error: "Something went wrong on the server." }, 500);
}

export { json };
