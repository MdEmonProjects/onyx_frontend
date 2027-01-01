/*
 * Customer clips in /public/reviews. They play muted, on a loop.
 *
 * Written reviews live in the database: customers post them on product
 * pages, an admin approves them in /admin/reviews, and the ones marked
 * "featured" fill the home page row (see getFeaturedReviews in store.ts).
 */
export const communityClips = [
  { id: "c1", src: "/reviews/1.mp4", productId: "fldesign-case" },
  { id: "c2", src: "/reviews/2.mp4", productId: "fldesign-case" },
  { id: "c3", src: "/reviews/3.mp4", productId: "peakzooc-zero" },
  { id: "c4", src: "/reviews/4.mp4", productId: "peakzooc-zero" },
];
