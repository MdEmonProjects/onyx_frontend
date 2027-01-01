"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Admin } from "../../client";
import styles from "../dashboard.module.css";
import { Icon, type IconName } from "./icons";

type NavChild = { href: string; label: string; count?: "orders" | "reviews"; superOnly?: boolean };
type NavItem = { id: string; label: string; icon: IconName } & ({ href: string; count?: "orders" } | { children: NavChild[] });

type Pending = Record<"orders" | "reviews", number>;

const NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "overview", href: "/admin" },
  { id: "orders", label: "Orders", icon: "orders", href: "/admin/orders", count: "orders" },
  {
    id: "products",
    label: "Products",
    icon: "products",
    children: [
      { href: "/admin/products", label: "All products" },
      { href: "/admin/reviews", label: "Ratings & reviews", count: "reviews" },
    ],
  },
  {
    id: "home",
    label: "Home page",
    icon: "home",
    children: [
      { href: "/admin/banners", label: "Hero banners" },
      { href: "/admin/categories", label: "Categories" },
    ],
  },
  {
    id: "users",
    label: "Users",
    icon: "admins",
    children: [
      { href: "/admin/admins", label: "Admins", superOnly: true },
      { href: "/admin/account", label: "My account" },
    ],
  },
];

const MIN_WIDTH = 200;
const MAX_WIDTH = 420;
const DEFAULT_WIDTH = 260;
const WIDTH_KEY = "onyxq_admin_sidebar_width";

function savedWidth() {
  if (typeof window === "undefined") return DEFAULT_WIDTH;
  try {
    const width = Number(window.localStorage.getItem(WIDTH_KEY));
    return width >= MIN_WIDTH && width <= MAX_WIDTH ? width : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
}

/**
 * The left menu. On wide screens it can be dragged wider or collapsed to
 * icons; under 768px it is a drawer opened from the header.
 */
export function Sidebar({
  admin,
  pending,
  mobileOpen,
  onCloseMobile,
  onSignOut,
  signingOut,
}: {
  admin: Admin;
  pending: Pending;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const aside = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [width, setWidth] = useState(savedWidth);
  const [resizing, setResizing] = useState(false);

  const saveWidth = (next: number) => {
    const clamped = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, next));
    setWidth(clamped);
    try {
      window.localStorage.setItem(WIDTH_KEY, String(clamped));
    } catch {
      // Private browsing: the width just isn't remembered.
    }
  };

  const nav = { admin, pending, collapsed, onExpand: () => setCollapsed(false), onNavigate: onCloseMobile };

  return (
    <aside
      ref={aside}
      id="admin-sidebar"
      className={styles.side}
      data-collapsed={collapsed}
      data-open={mobileOpen}
      data-resizing={resizing}
      style={{ "--side-width": `${collapsed ? 64 : width}px` } as React.CSSProperties}
    >
      <Link href="/admin" className={styles.sideBrand} onClick={onCloseMobile} aria-label="Onyx Q admin home">
        <span className={styles.brandFull}>Onyx Q</span>
        <span className={styles.brandShort}>Q</span>
      </Link>

      <button
        type="button"
        className={styles.sideToggle}
        aria-label={mobileOpen ? "Close menu" : collapsed ? "Expand menu" : "Collapse menu"}
        aria-controls="admin-sidebar"
        aria-expanded={mobileOpen || !collapsed}
        onClick={() => (mobileOpen ? onCloseMobile() : setCollapsed((c) => !c))}
      >
        <Icon name="left" size={16} />
      </button>

      <nav className={styles.nav} aria-label="Admin">
        {/* The current path is only known at request time on [id] pages, so it streams in. */}
        <Suspense fallback={<NavLinks {...nav} pathname={null} />}>
          <CurrentNavLinks {...nav} />
        </Suspense>
      </nav>

      <UserMenu admin={admin} onNavigate={onCloseMobile} onSignOut={onSignOut} signingOut={signingOut} />

      {!collapsed && (
        <div
          className={styles.resizer}
          title="Drag to resize · double-click to reset"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setResizing(true);
          }}
          onPointerMove={(e) => {
            if (resizing) saveWidth(e.clientX - (aside.current?.getBoundingClientRect().left ?? 0));
          }}
          onLostPointerCapture={() => setResizing(false)}
          onDoubleClick={() => saveWidth(DEFAULT_WIDTH)}
        />
      )}
    </aside>
  );
}

