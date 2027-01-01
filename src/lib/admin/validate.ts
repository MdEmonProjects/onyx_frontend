import { Prisma } from "@/generated/prisma/client";
import {
  categoryArts,
  categoryTones,
  collectionIds,
  deviceIds,
  patterns,
  type CaseType,
} from "@/lib/catalog";

/*
 * Checks and cleans what the admin forms send. Each parse* function returns
 * data ready for Prisma, or throws Invalid with a message the form shows
 * next to the field.
 */

export class Invalid extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

type Obj = Record<string, unknown>;

function obj(value: unknown): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Invalid("Bad request.");
  return value as Obj;
}

function text(o: Obj, field: string, label: string, { max = 200, min = 0, multiline = false } = {}): string {
  const raw = o[field];
  if (raw !== undefined && raw !== null && typeof raw !== "string") throw new Invalid(`${label} must be text.`, field);
  let value = (raw ?? "").trim();
  if (!multiline) value = value.replace(/\s+/g, " ");
  if (value.length < min) throw new Invalid(min <= 1 ? `${label} is required.` : `${label} needs at least ${min} characters.`, field);
  if (value.length > max) throw new Invalid(`${label} can be at most ${max} characters.`, field);
  return value;
}

const optionalText = (o: Obj, field: string, label: string, max = 200) => text(o, field, label, { max }) || null;

function bool(o: Obj, field: string): boolean {
  return o[field] === true;
}

function int(o: Obj, field: string, label: string, min: number, max: number): number {
  const value = Number(o[field]);
  if (!Number.isInteger(value) || value < min || value > max)
    throw new Invalid(`${label} must be a whole number from ${min} to ${max}.`, field);
  return value;
}

function oneOf<T extends string>(o: Obj, field: string, label: string, options: readonly T[]): T {
  const value = o[field];
  if (typeof value !== "string" || !options.includes(value as T)) throw new Invalid(`Pick a ${label}.`, field);
  return value as T;
}

