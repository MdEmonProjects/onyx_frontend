import { Suspense } from "react";
import { OrderDetail } from "./OrderDetail";

export const metadata = { title: "Order" };

/** The id is read inside Suspense: order ids are only known at request time. */
export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  const { id } = await params;
  return <OrderDetail key={id} id={id} />;
}
