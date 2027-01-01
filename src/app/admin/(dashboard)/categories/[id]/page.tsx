import { Suspense } from "react";
import { CategoryForm } from "../CategoryForm";

export const metadata = { title: "Edit category tile" };

export default function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  return (
    <Suspense>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/categories/[id]">, "params">) {
  const { id } = await params;
  return <CategoryForm key={id} id={id} />;
}
