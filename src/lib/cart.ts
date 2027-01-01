import { productBrands, type CaseType, type Device, type Finish, type Product } from "./catalog";

/*
 * What a cart line means, shared by the cart page, checkout and the order
 * API, so the price a shopper sees and the price they are charged come from
 * the same code. The browser only keeps ids; names and prices are looked up.
 */

export type CartLine = {
  productId: string;
  finishId: string;
  /** Empty when the shopper has not picked a phone yet. */
  modelId?: string;
  /** Case build picked on the product page (see caseTypes in catalog.ts). */
  caseTypeId?: string;
  qty: number;
};

export const MAX_QTY = 10;
export const MAX_LINES = 20;

/** Two lines with the same key are the same case for the same phone. */
export const lineKey = (l: Omit<CartLine, "qty">) => [l.productId, l.finishId, l.modelId ?? "", l.caseTypeId ?? ""].join("|");

export type ResolvedLine = {
  line: CartLine;
  product: Product;
  finish: Finish;
  device?: Device;
  caseType?: CaseType;
  unitPrice: number;
};

/** Looks a line up in the catalogue. Null when that product or colour is no longer sold. */
export function resolveLine(line: CartLine, products: Product[]): ResolvedLine | null {
  const product = products.find((p) => p.id === line.productId);
  const finish = product?.finishes.find((f) => f.id === line.finishId);
  if (!product || !finish || product.soldOut) return null;
  const device = productBrands(product)
    .flatMap((b) => b.devices)
    .find((d) => d.id === line.modelId);
  // Added from a product card, where no build is asked for: the first one.
  const caseType = line.caseTypeId ? product.caseTypes?.find((c) => c.id === line.caseTypeId) : product.caseTypes?.[0];
  if (line.caseTypeId && !caseType) return null;
  return { line, product, finish, device, caseType, unitPrice: product.price + (caseType?.extra ?? 0) };
}
