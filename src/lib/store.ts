import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import type {
  Banner,
  BannerTone,
  CaseType,
  Category,
  CategoryArtKind,
  CategoryTone,
  CollectionId,
  Finish,
  Pattern,
  Product,
} from "./catalog";
import type { ProductReview } from "./productReviews";

/*
 * Storefront reads. Every function is cached ('use cache') and tagged, so the
 * shop renders from the cache and only goes to the database again after an
 * admin edit expires the tag (see src/lib/admin/revalidate.ts). Only
 * published content is returned here; /admin reads the tables directly.
 */

export const TAGS = {
  products: "products",
  categories: "categories",
  banners: "banners",
  reviews: "reviews",
} as const;

const productInclude = { finishes: { orderBy: { sortOrder: "asc" } } } satisfies Prisma.ProductInclude;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    collection: row.collection as CollectionId,
    material: row.material,
    price: row.price,
    isNew: row.isNew || undefined,
    soldOut: row.soldOut || undefined,
    description: row.description || undefined,
    specs: (row.specs as [string, string][] | null) ?? undefined,
    devices: row.devices.length ? row.devices : undefined,
    gallery: row.gallery.length ? row.gallery : undefined,
    caseTypes: (row.caseTypes as CaseType[] | null)?.length ? (row.caseTypes as CaseType[]) : undefined,
    finishes: row.finishes.map(
      (f): Finish => ({
        id: f.key,
        name: f.name,
        pattern: f.pattern as Pattern,
        base: f.base,
        tone: f.tone,
        photos: f.photos.length ? f.photos : undefined,
      }),
    ),
  };
}

/** Published products in shop order. Products without a colour are skipped: the store can't show them. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);
  const rows = await prisma.product.findMany({
    where: { published: true, finishes: { some: {} } },
    include: productInclude,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toProduct);
}

/**
 * One published product. Cached on its own, keyed by id, rather than picked
 * out of getProducts(): the /products/[id] fallback shell carries the list
 * from build time, and a product added since would 404 on its first visit.
 */
export async function getProduct(id: string): Promise<Product | undefined> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);
  const row = await prisma.product.findFirst({
    where: { id, published: true, finishes: { some: {} } },
    include: productInclude,
  });
  return row ? toProduct(row) : undefined;
}

/**
 * The same products straight from the database, for pricing an order: an
 * order must never be charged at a cached price.
 */
export async function getProductsForOrder(ids: string[]): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, published: true, finishes: { some: {} } },
    include: productInclude,
  });
  return rows.map(toProduct);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.categories);
  const rows = await prisma.category.findMany({
    where: { published: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    blurb: c.blurb,
    href: c.href,
    wide: c.wide,
    tone: c.tone as CategoryTone,
    art: c.art as CategoryArtKind,
    image: c.image ?? undefined,
    imageTone: (c.imageTone as "light" | "dark" | null) ?? undefined,
    imagePosition: c.imagePosition ?? undefined,
    badge: c.badge ?? undefined,
  }));
}

export async function getBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.banners);
  const rows = await prisma.banner.findMany({
    where: { published: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    lines: b.lines,
    cta: b.cta,
    href: b.href,
    image: { src: b.image, width: b.imageWidth, height: b.imageHeight },
    focus: { mobile: b.focusMobile, desktop: b.focusDesktop },
    backdrop: b.backdrop,
    tone: { mobile: b.toneMobile as BannerTone, desktop: b.toneDesktop as BannerTone },
  }));
}

export type FeaturedReview = {
  id: string;
  rating: number;
  quote: string;
  name: string;
  productId: string;
  productName: string;
  /** What the reviewer said they use it on, may be empty. */
  device: string;
  /** Small product photo: the first photo of the product's first colour. */
  thumb: string | null;
};

/** Approved reviews an admin marked as featured, newest first, for the home page. */
export async function getFeaturedReviews(): Promise<FeaturedReview[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.reviews, TAGS.products);
  const rows = await prisma.review.findMany({
    where: { status: "APPROVED", featured: true, product: { published: true } },
    orderBy: { createdAt: "desc" },
    take: 12,
    include: {
      product: {
        select: {
          name: true,
          finishes: { orderBy: { sortOrder: "asc" }, take: 1, select: { photos: true } },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    quote: r.text,
    name: r.name,
    productId: r.productId,
    productName: r.product.name,
    device: r.device,
    thumb: r.product.finishes[0]?.photos[0] ?? null,
  }));
}

/** Approved reviews of one product, newest first. */
export async function getProductReviews(productId: string): Promise<ProductReview[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.reviews);
  const rows = await prisma.review.findMany({
    where: { productId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    rating: r.rating,
    name: r.name,
    title: r.title,
    text: r.text,
    device: r.device,
    createdAt: r.createdAt.toISOString(),
  }));
}
