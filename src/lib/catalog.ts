/**
 * The store's fixed taxonomy (iPhone models, brands, collections) and the
 * shapes of the content kept in the database. Products, category tiles and
 * hero banners live in Postgres and are edited in /admin; read them on the
 * server through src/lib/store.ts.
 *
 * No "server-only" import: client components use the types and helpers.
 */

/* ---------- iPhone models ---------- */

/** Which camera cut-out the case needs. */
export type Camera = "plateau" | "island" | "pill" | "bar";

export type Model = {
  id: string;
  name: string;
  /** Label used on the picker chips. */
  short: string;
  camera: Camera;
  /** Pro Max sized phones are drawn slightly bigger. */
  large?: boolean;
};

export const models: Model[] = [
  { id: "iphone-18-pro-max", name: "iPhone 18 Pro Max", short: "18 Pro Max", camera: "plateau", large: true },
  { id: "iphone-18-pro", name: "iPhone 18 Pro", short: "18 Pro", camera: "plateau" },
  { id: "iphone-air", name: "iPhone Air", short: "Air", camera: "bar" },
  { id: "iphone-17-pro-max", name: "iPhone 17 Pro Max", short: "17 Pro Max", camera: "plateau", large: true },
  { id: "iphone-17-pro", name: "iPhone 17 Pro", short: "17 Pro", camera: "plateau" },
  { id: "iphone-17", name: "iPhone 17", short: "17", camera: "pill" },
  { id: "iphone-16-pro-max", name: "iPhone 16 Pro Max", short: "16 Pro Max", camera: "island", large: true },
  { id: "iphone-16-pro", name: "iPhone 16 Pro", short: "16 Pro", camera: "island" },
  { id: "iphone-16", name: "iPhone 16", short: "16", camera: "pill" },
];

export const defaultModel = models[1];

/* ---------- Finishes ---------- */

export const patterns = ["banded", "weave", "leather", "clear", "matte"] as const;
export type Pattern = (typeof patterns)[number];

export type Finish = {
  id: string;
  name: string;
  pattern: Pattern;
  /** Main colour of the case. */
  base: string;
  /** Second colour: the bands, the weave thread, the stitching. */
  tone: string;
  /** Photos of this colour, inside /public. The first one is the card photo. */
  photos?: string[];
};

const f = (pattern: Pattern, name: string, base: string, tone: string): Finish => ({
  id: `${pattern}-${name.toLowerCase().replace(/\s+/g, "-")}`,
  name,
  pattern,
  base,
  tone,
});

/** CSS background for a colour's round swatch. */
export function finishSwatch({ pattern, base, tone }: Finish): string {
  return pattern === "matte" || pattern === "clear"
    ? base
    : `linear-gradient(135deg, ${base} 0 40%, ${tone} 40% 56%, ${base} 56%)`;
}

/* ---------- Collections ---------- */

export const collectionIds = ["banded", "aramid", "leather", "clear", "everyday"] as const;
export type CollectionId = (typeof collectionIds)[number];

export type Collection = {
  id: CollectionId;
  name: string;
  blurb: string;
  href: string;
  /** Finish shown on the home page tile. */
  cover: Finish;
};

export const collections: Collection[] = [
  {
    id: "banded",
    name: "Banded stone",
    blurb: "Our signature finish, veined like the stone we are named after. No two colours band the same way.",
    href: "/shop?collection=banded",
    cover: f("banded", "Sardonyx", "#6B2531", "#EBDAD3"),
  },
  {
    id: "aramid",
    name: "Aramid fibre",
    blurb: "Thin, light and woven, with a dry technical feel.",
    href: "/shop?collection=aramid",
    cover: f("weave", "Black", "#1E1F20", "#5A5E60"),
  },
  {
    id: "leather",
    name: "Leather",
    blurb: "Full-grain hides that darken with use.",
    href: "/shop?collection=leather",
    cover: f("leather", "Tan", "#9C6B44", "#EBD4BA"),
  },
  {
    id: "clear",
    name: "Clear with MagSafe",
    blurb: "Shows off the iPhone's own colour.",
    href: "/shop?collection=clear",
    cover: f("clear", "On glacier", "#A9BCC7", "#FFFFFF"),
  },
];

