import { Prisma } from "@/generated/prisma/client";
import { Invalid, obj, oneOf, text } from "@/lib/admin/validate";
import { isSameOriginJson, json } from "@/lib/auth/api";
import { MAX_LINES, MAX_QTY, lineKey, resolveLine, type CartLine } from "@/lib/cart";
import { prisma } from "@/lib/db";
import { deliveryZones, districts, isPaymentOn, parsePhone, paymentMethods } from "@/lib/orders";
import { site } from "@/lib/site";
import { getProductsForOrder } from "@/lib/store";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const HOUR = 3_600_000;
/** Orders one phone number can place in an hour; stops a script from flooding the list. */
const MAX_PER_HOUR = 5;

function parseLines(value: unknown): CartLine[] {
  if (!Array.isArray(value) || value.length === 0) throw new Invalid("Your cart is empty.");
  if (value.length > MAX_LINES) throw new Invalid(`An order can have at most ${MAX_LINES} different items.`);
  const lines = value.map((entry): CartLine => {
    const o = obj(entry);
    const qty = Number(o.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new Invalid(`You can order 1 to ${MAX_QTY} of each item.`);
    return {
      productId: text(o, "productId", "Product", { max: 80, min: 1 }),
      finishId: text(o, "finishId", "Colour", { max: 80, min: 1 }),
      modelId: text(o, "modelId", "Phone model", { max: 80 }) || undefined,
      caseTypeId: text(o, "caseTypeId", "Case type", { max: 80 }) || undefined,
      qty,
    };
  });
  if (new Set(lines.map(lineKey)).size !== lines.length) throw new Invalid("Your cart has the same item twice. Reload the page.");
  return lines;
}

/**
 * POST → places an order. The browser sends ids and quantities; prices, the
 * delivery charge and the total are worked out here from the database. When
 * that total isn't the one the shopper saw, nothing is saved (409).
 */
export async function POST(request: Request) {
  if (!isSameOriginJson(request)) return json({ error: "Bad request." }, 400);
  try {
    const o = obj(await request.json().catch(() => null));
    const checkoutKey = text(o, "checkoutKey", "Checkout", { max: 36 });
    if (!UUID.test(checkoutKey)) throw new Invalid("Bad request.");

    const customerName = text(o, "name", "Your name", { max: 80, min: 2 });
    const phone = parsePhone(text(o, "phone", "Mobile number", { max: 30 }));
    if (!phone) throw new Invalid("Enter a mobile number like 01712 345678.", "phone");
    const zone = oneOf(o, "zone", "delivery area", deliveryZones);
    const district = zone === "DHAKA" ? "Dhaka" : oneOf(o, "district", "district", districts);
    const address = text(o, "address", "Address", { max: 300, min: 5 });
    const note = text(o, "note", "Note", { max: 500, multiline: true });
    const paymentMethod = oneOf(o, "paymentMethod", "payment method", paymentMethods);
    if (!isPaymentOn(paymentMethod)) throw new Invalid("That payment method isn't available.", "paymentMethod");
    const paymentRef = paymentMethod === "COD" ? "" : text(o, "paymentRef", "Transaction ID", { max: 40, min: 6 });
    const lines = parseLines(o.lines);

    // The same checkout sent again (double tap, lost reply): hand back the order it made.
    const existing = await prisma.order.findUnique({ where: { checkoutKey }, select: { id: true } });
    if (existing) return json({ id: existing.id });

    const recent = await prisma.order.count({ where: { phone, createdAt: { gte: new Date(Date.now() - HOUR) } } });
    if (recent >= MAX_PER_HOUR)
      return json({ error: "This number has placed several orders just now. Try again in an hour, or contact us." }, 429);

    const products = await getProductsForOrder([...new Set(lines.map((l) => l.productId))]);
    const items = lines.map((line, sortOrder) => {
      const item = resolveLine(line, products);
      if (!item) throw new Invalid("Something in your cart is no longer available. Go back to your cart to update it.");
      if (!item.device) throw new Invalid(`Choose a phone model for ${item.product.name} in your cart.`);
      return {
        productId: item.product.id,
        productName: item.product.name,
        finishName: item.finish.name,
        deviceName: item.device.name,
        caseType: item.caseType?.name ?? "",
        image: item.finish.photos?.[0] ?? item.product.gallery?.[0] ?? null,
        unitPrice: item.unitPrice,
        qty: line.qty,
        sortOrder,
      };
    });
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const deliveryFee = site.delivery[zone].fee;
    const total = subtotal + deliveryFee;
    if (o.total !== total)
      return json({ error: "A price changed while you were shopping. Reload the page to see the new total.", stale: true }, 409);

    try {
      const order = await prisma.order.create({
        data: {
          checkoutKey,
          customerName,
          phone,
          zone,
          district,
          // No longer asked for: the full address covers it. Older orders may have one.
          area: "",
          address,
          note,
          paymentMethod,
          paymentRef,
          subtotal,
          deliveryFee,
          total,
          items: { create: items },
        },
        select: { id: true },
      });
      return json({ id: order.id }, 201);
    } catch (err) {
      // Two copies of the same checkout arrived together; the other one won.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const order = await prisma.order.findUnique({ where: { checkoutKey }, select: { id: true } });
        if (order) return json({ id: order.id });
      }
      throw err;
    }
  } catch (err) {
    if (err instanceof Invalid) return json({ error: err.message, field: err.field }, 400);
    console.error(err);
    return json({ error: "We couldn't place your order. Please try again." }, 500);
  }
}
