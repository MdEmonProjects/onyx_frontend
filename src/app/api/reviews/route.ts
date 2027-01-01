import { prisma } from "@/lib/db";
import { getProductReviews } from "@/lib/store";

/*
 * Product reviews. GET returns a product's approved reviews (cached until an
 * admin changes one); POST stores a new review as PENDING, and it appears on
 * the product page once an admin approves it in /admin/reviews.
 */

export async function GET(request: Request) {
  const productId = new URL(request.url).searchParams.get("product");
  if (!productId) return Response.json({ error: "Missing product" }, { status: 400 });
  return Response.json({ reviews: await getProductReviews(productId.slice(0, 80)) });
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const productId = clean(body.productId, 80);
  const rating = Number(body.rating);
  const name = clean(body.name, 60);
  const title = clean(body.title, 100);
  const text = clean(body.text, 2000);
  const device = clean(body.device, 80);

  const product = productId
    ? await prisma.product.findFirst({ where: { id: productId, published: true }, select: { id: true } })
    : null;
  if (!product) return Response.json({ error: "Unknown product" }, { status: 400 });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return Response.json({ error: "Pick a rating from 1 to 5 stars." }, { status: 400 });
  if (name.length < 2) return Response.json({ error: "Please add your name." }, { status: 400 });
  if (text.length < 10)
    return Response.json({ error: "Please write at least a sentence (10 characters)." }, { status: 400 });

  await prisma.review.create({ data: { productId, rating, name, title, text, device } });
  return Response.json({ ok: true, pending: true }, { status: 201 });
}