type NavProps = {
  admin: Admin;
  pending: Pending;
  collapsed: boolean;
  onExpand: () => void;
  onNavigate: () => void;
};

function CurrentNavLinks(props: NavProps) {
  return <NavLinks {...props} pathname={usePathname()} />;
}

function NavLinks({ admin, pending, collapsed, onExpand, onNavigate, pathname }: NavProps & { pathname: string | null }) {
  // The group holding the current page is open until the person opens or closes one on that page.
  const [chosen, setChosen] = useState<{ pathname: string | null; id: string | null } | null>(null);
  const isActive = (href: string) =>
    pathname !== null && (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  const activeGroup = NAV.find((item) => "children" in item && item.children.some((c) => isActive(c.href)))?.id ?? null;
  const openId = chosen && chosen.pathname === pathname ? chosen.id : activeGroup;

  return NAV.map((item) => {
    if ("href" in item) {
      return (
        <Link
          key={item.id}
          href={item.href}
          className={styles.navLink}
          aria-current={isActive(item.href) ? "page" : undefined}
          title={item.label}
          onClick={onNavigate}
        >
          <Icon name={item.icon} />
          <span className={styles.navLabel}>{item.label}</span>
          {item.count && <Count value={pending[item.count]} />}
        </Link>
      );
    }

    const children = item.children.filter((c) => !c.superOnly || admin.role === "SUPER_ADMIN");
    const open = openId === item.id && !collapsed;
    const waiting = children.some((c) => c.count && pending[c.count] > 0);
    return (
      <div key={item.id}>
        <button
          type="button"
          className={styles.navLink}
          aria-expanded={open}
          data-active={activeGroup === item.id}
          title={item.label}
          onClick={() => {
            // Collapsed to icons there is no room for the links, so widen first.
            if (collapsed) onExpand();
            setChosen({ pathname, id: open ? null : item.id });
          }}
        >
          <Icon name={item.icon} />
          <span className={styles.navLabel}>{item.label}</span>
          {waiting && !open && <span className={styles.navDot} aria-hidden="true" />}
          <span className={styles.navChevron}>
            <Icon name="down" size={16} />
          </span>
        </button>
        {open && (
          <div className={styles.subNav}>
            {children.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className={styles.navLink}
                aria-current={isActive(c.href) ? "page" : undefined}
                onClick={onNavigate}
              >
                <span className={styles.navLabel}>{c.label}</span>
                {c.count && <Count value={pending[c.count]} />}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  });
}

function Count({ value }: { value: number }) {
  if (value === 0) return null;
  return (
    <span className={styles.navCount} aria-label={`${value} waiting`}>
      {value}
    </span>
  );
}

function UserMenu({
  admin,
  onNavigate,
  onSignOut,
  signingOut,
}: {
  admin: Admin;
  onNavigate: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const go = () => {
    setOpen(false);
    onNavigate();
  };

  return (
    <div ref={root} className={styles.userMenu}>
      <button
        type="button"
        className={styles.user}
        aria-label="User menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {initial(admin)}
        </span>
        <span className={styles.userText}>
          <strong>{admin.name}</strong>
          <span>{admin.email}</span>
        </span>
      </button>
      {open && (
        <div className={styles.userPop}>
          <Link href="/admin/account" onClick={go}>
            My account
          </Link>
          {admin.role === "SUPER_ADMIN" && (
            <Link href="/admin/admins" onClick={go}>
              Manage admins
            </Link>
          )}
          <button type="button" onClick={onSignOut} disabled={signingOut}>
            {signingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}

export const initial = (admin: Admin) => (admin.name || admin.email || "?").charAt(0).toUpperCase();
