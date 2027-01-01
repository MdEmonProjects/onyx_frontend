/*
 * Starter store content, the products, category tiles and hero slides the
 * site shipped with before it had a database. `npm run db:seed` copies each
 * list into its table only while that table is empty, so edits made in
 * /admin are never overwritten.
 */

type SeedFinish = { key: string; name: string; pattern: string; base: string; tone: string; photos: string[] };

const photographed = (name: string, base: string, photos: string[]): SeedFinish => ({
  key: `matte-${name.toLowerCase().replace(/\s+/g, "-")}`,
  name,
  pattern: "matte",
  base,
  tone: base,
  photos: photos.map((file) => `/products/${file}.jpg`),
});

const seven = (color: string) => Array.from({ length: 7 }, (_, i) => `fldesign/${color}-${i + 1}`);

export const seedProducts = [
  {
    id: "fldesign-case",
    name: "FLDESIGN Case",
    collection: "everyday",
    material: "Frosted white, circuit-style graphics",
    price: 1450, // placeholder price: set the real one in /admin
    isNew: true,
    devices: ["iphone-18-pro"],
    description:
      "A frosted white case with raised, circuit-style details and a bold colour ring on the back. Textured sides help with grip.",
    specs: [
      ["Colours", "Blue, Orange"],
      ["Finish", "Frosted white"],
      ["Sides", "Textured grip"],
      ["Compatibility", "iPhone 18 Pro"],
    ],
    finishes: [photographed("Blue", "#0A3FB0", seven("blue")), photographed("Orange", "#EA4B2C", seven("orange"))],
    gallery: ["/products/fldesign/side.jpg"],
  },
  {
    id: "peakzooc-zero",
    name: "PEAKZOOC Zero Series",
    collection: "clear",
    material: "Ultra-thin MagSafe case, aluminium lens frame",
    price: 1450, // placeholder price: set the real one in /admin
    isNew: true,
    devices: ["iphone-18-pro-max", "iphone-18-pro", "iphone-17-pro-max", "iphone-17-pro"],
    description:
      "An ultra-thin MagSafe case that keeps your iPhone close to its original feel. About 27g, with built-in N54 magnets and an aluminium alloy frame around the camera.",
    specs: [
      ["Material", "TPU, PC and aluminium alloy"],
      ["Weight", "About 27g"],
      ["Frame", "About 1.1mm"],
      ["Back", "About 1.2mm"],
      ["Magnets", "N54"],
      ["Finish", "PU EasyClean coating"],
      ["Compatibility", "iPhone 17 Pro, 17 Pro Max, 18 Pro, 18 Pro Max"],
    ],
    finishes: [
      photographed("White", "#D4D4D4", ["zero/white"]),
      photographed("Black", "#2B2A2F", ["zero/black"]),
      photographed("Cherry", "#6E4A55", ["zero/cherry", "zero/cherry-2"]),
    ],
    gallery: [
      "/products/zero/less-case.jpg",
      "/products/zero/camera-frame.jpg",
      "/products/zero/weight.jpg",
      "/products/zero/specs.jpg",
    ],
  },
];

export const seedCategories = [
  { id: "phone-cases", name: "Phone cases", blurb: "Stone, aramid, leather and clear.", href: "/category/phone-cases", wide: true, tone: "onyx", art: "cases", image: "/images/10009.jpeg", imageTone: "light", imagePosition: "65% center", badge: "11.11 Sale" },
  { id: "phone-straps", name: "Phone straps", blurb: "Clip-on, cross-body.", href: "/category/phone-straps", tone: "honed", art: "straps", image: "/images/10001.jpeg", imageTone: "light", imagePosition: "20% center", badge: "11.11 Sale" },
  { id: "magsafe", name: "MagSafe", blurb: "Grips, stands, wallets.", href: "/category/magsafe", tone: "white", art: "magsafe", image: "/images/10005.jpeg", imageTone: "light", imagePosition: "center bottom", badge: "11.11 Sale" },
  { id: "watch-bands", name: "Watch bands", blurb: "For every Apple Watch.", href: "/category/watch-bands", tone: "white", art: "watch", image: "/images/10003.jpeg", imageTone: "light" },
  { id: "earbuds-cases", name: "AirPods cases", blurb: "With a carry clip.", href: "/category/earbuds-cases", tone: "honed", art: "earbuds", image: "/images/10002.jpeg", imageTone: "dark" },
  { id: "gift-guide", name: "Gift guide", blurb: "Wrapped and delivered across Bangladesh.", href: "/category/gift-guide", wide: true, tone: "sard", art: "gift", image: "/images/10006.jpeg", imageTone: "dark", imagePosition: "65% center" },
  { id: "travel", name: "Travel", blurb: "Passport sleeves and cable pouches.", href: "/category/travel", wide: true, tone: "honed", art: "travel", image: "/images/10007.jpeg", imageTone: "light", imagePosition: "65% center" },
  { id: "tablet-cases", name: "iPad cases", blurb: "Folios with a pencil slot.", href: "/category/tablet-cases", tone: "white", art: "tablet", image: "/images/10004.jpeg", imageTone: "light" },
  { id: "laptop-cases", name: "Laptop sleeves", blurb: "For MacBook Air and Pro.", href: "/category/laptop-cases", tone: "onyx", art: "laptop", image: "/images/10010.jpeg", imageTone: "dark" },
];

export const seedBanners = [
  {
    title: "Woven, not moulded",
    lines: ["Aramid fibre cases, woven thread by thread.", "Light in the hand, strong where it counts."],
    cta: "Shop aramid",
    href: "/shop?collection=aramid",
    image: "/images/10011.png",
    imageWidth: 2576,
    imageHeight: 1449,
    focusMobile: "30% center",
    focusDesktop: "center top",
    backdrop: "#040305",
  },
  {
    title: "Built for every day",
    lines: ["Slim cases cut for iPhone 16", "through iPhone 18 Pro Max."],
    cta: "Shop now",
    href: "/shop",
    image: "/images/10012.png",
    imageWidth: 2576,
    imageHeight: 1449,
    focusMobile: "center",
    focusDesktop: "center 72%",
    backdrop: "#3d2022",
  },
  {
    title: "Precise to the lens",
    lines: ["Raised edges guard the camera,", "cut to fit your iPhone exactly."],
    cta: "Order now",
    href: "/shop",
    image: "/images/10013.png",
    imageWidth: 2752,
    imageHeight: 1536,
    focusMobile: "center",
    focusDesktop: "center 40%",
    backdrop: "#451203",
  },
];