/* ---------- Categories (home page grid) ---------- */

/** Which drawing a tile shows while it has no photo. */
export const categoryArts = ["cases", "straps", "magsafe", "watch", "earbuds", "gift", "travel", "tablet", "laptop"] as const;
export type CategoryArtKind = (typeof categoryArts)[number];

/** Tile grounds, all from the site palette. */
export const categoryTones = ["onyx", "sard", "honed", "white"] as const;
export type CategoryTone = (typeof categoryTones)[number];

export type Category = {
  id: string;
  name: string;
  /** One short line under the name. */
  blurb: string;
  href: string;
  /** Wide tiles span two columns of the grid. */
  wide?: boolean;
  tone: CategoryTone;
  art: CategoryArtKind;
  /**
   * Optional photo inside /public, e.g. "/categories/phone-cases.jpg".
   * When set it replaces the drawing and covers the whole tile.
   */
  image?: string;
  /**
   * "light" for bright photos: dark text, no shading. Leave it out for dark
   * photos, which get light text over a soft shadow.
   */
  imageTone?: "light" | "dark";
  /** CSS object-position for the photo, e.g. "65% center". Default: centred. */
  imagePosition?: string;
  /** Optional tag on the tile, e.g. "11.11 Sale". */
  badge?: string;
};

/** Finishes used by the drawn category tiles: the store's own materials. */
export const categoryFinishes = {
  sardonyx: f("banded", "Sardonyx", "#6B2531", "#EBDAD3"),
  aramid: f("weave", "Black", "#1E1F20", "#5A5E60"),
  tan: f("leather", "Tan", "#9C6B44", "#EBD4BA"),
  clear: f("clear", "On glacier", "#A9BCC7", "#FFFFFF"),
  onyx: f("banded", "Onyx", "#353839", "#B9BDBC"),
  chalk: f("matte", "Chalk", "#E9E8E3", "#9A9E9D"),
};

/* ---------- Hero banners ---------- */

/** "dark" = black text for light photos, "light" = white text for dark photos. */
export type BannerTone = "dark" | "light";

export type Banner = {
  id: string;
  title: string;
  /** Each entry is one line on desktop. */
  lines: string[];
  cta: string;
  href: string;
  image: { src: string; width: number; height: number };
  /** object-position per layout, keeps the phone in frame when the photo is cropped. */
  focus: { mobile: string; desktop: string };
  /** Colour the photo fades into behind the copy on phones. */
  backdrop: string;
  tone: { mobile: BannerTone; desktop: BannerTone };
};

/* ---------- Products ---------- */

export type Product = {
  id: string;
  name: string;
  collection: CollectionId;
  material: string;
  /** Price in taka. */
  price: number;
  isNew?: boolean;
  finishes: Finish[];
  /** Photos shared by every colour, shown after the colour's own photos. */
  gallery?: string[];
  /** Product page description. Falls back to the collection's text below. */
  description?: string;
  /** Specification rows. Falls back to the collection's sample rows below. */
  specs?: [string, string][];
  /** Device ids (see `brands`) this case is made for. Leave out (or empty) for all of them. */
  devices?: string[];
  /** Builds to choose from. Leave out when the case comes in one build. */
  caseTypes?: CaseType[];
  /** Set to true to show "Sold out" and switch off the add-to-cart button. */
  soldOut?: boolean;
};

/** Lowest price in a collection, or null when it has no products. */
export function fromPrice(products: Product[], collection: CollectionId): number | null {
  const prices = products.filter((p) => p.collection === collection).map((p) => p.price);
  return prices.length ? Math.min(...prices) : null;
}

