import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { errorResponse, json } from "@/lib/admin/http";
import { toWebp } from "@/lib/admin/photo";
import { isSameOriginUpload } from "@/lib/auth/api";
import { getAdmin } from "@/lib/auth/dal";

/*
 * POST multipart { file, folder } → saves one photo as WebP in Vercel Blob
 * and returns its public URL and size. Needs BLOB_READ_WRITE_TOKEN (set in
 * .env.local and on Vercel). 4 MB at most: Vercel functions refuse request
 * bodies over 4.5 MB. The admin shrinks larger photos before sending them.
 */

const MAX_BYTES = 4 * 1024 * 1024;
const FOLDERS = new Set(["products", "categories", "banners"]);

export async function POST(request: Request) {
  if (!isSameOriginUpload(request)) return json({ error: "Bad request." }, 400);
  if (!(await getAdmin())) return json({ error: "Your session has ended. Sign in again." }, 401);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: "Uploads aren't set up: BLOB_READ_WRITE_TOKEN is missing." }, 500);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);

  if (file.size > MAX_BYTES) return json({ error: "That photo is over 4 MB. Resize it and try again." }, 400);

  const folder = String(form?.get("folder") ?? "");
  try {
    const { data, width, height } = await toWebp(Buffer.from(await file.arrayBuffer()));
    const blob = await put(`${FOLDERS.has(folder) ? folder : "uploads"}/${randomUUID()}.webp`, data, {
      access: "public",
      contentType: "image/webp",
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return json({ url: blob.url, width, height }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
