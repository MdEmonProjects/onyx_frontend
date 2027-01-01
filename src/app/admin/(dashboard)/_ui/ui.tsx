"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { api, uploadImage } from "../../client";
import styles from "../dashboard.module.css";
import { Icon, type IconName } from "./icons";

export { styles };

/* ---------- Page header ---------- */

/** The bar along the top of a page's panel: title and description, then its buttons. */
export function PageHead({
  title,
  lede,
  back,
  children,
}: {
  title: string;
  lede?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className={styles.pageHead}>
      <div className={styles.pageHeadText}>
        <h1 className={styles.h1}>{title}</h1>
        {lede && <p className={styles.lede}>{lede}</p>}
      </div>
      {(back || children) && (
        <div className={styles.actions}>
          {children}
          {back && (
            <Link href={back.href} className={`${styles.btn} ${styles.ghost}`}>
              {back.label}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Loading data ---------- */

/** GETs an admin endpoint on mount; `reload` fetches it again, and `loading` is true meanwhile. */
export function useLoad<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const request = `${version} ${url}`;
  const [settled, setSettled] = useState("");

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    api<T>(url).then((res) => {
      if (cancelled) return;
      setSettled(request);
      if (res.ok) {
        setData(res.data);
        setError("");
      } else setError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [url, request]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading: url !== null && settled !== request, reload, setData };
}

export function Loading({ error }: { error?: string }) {
  if (error)
    return (
      <p className={styles.error} role="alert">
        {error}
      </p>
    );
  return (
    <p className={styles.muted} role="status">
      Loading…
    </p>
  );
}

/* ---------- Small pieces ---------- */

/** A photo thumbnail. Unoptimised: these are small, and admin views shouldn't use up image quota. */
export function Thumb({ src, wide }: { src: string | null; wide?: boolean }) {
  return (
    <span className={`${styles.thumb} ${wide ? styles.wideThumb : ""}`}>
      {src ? <Image src={src} alt="" fill sizes="104px" unoptimized /> : <Icon name="image" />}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className={styles.stars} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span style={{ opacity: 0.25 }}>{"★".repeat(5 - value)}</span>
    </span>
  );
}

export function ColorInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <span className={styles.colorField}>
      <input
        type="color"
        value={valid ? value : "#000000"}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        aria-label={`${label}, colour picker`}
      />
      <input
        className={styles.input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="#353839"
        maxLength={7}
        aria-label={`${label}, hex code`}
        spellCheck={false}
      />
    </span>
  );
}

/** A labelled on/off switch with an optional line of help. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className={styles.switchRow}>
      <span className={styles.switchText}>
        {label}
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className={styles.switch} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** The joined ↑ ↓ pair on list rows. */
export function OrderButtons({
  name,
  first,
  last,
  onMove,
}: {
  name: string;
  first: boolean;
  last: boolean;
  onMove: (dir: -1 | 1) => void;
}) {
  return (
    <span className={styles.order}>
      <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label={`Move ${name} up`}>
        <Icon name="up" size={16} />
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={last} aria-label={`Move ${name} down`}>
        <Icon name="down" size={16} />
      </button>
    </span>
  );
}

/** Shown in place of a list that has nothing in it yet. */
export function Empty({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>
        <Icon name={icon} size={24} />
      </span>
      {children}
    </div>
  );
}

/** Moves item `from` one step left (-1) or right (+1). */
export function move<T>(items: T[], from: number, dir: -1 | 1): T[] {
  const to = from + dir;
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  [copy[from], copy[to]] = [copy[to], copy[from]];
  return copy;
}

/* ---------- Photos ---------- */

type Folder = "products" | "categories" | "banners";

/**
 * A row of photos with upload (click or drop), reorder and remove. With
 * `max={1}` it is a single-photo picker. `onUploaded` also gets the size of
 * each new photo, which banners need.
 */
export function PhotoList({
  photos,
  onChange,
  folder,
  max = 20,
  wide = false,
  label,
  firstBadge,
  onUploaded,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  folder: Folder;
  max?: number;
  wide?: boolean;
  label: string;
  /** Tag on the first photo, e.g. "Card photo". */
  firstBadge?: string;
  onUploaded?: (url: string, size: { width: number; height: number }) => void;
}) {
  const inputId = useId();
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  // Uploads finish one by one; read the latest list rather than the one from when they started.
  const latest = useRef(photos);
  useEffect(() => {
    latest.current = photos;
  }, [photos]);

  const upload = async (files: FileList | File[]) => {
    // A single photo is replaced, so there is always room for one.
    const room = max === 1 ? 1 : max - latest.current.length;
    const list = Array.from(files).slice(0, Math.max(room, 0));
    if (list.length === 0) return;
    setError("");
    setBusy((n) => n + list.length);
    for (const file of list) {
      const res = await uploadImage(file, folder);
      setBusy((n) => n - 1);
      if (!res.ok) {
        setError(res.error);
        continue;
      }
      const next = max === 1 ? [res.data.url] : [...latest.current, res.data.url];
      latest.current = next;
      onChange(next);
      onUploaded?.(res.data.url, res.data);
    }
  };

  const canAdd = photos.length < max || max === 1;

  return (
    <div className={styles.field}>
      <span>
        {label}
        {max > 1 && <span className={styles.hint}> ({photos.length} of {max})</span>}
      </span>
      <div className={styles.photos} style={wide ? { gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" } : undefined}>
        {photos.map((src, i) => (
          <div key={src} className={`${styles.photo} ${wide ? styles.photoWide : ""}`}>
            <Image src={src} alt={`${label} ${i + 1}`} fill sizes="200px" unoptimized />
            {i === 0 && firstBadge && photos.length > 0 && <span className={styles.photoBadge}>{firstBadge}</span>}
            <div className={styles.photoTools}>
              {max > 1 && (
                <>
                  <button type="button" onClick={() => onChange(move(photos, i, -1))} disabled={i === 0} aria-label="Move left">
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(move(photos, i, 1))}
                    disabled={i === photos.length - 1}
                    aria-label="Move right"
                  >
                    ›
                  </button>
                </>
              )}
              <button type="button" onClick={() => onChange(photos.filter((p) => p !== src))} aria-label="Remove photo">
                ×
              </button>
            </div>
          </div>
        ))}
        {canAdd && (
          <label
            htmlFor={inputId}
            className={`${styles.drop} ${wide ? styles.dropWide : ""}`}
            data-over={over}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              upload(e.dataTransfer.files);
            }}
          >
            <span aria-hidden="true">+</span>
            {busy > 0 ? `Uploading ${busy}…` : max === 1 && photos.length ? "Replace photo" : "Add photo"}
            <input
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
              multiple={max > 1}
              className="srOnly"
              onChange={(e) => {
                if (e.target.files) upload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Saving ---------- */

/** The sticky bar at the bottom of a form: status message plus buttons. */
export function SaveBar({
  saving,
  error,
  saved,
  children,
}: {
  saving: boolean;
  error: string;
  saved?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={styles.saveBar}>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : saved ? (
        <p className={styles.ok} role="status">
          {saved}
        </p>
      ) : (
        <span />
      )}
      <div className={styles.actions}>
        {children}
        <button type="submit" className={styles.btn} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

/**
 * Changes the order of a list: one step with the up/down buttons, or to any
 * place by dragging. Saves straight away through /api/admin/reorder and calls
 * `onMoved` with the new order (and with the old one again if saving fails).
 */
export function useReorder<T extends { id: string }>(kind: "products" | "categories" | "banners") {
  const [error, setError] = useState("");
  const save = async (items: T[], next: T[], onMoved: (items: T[]) => void) => {
    onMoved(next);
    const res = await api("/api/admin/reorder", { method: "POST", body: { kind, ids: next.map((i) => i.id) } });
    if (!res.ok) {
      setError(res.error);
      onMoved(items);
    } else setError("");
  };
  const reorder = async (items: T[], index: number, dir: -1 | 1, onMoved: (items: T[]) => void) => {
    const next = move(items, index, dir);
    if (next !== items) await save(items, next, onMoved);
  };
  const moveTo = async (items: T[], from: number, to: number, onMoved: (items: T[]) => void) => {
    if (from === to) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    await save(items, next, onMoved);
  };
  return { reorder, moveTo, error };
}

/**
 * Drag and drop for table rows, with a mouse, pen or finger. Spread `row(i)`
 * on each <tr> and `handle(i)` on its <DragHandle>. A line shows where the
 * row will land; Escape cancels. `onDrop` gets the old and new positions.
 */
export function useRowDrag(onDrop: (from: number, to: number) => void) {
  // `slot` is the gap the row would drop into: 0 is above the first row.
  const [drag, setDrag] = useState<{ from: number; slot: number } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const start = (from: number, e: React.PointerEvent<HTMLElement>) => {
    const body = e.currentTarget.closest("tbody");
    if (!body || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    stop.current?.();
    const pointer = e.pointerId;
    let slot = from;
    setDrag({ from, slot });

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      // Near the top or bottom of the screen, bring more of the list into view.
      if (ev.clientY < 120) window.scrollBy(0, -12);
      else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
      slot = Array.from(body.rows).filter((row) => {
        const box = row.getBoundingClientRect();
        return ev.clientY > box.top + box.height / 2;
      }).length;
      setDrag({ from, slot });
    };
    const end = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
      stop.current = null;
      setDrag(null);
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      end();
      const to = slot > from ? slot - 1 : slot;
      if (to !== from) onDrop(from, to);
    };
    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId === pointer) end();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") end();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    stop.current = end;
  };

  // No line while the row would stay where it is.
  const slot = drag && drag.slot !== drag.from && drag.slot !== drag.from + 1 ? drag.slot : null;
  return {
    handle: (i: number) => ({ onPointerDown: (e: React.PointerEvent<HTMLElement>) => start(i, e) }),
    row: (i: number, count: number) => ({
      "data-dragging": drag?.from === i || undefined,
      "data-drop": slot === i ? "above" : slot === count && i === count - 1 ? "below" : undefined,
    }),
  };
}

type DragHandleProps = {
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  /**
   * For lists without up/down buttons: makes the grip a button that moves the
   * row with the arrow keys. `label` names the row and its position.
   */
  keys?: { label: string; onMove: (dir: -1 | 1) => void };
};

/** The dotted grip a row is dragged by. */
export function DragHandle({ onPointerDown, keys }: DragHandleProps) {
  const icon = <Icon name="grip" size={18} />;
  if (!keys) {
    return (
      <span className={styles.grip} title="Drag to reorder" aria-hidden="true" onPointerDown={onPointerDown}>
        {icon}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={styles.grip}
      title="Drag to reorder"
      aria-label={`Move ${keys.label}. Use the up and down arrow keys.`}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const grip = e.currentTarget;
        keys.onMove(e.key === "ArrowUp" ? -1 : 1);
        // The row has moved in the page, which can drop the focus.
        requestAnimationFrame(() => grip.focus());
      }}
    >
      {icon}
    </button>
  );
}
