import { Suspense } from "react";
import { orderStatuses } from "@/lib/orders";
import { OrderList } from "./OrderList";

export const metadata = { title: "Orders" };

/** ?status= comes from the overview's cards; it is only known at request time, hence the Suspense. */
export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense>
      <List searchParams={searchParams} />
    </Suspense>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  const { status } = await searchParams;
  const initial = orderStatuses.find((s) => s === status) ?? "ALL";
  return <OrderList key={initial} initialStatus={initial} />;
}
