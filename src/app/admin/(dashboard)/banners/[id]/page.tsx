import { Suspense } from "react";
import { BannerForm } from "../BannerForm";

export const metadata = { title: "Edit banner" };

export default function EditBannerPage({ params }: PageProps<"/admin/banners/[id]">) {
  return (
    <Suspense>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/banners/[id]">, "params">) {
  const { id } = await params;
  return <BannerForm key={id} id={id} />;
}
