import { Categories } from "@/components/Categories";
import { Community } from "@/components/Community";
import { Reviews } from "@/components/Reviews";
import { Hero } from "@/components/Hero";
import { Materials } from "@/components/Materials";
import { ProductGrid } from "@/components/ProductGrid";
import { Services } from "@/components/Services";
import { getBanners, getCategories, getFeaturedReviews, getProducts } from "@/lib/store";

/** Everything here comes from cached reads, so the page stays in the static shell until an admin edit. */
export default async function HomePage() {
  const [banners, categories, products, reviews] = await Promise.all([
    getBanners(),
    getCategories(),
    getProducts(),
    getFeaturedReviews(),
  ]);

  return (
    <>
      <Hero slides={banners} />
      <Categories categories={categories} />
      <ProductGrid products={products} />
      <Materials products={products} />
      <Reviews reviews={reviews} />
      <Community />
      <Services />
    </>
  );
}
