import "server-only";
import sharp from "sharp";
import { Invalid } from "./validate";

/** Plenty for a full-width banner; anything bigger only costs storage. */
const MAX_SIDE = 2560;

/**
 * Turns an uploaded photo into WebP, no larger than MAX_SIDE. The format is
 * read from the file itself, not from its name or the type the browser sent,
 * which is often missing for .webp files on Windows.
 */
export async function toWebp(input: Buffer): Promise<{ data: Buffer; width: number; height: number }> {
  try {
    const meta = await sharp(input).metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(meta.format)) throw new Error("Unsupported format");

    // Already what we want: keep it, as saving it again would only lose quality.
    const turned = (meta.orientation ?? 1) > 1;
    if (meta.format === "webp" && !turned && Math.max(meta.width, meta.height) <= MAX_SIDE) {
      return { data: input, width: meta.width, height: meta.height };
    }

    const { data, info } = await sharp(input)
      .rotate() // phone photos store their rotation separately
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    throw new Invalid("That file can't be read as a photo. Use JPEG, PNG, WebP or AVIF.");
  }
}