function list(o: Obj, field: string, label: string, max: number): unknown[] {
  const value = o[field] ?? [];
  if (!Array.isArray(value)) throw new Invalid(`${label} must be a list.`, field);
  if (value.length > max) throw new Invalid(`${label} can have at most ${max} entries.`, field);
  return value;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR = /^#[0-9a-f]{6}$/i;
/** CSS object-position: keywords, percentages and px only. */
const POSITION = /^(?:(?:left|right|top|bottom|center|-?\d{1,4}(?:\.\d+)?(?:%|px))(?:\s+|$)){1,2}$/;

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function slug(o: Obj, field: string, label: string): string {
  const value = text(o, field, label, { max: 80, min: 1 });
  if (!SLUG.test(value)) throw new Invalid(`${label} can use lowercase letters, numbers and single dashes only.`, field);
  return value;
}

function color(value: unknown, field: string, label: string): string {
  if (typeof value !== "string" || !COLOR.test(value.trim())) throw new Invalid(`${label} must be a colour like #353839.`, field);
  return value.trim().toUpperCase();
}

function position(o: Obj, field: string, label: string, fallback: string | null): string | null {
  const value = text(o, field, label, { max: 40 });
  if (!value) return fallback;
  if (!POSITION.test(value)) throw new Invalid(`${label} must look like "center", "65% center" or "center top".`, field);
  return value;
}

/** A photo: a file in /public ("/images/a.jpg") or one uploaded to Vercel Blob. */
export function isImageUrl(value: string): boolean {
  if (/^\/(?!\/)[\w\-./%]+$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function image(value: unknown, field: string, label: string): string {
  if (typeof value !== "string" || !isImageUrl(value.trim())) throw new Invalid(`${label} must be an uploaded photo.`, field);
  return value.trim();
}

function images(o: Obj, field: string, label: string, max: number): string[] {
  return list(o, field, label, max).map((v) => image(v, field, label));
}

/** A link: a page on this site ("/shop") or a full https:// address. */
function href(o: Obj, field: string, label: string): string {
  const value = text(o, field, label, { max: 300, min: 1 });
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    if (new URL(value).protocol === "https:") return value;
  } catch {}
  throw new Invalid(`${label} must start with / (a page on this site) or https://.`, field);
}

/* ---------- Products ---------- */

export function parseProduct(input: unknown) {
  const o = obj(input);

  const specs = list(o, "specs", "Specifications", 30).map((row, i) => {
    const r = Array.isArray(row) ? row : [];
    const label = typeof r[0] === "string" ? r[0].trim().slice(0, 60) : "";
    const value = typeof r[1] === "string" ? r[1].trim().slice(0, 300) : "";
    if (!label || !value) throw new Invalid(`Specification row ${i + 1} needs a label and a value.`, "specs");
    return [label, value] as [string, string];
  });

  const devices = [...new Set(list(o, "devices", "Devices", 200).map(String))];
  const unknown = devices.find((d) => !deviceIds.has(d));
  if (unknown) throw new Invalid(`Unknown device "${unknown}".`, "devices");

  const caseTypes = list(o, "caseTypes", "Case types", 10).map((row, i): CaseType => {
    const r = obj(row);
    const name = text(r, "name", `Case type ${i + 1} name`, { max: 60, min: 1 });
    return {
      id: slugify(typeof r.id === "string" && r.id ? r.id : name) || `type-${i + 1}`,
      name,
      note: text(r, "note", `Case type ${i + 1} note`, { max: 120 }),
      extra: int(r, "extra", `Case type ${i + 1} extra price`, 0, 1_000_000),
    };
  });
  if (new Set(caseTypes.map((c) => c.id)).size !== caseTypes.length)
    throw new Invalid("Two case types have the same name.", "caseTypes");

  const finishList = list(o, "finishes", "Colours", 30);
  if (finishList.length === 0) throw new Invalid("Add at least one colour.", "finishes");
  const usedKeys = new Set<string>();
  const finishes = finishList.map((row, i) => {
    const r = obj(row);
    const name = text(r, "name", `Colour ${i + 1} name`, { max: 60, min: 1 });
    const pattern = oneOf(r, "pattern", `pattern for colour ${i + 1}`, patterns);
    const base = color(r.base, "finishes", `Colour ${i + 1} main colour`);
    // The key is what carts store; keep an existing one so saved carts still match.
    let key = typeof r.key === "string" && SLUG.test(r.key) ? r.key : `${pattern}-${slugify(name) || i + 1}`;
    while (usedKeys.has(key)) key = `${key}-${i + 1}`;
    usedKeys.add(key);
    return {
      key,
      name,
      pattern,
      base,
      tone: r.tone ? color(r.tone, "finishes", `Colour ${i + 1} second colour`) : base,
      photos: images(r, "photos", `Colour ${i + 1} photos`, 20),
      sortOrder: i,
    };
  });

  return {
    product: {
      id: slug(o, "id", "URL id"),
      name: text(o, "name", "Name", { max: 120, min: 2 }),
      collection: oneOf(o, "collection", "collection", collectionIds),
      material: text(o, "material", "Material line", { max: 160, min: 2 }),
      price: int(o, "price", "Price", 0, 10_000_000),
      isNew: bool(o, "isNew"),
      soldOut: bool(o, "soldOut"),
      published: bool(o, "published"),
      description: text(o, "description", "Description", { max: 4000, multiline: true }) || null,
      // DbNull, not undefined: on an update undefined would keep the old rows.
      specs: specs.length ? specs : Prisma.DbNull,
      devices,
      gallery: images(o, "gallery", "Shared photos", 20),
      caseTypes: caseTypes.length ? caseTypes : Prisma.DbNull,
    },
    finishes,
  };
}

/* ---------- Category tiles ---------- */

export function parseCategory(input: unknown) {
  const o = obj(input);
  const imageValue = typeof o.image === "string" && o.image.trim() ? image(o.image, "image", "Photo") : null;
  return {
    id: slug(o, "id", "Id"),
    name: text(o, "name", "Name", { max: 60, min: 2 }),
    blurb: text(o, "blurb", "Short line", { max: 120 }),
    href: href(o, "href", "Link"),
    wide: bool(o, "wide"),
    tone: oneOf(o, "tone", "background", categoryTones),
    art: oneOf(o, "art", "drawing", categoryArts),
    image: imageValue,
    imageTone: imageValue ? oneOf(o, "imageTone", "text colour for the photo", ["light", "dark"] as const) : null,
    imagePosition: imageValue ? position(o, "imagePosition", "Photo position", null) : null,
    badge: optionalText(o, "badge", "Badge", 30),
    published: bool(o, "published"),
  };
}

/* ---------- Hero banners ---------- */

export function parseBanner(input: unknown) {
  const o = obj(input);
  const lines = list(o, "lines", "Lines", 4)
    .map((l) => (typeof l === "string" ? l.trim().replace(/\s+/g, " ").slice(0, 120) : ""))
    .filter(Boolean);
  const tones = ["light", "dark"] as const;
  return {
    title: text(o, "title", "Title", { max: 80, min: 2 }),
    lines,
    cta: text(o, "cta", "Button text", { max: 30, min: 2 }),
    href: href(o, "href", "Button link"),
    image: image(o.image, "image", "Photo"),
    imageWidth: int(o, "imageWidth", "Photo width", 1, 20000),
    imageHeight: int(o, "imageHeight", "Photo height", 1, 20000),
    focusMobile: position(o, "focusMobile", "Phone crop", "center")!,
    focusDesktop: position(o, "focusDesktop", "Desktop crop", "center")!,
    backdrop: color(o.backdrop, "backdrop", "Backdrop colour"),
    toneMobile: oneOf(o, "toneMobile", "text colour on phones", tones),
    toneDesktop: oneOf(o, "toneDesktop", "text colour on desktop", tones),
    published: bool(o, "published"),
  };
}

/* ---------- Admin accounts ---------- */

export function parseEmail(o: Obj): string {
  const email = text(o, "email", "Email", { max: 254, min: 3 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Invalid("Enter a valid email address.", "email");
  return email;
}

export function parsePassword(o: Obj, field = "password"): string {
  const value = o[field];
  if (typeof value !== "string" || value.length < 10)
    throw new Invalid("Use a password of at least 10 characters.", field);
  if (value.length > 200) throw new Invalid("That password is too long.", field);
  return value;
}

export function parseNewAdmin(input: unknown) {
  const o = obj(input);
  return {
    name: text(o, "name", "Name", { max: 80, min: 2 }),
    email: parseEmail(o),
    password: parsePassword(o),
    role: oneOf(o, "role", "role", ["ADMIN", "SUPER_ADMIN"] as const),
  };
}

export { obj, text, oneOf, bool };
