import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Older links, some of them saved in banners, to what is now one filtered shop page.
  redirects: async () => [
    { source: "/collections/:id", destination: "/shop?collection=:id", permanent: false },
    { source: "/shop/:id", destination: "/shop?model=:id", permanent: false },
  ],
  images: {
    // Photos uploaded in /admin are stored in Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