/** 2450 -> "৳2,450" */
export function taka(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

/* ---------- Product page: devices, case types, specs ---------- */

export type Device = { id: string; name: string; camera?: Camera };
export type Brand = { id: string; name: string; devices: Device[] };

/**
 * Brand -> model picker on the product page. Apple uses the iPhone list
 * above. The Samsung and Google lists are SAMPLES: keep only the phones
 * you actually make cases for.
 */
export const brands: Brand[] = [
  {
    id: "apple",
    name: "Apple",
    devices: models.map((m) => ({ id: m.id, name: m.name, camera: m.camera })),
  },
  {
    id: "samsung",
    name: "Samsung",
    devices: [
      { id: "galaxy-s26-ultra", name: "Galaxy S26 Ultra" },
      { id: "galaxy-s26-plus", name: "Galaxy S26+" },
      { id: "galaxy-s26", name: "Galaxy S26" },
      { id: "galaxy-s25-ultra", name: "Galaxy S25 Ultra" },
    ],
  },
  {
    id: "google",
    name: "Google",
    devices: [
      { id: "pixel-10-pro-xl", name: "Pixel 10 Pro XL" },
      { id: "pixel-10-pro", name: "Pixel 10 Pro" },
      { id: "pixel-10", name: "Pixel 10" },
    ],
  },
];

export type CaseType = {
  id: string;
  name: string;
  note: string;
  /** Added to the product's base price. */
  extra: number;
};

/** Spec rows for the product page. SAMPLE values: check each one. */
const collectionSpecs: Record<CollectionId, [string, string][]> = {
  banded: [
    ["Material", "Stone-finish polycarbonate shell, TPU bumper"],
    ["Finish", "Banded, no two cases alike"],
    ["Lining", "Microfibre"],
  ],
  aramid: [
    ["Material", "Aramid fibre, unidirectional weave"],
    ["Finish", "Matte, dry touch"],
    ["Lining", "None (bare fibre)"],
  ],
  leather: [
    ["Material", "Full-grain leather over a polycarbonate frame"],
    ["Finish", "Ages and darkens with use"],
    ["Lining", "Microfibre"],
  ],
  clear: [
    ["Material", "Anti-yellowing polycarbonate, TPU edges"],
    ["Finish", "Gloss clear"],
    ["Lining", "None"],
  ],
  everyday: [
    ["Material", "Soft-touch polycarbonate"],
    ["Finish", "Matte"],
    ["Lining", "Microfibre"],
  ],
};

export function productSpecs(product: Product): [string, string][] {
  if (product.specs) return product.specs;
  return [
    ...collectionSpecs[product.collection],
    ["Wireless charging", "Supported"],
    ["Buttons", "Covered, tactile click"],
    ["Camera", "Raised lip around the lens"],
    ["In the box", "Case, cleaning cloth"],
  ];
}

/** Description shown on the product page. SAMPLE copy: rewrite it per collection or per product. */
const collectionDescriptions: Record<CollectionId, string> = {
  banded:
    "Our signature finish, veined like the stone we are named after. No two colours band the same way, so every case looks a little different.",
  aramid: "Woven aramid fibre: thin and light, with a dry technical feel in the hand.",
  leather: "Full-grain leather over a rigid frame. It darkens and softens with use, so it looks better the longer you carry it.",
  clear: "A clear shell that shows off the phone's own colour, with a MagSafe ring built in.",
  everyday: "A soft-touch matte shell for everyday carry: easy to grip and easy to wipe clean.",
};

export function productDescription(product: Product): string {
  return product.description ?? collectionDescriptions[product.collection];
}

/** Brands and models this product is made for, for the device picker. */
export function productBrands(product: Product): Brand[] {
  const ids = product.devices;
  if (!ids?.length) return brands;
  return brands
    .map((b) => ({ ...b, devices: b.devices.filter((d) => ids.includes(d.id)) }))
    .filter((b) => b.devices.length > 0);
}

/** Same collection first, then the rest. */
export function relatedProducts(product: Product, products: Product[], count = 4): Product[] {
  const others = products.filter((p) => p.id !== product.id);
  const same = others.filter((p) => p.collection === product.collection);
  const rest = others.filter((p) => p.collection !== product.collection);
  return [...same, ...rest].slice(0, count);
}

/** Every device id a product can be made for. */
export const deviceIds = new Set(brands.flatMap((b) => b.devices.map((d) => d.id)));
