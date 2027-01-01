/*
 * Browser-side calls to the admin API. The admin pages render in the
 * browser; the server checks the session cookie on every one of these.
 */

export type Admin = {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "ADMIN";
  lastLoginAt: string | null;
  sessionExpiresAt: string;
};

/** The signed-in admin, or null when there's no valid session. */
export async function fetchMe(signal?: AbortSignal): Promise<Admin | null> {
  const res = await fetch("/api/admin/me", { cache: "no-store", signal });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return ((await res.json()) as { user: Admin }).user;
}

/** POST JSON to an admin endpoint; resolves to the parsed body and status. */
export async function postJson<T = { ok?: boolean; error?: string }>(url: string, body: unknown = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; field?: string };

/**
 * Calls an admin endpoint with JSON. Never throws: network failures and
 * error responses both come back as { ok: false, error } ready to show.
 */
export async function api<T = { ok: true }>(
  url: string,
  { method = "GET", body }: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      headers: method === "GET" ? undefined : { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: data as T };
    return { ok: false, status: res.status, error: data.error ?? `Request failed (HTTP ${res.status}).`, field: data.field };
  } catch {
    return { ok: false, status: 0, error: "Couldn't reach the server. Check your connection and try again." };
  }
}

export type UploadedPhoto = { url: string; width: number; height: number };

/** Uploads one photo through /api/admin/upload, which saves it as WebP. */
export async function uploadImage(
  file: File,
  folder: "products" | "categories" | "banners",
): Promise<ApiResult<UploadedPhoto>> {
  const photo = await fitUpload(file).catch(() => null);
  if (!photo) return { ok: false, status: 0, error: `${file.name} isn't a photo the browser can read.` };
  const form = new FormData();
  form.append("file", photo, file.name);
  form.append("folder", folder);
  try {
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data };
    return { ok: false, status: res.status, error: data.error ?? `Upload failed (HTTP ${res.status}).` };
  } catch {
    return { ok: false, status: 0, error: "Couldn't reach the server. Check your connection and try again." };
  }
}

/** What the server takes in one upload (see /api/admin/upload). */
const MAX_UPLOAD = 4 * 1024 * 1024;

/**
 * Gets a photo ready to send: one over the upload limit is made smaller here,
 * in the browser. Rejects when the browser can't read the file as a photo.
 */
async function fitUpload(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    if (file.size <= MAX_UPLOAD) return file;
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
    // Safari can't write WebP and hands back a PNG, which may still be too big.
    const webp = await encode("image/webp");
    const small = webp && webp.size <= MAX_UPLOAD ? webp : await encode("image/jpeg");
    return small ?? file;
  } finally {
    bitmap.close();
  }
}
