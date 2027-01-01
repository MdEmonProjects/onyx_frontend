import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { errorResponse, json } from "@/lib/admin/http";
import { isSameOriginUpload } from "@/lib/auth/api";
import { getAdmin } from "@/lib/auth/dal";

/*
 * POST multipart { file, folder } → stores one photo in Vercel Blob and
 * returns its public URL. Needs BLOB_READ_WRITE_TOKEN (set in .env.local and
 * on Vercel). 4 MB at most: Vercel functions refuse request bodies over
 * 4.5 MB, so larger photos should be resized before uploading.
 */

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const FOLDERS = new Set(["products", "categories", "banners"]);

export async function POST(request: Request) {
  if (!isSameOriginUpload(request)) return json({ error: "Bad request." }, 400);
  if (!(await getAdmin())) return json({ error: "Your session has ended. Sign in again." }, 401);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: "Uploads aren't set up: BLOB_READ_WRITE_TOKEN is missing." }, 500);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);

  const ext = TYPES[file.type];
  if (!ext) return json({ error: "Use a JPEG, PNG, WebP or AVIF photo." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "That photo is over 4 MB. Resize it and try again." }, 400);

  const folder = String(form?.get("folder") ?? "");
  try {
    const blob = await put(`${FOLDERS.has(folder) ? folder : "uploads"}/${randomUUID()}.${ext}`, file, {
      access: "public",
      contentType: file.type,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return json({ url: blob.url }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
