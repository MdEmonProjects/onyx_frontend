import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import styles from "./admin.module.css";

/**
 * Admin pages render in the browser after a session check and load their
 * data from /api/admin, so they aren't meant to navigate instantly from a
 * prefetch. This turns off Next.js's instant-navigation (and static shell)
 * validation for /admin only; the storefront keeps it. Without it the dev
 * overlay reports every dashboard page as "dropped from rendering".
 */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Onyx Q admin" },
  robots: { index: false, follow: false },
};

/**
 * The admin's own frame, separate from the shop's header and footer. The
 * login page and the dashboard (with its sidebar) each draw their own
 * chrome; the pages render in the browser and talk to /api/admin/*.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <main className={styles.main}>{children}</main>
      <RequestTimeMarker />
    </div>
  );
}

/**
 * Renders nothing. Admin pages depend on the signed-in session, so they are
 * request-time by nature; this tells Next.js so. Without it, the edit pages
 * (/admin/products/[id] etc.) fail the build: their content waits for the
 * session check in the browser, which leaves only URL-dependent metadata
 * on the server, and Next.js treats that as a mistake.
 */
function RequestTimeMarker() {
  return (
    <Suspense>
      <Connection />
    </Suspense>
  );
}

async function Connection() {
  await connection();
  return null;
}
