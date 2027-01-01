/*
 * Runs after every migration (`npm run db:migrate` / `npm run db:deploy`),
 * or on its own with `npm run db:seed`. Safe to run again and again:
 *
 * - Creates the super admin from SUPER_ADMIN_* in .env if that email has no
 *   account yet. An existing account is left alone, so this never resets a
 *   password you've changed. There is no public sign-up; further admins are
 *   added by a super admin in /admin/admins.
 * - Copies the starter products, category tiles and hero banners
 *   (prisma/seed-data.ts) into each table only while it is empty, so edits
 *   made in /admin are never overwritten.
 */
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { pgConfig } from "../src/lib/pg-config";
import { seedBanners, seedCategories, seedProducts } from "./seed-data";

config({ path: [".env.local", ".env"], quiet: true });

async function seedSuperAdmin(prisma: PrismaClient) {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.SUPER_ADMIN_NAME?.trim() || "Super Admin";
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!email || !password) throw new Error("Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in .env");
  if (password.length < 10) throw new Error("SUPER_ADMIN_PASSWORD must be at least 10 characters");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Super admin ${email} already exists; left unchanged.`);
    return;
  }
  await prisma.user.create({
    data: { email, name, role: "SUPER_ADMIN", passwordHash: await hashPassword(password) },
  });
  console.log(`Created super admin ${email}.`);
}

async function seedContent(prisma: PrismaClient) {
  if ((await prisma.product.count()) === 0) {
    for (const [i, { finishes, ...product }] of seedProducts.entries()) {
      await prisma.product.create({
        data: {
          ...product,
          sortOrder: i,
          finishes: { create: finishes.map((f, sortOrder) => ({ ...f, sortOrder })) },
        },
      });
    }
    console.log(`Added ${seedProducts.length} starter products.`);
  }

  if ((await prisma.category.count()) === 0) {
    await prisma.category.createMany({ data: seedCategories.map((c, sortOrder) => ({ ...c, sortOrder })) });
    console.log(`Added ${seedCategories.length} starter category tiles.`);
  }

  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({ data: seedBanners.map((b, sortOrder) => ({ ...b, sortOrder })) });
    console.log(`Added ${seedBanners.length} starter hero banners.`);
  }
}

async function main() {
  const adapter = new PrismaPg(pgConfig(process.env.POSTGRES_URL_NON_POOLING, "POSTGRES_URL_NON_POOLING"));
  const prisma = new PrismaClient({ adapter });
  try {
    await seedSuperAdmin(prisma);
    await seedContent(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
