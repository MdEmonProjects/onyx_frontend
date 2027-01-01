import { orderStatusLabels, type OrderStatus } from "@/lib/orders";
import { styles } from "../_ui/ui";

const tones: Record<OrderStatus, string> = {
  PENDING: styles.pillWarn,
  CONFIRMED: styles.pillBlue,
  SHIPPED: styles.pillDark,
  DELIVERED: styles.pillLive,
  CANCELLED: styles.pillRed,
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`${styles.pill} ${tones[status]}`}>{orderStatusLabels[status]}</span>;
}
