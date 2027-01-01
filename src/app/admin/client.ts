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

/** Uploads one photo to Vercel Blob through /api/admin/upload; resolves to its URL. */
export async function uploadImage(file: File, folder: "products" | "categories" | "banners"): Promise<ApiResult<{ url: string }>> {
  const form = new FormData();
  form.append("file", file);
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

/** Width and height of an image file, read in the browser before uploading. */
export function imageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      reject(new Error("Not an image"));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}
