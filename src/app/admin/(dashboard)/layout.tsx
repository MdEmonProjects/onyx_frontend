"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, fetchMe, postJson, type Admin } from "../client";
import { AdminContext } from "./_ui/AdminContext";
import { Icon } from "./_ui/icons";
import { Sidebar, initial } from "./_ui/Sidebar";
import shell from "../admin.module.css";
import styles from "./dashboard.module.css";

/**
 * Every dashboard page sits in this frame. It checks the session once (the
 * proxy has already sent visitors without a cookie to the login page), then
 * renders the sidebar, header and page. Each API call checks the session again
 * on the server, so this is for the UI, not the security.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState({ orders: 0, reviews: 0 });
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (cancelled) return;
        if (me) setAdmin(me);
        else router.replace("/admin/login");
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const refreshCounts = useCallback(() => {
    api<{ pending: number; pendingOrders: number }>("/api/admin/stats").then((res) => {
      if (res.ok) setPending({ orders: res.data.pendingOrders, reviews: res.data.pending });
    });
  }, []);

  useEffect(() => {
    if (!admin) return;
    refreshCounts();
    // New orders should show up without a reload.
    const timer = window.setInterval(() => {
      if (!document.hidden) refreshCounts();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [admin, refreshCounts]);

  useEffect(() => {
    if (!menuOpen) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menuOpen]);

  const value = useMemo(
    () => (admin ? { admin, pendingReviews: pending.reviews, pendingOrders: pending.orders, refreshCounts } : null),
    [admin, pending, refreshCounts],
  );

  const signOut = async () => {
    setSigningOut(true);
    await postJson("/api/admin/logout").catch(() => {});
    router.replace("/admin/login");
  };

  if (failed || !value) {
    return (
      <div className={shell.page}>
        {failed ? (
          <p className={shell.error} role="alert">
            Couldn&apos;t check your session. Reload the page to try again.
          </p>
        ) : (
          <p className={shell.loading} role="status">
            Checking your session…
          </p>
        )}
      </div>
    );
  }

  const waiting = `${pending.orders} orders and ${pending.reviews} reviews waiting`;

  return (
    <AdminContext.Provider value={value}>
      <div className={styles.frame}>
        {menuOpen && <button type="button" aria-label="Close menu" className={styles.scrim} onClick={() => setMenuOpen(false)} />}
        <Sidebar
          admin={value.admin}
          pending={pending}
          mobileOpen={menuOpen}
          onCloseMobile={() => setMenuOpen(false)}
          onSignOut={signOut}
          signingOut={signingOut}
        />

        <div className={styles.work}>
          <header className={styles.topBar}>
            <div className={styles.topBarSide}>
              <button
                type="button"
                className={styles.menuButton}
                aria-label="Open menu"
                aria-controls="admin-sidebar"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <Icon name="menu" size={22} />
              </button>
              <Link href="/admin" className={styles.topBrand}>
                Onyx Q
              </Link>
            </div>
            <div className={styles.topBarSide}>
              <a href="/" target="_blank" rel="noopener" className={styles.storeLink} aria-label="View store">
                <Icon name="store" size={16} />
                <span>View store</span>
              </a>
              <Link
                href={pending.orders === 0 && pending.reviews > 0 ? "/admin/reviews" : "/admin/orders"}
                className={styles.roundButton}
                aria-label={waiting}
                title={waiting}
              >
                <Icon name="bell" size={17} />
                {pending.orders + pending.reviews > 0 && <span className={styles.bellDot} />}
              </Link>
              <Link
                href="/admin/account"
                className={`${styles.avatar} ${styles.topAvatar}`}
                aria-label="My account"
                title="My account"
              >
                {initial(value.admin)}
              </Link>
            </div>
          </header>

          <div className={styles.content}>
            <div className={styles.panel}>{children}</div>
          </div>

          <footer className={styles.foot}>
            All Rights Reserved {new Date().getFullYear()} | Designed and Developed by{" "}
            <a href="https://virtualgarage.io/" target="_blank" rel="noopener noreferrer">
              Virtual Garage
            </a>
          </footer>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
