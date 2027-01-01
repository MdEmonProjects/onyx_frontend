"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { MAX_LINES, MAX_QTY, lineKey, type CartLine } from "@/lib/cart";

/*
 * The cart, kept in this browser's localStorage so it survives a refresh and
 * stays in step between tabs. It holds ids and quantities only; prices are
 * always looked up (see src/lib/cart.ts).
 */

const KEY = "onyxq_cart";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let current: CartLine[] | null = null;

const str = (value: unknown) => (typeof value === "string" && value ? value.slice(0, 80) : undefined);

/** Stored data may be old or edited by hand, so keep only lines that make sense. */
function parse(raw: string | null): CartLine[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return EMPTY;
    const lines = data.flatMap((l): CartLine[] => {
      const productId = str(l?.productId);
      const finishId = str(l?.finishId);
      const qty = Math.min(MAX_QTY, Math.trunc(Number(l?.qty)));
      if (!productId || !finishId || !(qty >= 1)) return [];
      return [{ productId, finishId, modelId: str(l.modelId), caseTypeId: str(l.caseTypeId), qty }];
    });
    return merge(lines);
  } catch {
    return EMPTY;
  }
}

/** Joins lines for the same case and phone, and applies the limits. */
function merge(lines: CartLine[]): CartLine[] {
  const byKey = new Map<string, CartLine>();
  for (const line of lines) {
    const match = byKey.get(lineKey(line));
    byKey.set(lineKey(line), { ...line, qty: Math.min(MAX_QTY, line.qty + (match?.qty ?? 0)) });
  }
  return [...byKey.values()].slice(0, MAX_LINES);
}

function read(): CartLine[] {
  if (current === null) {
    try {
      current = parse(window.localStorage.getItem(KEY));
    } catch {
      current = EMPTY;
    }
  }
  return current;
}

function write(lines: CartLine[]) {
  current = merge(lines);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage blocked or full: the cart still works until the page reloads.
  }
  listeners.forEach((notify) => notify());
}

function onStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return;
  current = null;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
      // Changes made elsewhere while nobody listens would be missed; read again next time.
      current = null;
    }
  };
}

const actions = {
  add: (line: Omit<CartLine, "qty">, qty = 1) => write([...read(), { ...line, qty }]),
  setQty: (key: string, qty: number) =>
    write(read().map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, qty)) } : l))),
  setModel: (key: string, modelId: string) => write(read().map((l) => (lineKey(l) === key ? { ...l, modelId } : l))),
  remove: (key: string) => write(read().filter((l) => lineKey(l) !== key)),
  clear: () => write([]),
};

type Cart = typeof actions & {
  lines: CartLine[];
  count: number;
  /** False while the server's HTML is on screen, before this browser's cart is known. */
  ready: boolean;
};

const CartContext = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const value = useMemo<Cart>(
    () => ({ ...actions, lines, ready, count: lines.reduce((sum, l) => sum + l.qty, 0) }),
    [lines, ready],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Cart {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used inside <CartProvider>");
  return cart;
}
