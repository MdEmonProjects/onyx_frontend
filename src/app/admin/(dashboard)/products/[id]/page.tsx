import { Suspense } from "react";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "Edit product" };

/** The id is read inside Suspense: product ids are only known at request time. */
export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/products/[id]">, "params">) {
  const { id } = await params;
  return <ProductForm key={id} id={id} />;
}
