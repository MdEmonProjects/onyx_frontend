import { site } from "./site";

/* Order words and rules shared by checkout, the order page and /admin. */

export const orderStatuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const paymentMethods = ["COD", "BKASH", "NAGAD"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentLabels: Record<PaymentMethod, string> = {
  COD: "Cash on delivery",
  BKASH: "bKash",
  NAGAD: "Nagad",
};

export const isPaymentOn = (method: PaymentMethod) => method === "COD" || site.payment[method] !== "";

export const deliveryZones = ["DHAKA", "OUTSIDE"] as const;
export type DeliveryZone = (typeof deliveryZones)[number];

/** 1001 -> "OQ-1001" */
export const orderNumber = (n: number) => `OQ-${n}`;

/** "+880 1712-345678" or "০১৭১২৩৪৫৬৭৮" -> "01712345678"; null when it isn't a Bangladeshi mobile number. */
export function parsePhone(value: string): string | null {
  const digits = value
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\s\-().]/g, "")
    .replace(/^(?:\+?88)(?=01)/, "")
    .replace(/^\+?880(?=1)/, "0");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const districts = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapainawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur",
  "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore", "Jhalokathi",
  "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur",
  "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur", "Moulvibazar", "Munshiganj", "Mymensingh",
  "Naogaon", "Narail", "Narayanganj", "Narsingdi", "Natore", "Netrokona", "Nilphamari", "Noakhali",
  "Pabna", "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur",
  "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];
