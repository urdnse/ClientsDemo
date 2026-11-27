export type FragranceFamily =
  | "woody"
  | "floral"
  | "oriental"
  | "fresh";

export type CollectionCategory =
  | "private-blend"
  | "extrait"
  | "eau"
  | "oud-series"
  | "combos";

export type Audience = "men" | "women" | "unisex";

export interface ProductSize {
  label: "50ml" | "100ml";
  price: number;
  compareAtPrice?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  collectionLabel: string;
  category: CollectionCategory;
  family: FragranceFamily;
  familyLabel: string;
  audience: Audience;
  shortNotes: string;
  description: string;
  batchNumber: string;
  concentration: string;
  image: string;
  gallery: string[];
  sizes: ProductSize[];
  notes: {
    top: string;
    heart: string;
    base: string;
  };
  featured?: boolean;
  bestseller?: boolean;
  isNew?: boolean;
}

export const BRAND_ASSETS = {
  logo: "/images/perfume-palette-logo.jpg",
  heroDesktop: "/images/hero-banner.jpg",
  heroMobile: "/images/hero-banner.jpg",
  categoryMen: "/images/perfume-01.jpg",
  categoryWomen: "/images/perfume-09.jpg",
  categoryUnisex: "/images/perfume-04.jpg",
  atelierBanner: "/images/perfume-08.jpg",
};

export const PRODUCTS: Product[] = [
  {
    id: "santal-noir-absolu",
    slug: "santal-noir-absolu",
    name: "Santal Noir Absolu",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "woody",
    familyLabel: "Woody & Earthy",
    audience: "unisex",
    shortNotes: "Cardamom, Mysore Sandalwood, Smoked Leather",
    description:
      "A profound exploration of sacred woods and midnight shadows. Santal Noir Absolu centers on rare, sustainably harvested Mysore sandalwood wrapped in smoky leather accords and creamy iris absolute, creating an unforgettable aura of quiet sophistication.",
    batchNumber: "Handcrafted Batch #402",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-05.jpg",
    gallery: [
      "/images/perfume-05.jpg",
      "/images/perfume-04.jpg",
      "/images/perfume-08.jpg",
      "/images/perfume-10.jpg",
    ],
    sizes: [
      { label: "50ml", price: 8500, compareAtPrice: 9500 },
      { label: "100ml", price: 12500, compareAtPrice: 14000 },
    ],
    notes: {
      top: "Cardamom, Bergamot",
      heart: "Sandalwood, Iris, Violet",
      base: "Amber, Cedarwood, Leather",
    },
    featured: true,
    bestseller: true,
  },
  {
    id: "oud-imperial-noir",
    slug: "oud-imperial-noir",
    name: "Oud Impérial Extrait",
    collectionLabel: "Oud Series",
    category: "oud-series",
    family: "oriental",
    familyLabel: "Oriental & Amber",
    audience: "men",
    shortNotes: "Assamese Oud, Saffron, Golden Amber",
    description:
      "Rare wild Assamese oud resin intertwined with crimson Kashmiri saffron and warm golden amber. Aged in dark oak casks for an enveloping nocturnal trail.",
    batchNumber: "Handcrafted Batch #318",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-08.jpg",
    gallery: [
      "/images/perfume-08.jpg",
      "/images/perfume-05.jpg",
      "/images/perfume-10.jpg",
    ],
    sizes: [
      { label: "50ml", price: 10900 },
      { label: "100ml", price: 14500, compareAtPrice: 16000 },
    ],
    notes: {
      top: "Kashmiri Saffron, Black Pepper",
      heart: "Assamese Oud, Damask Rose",
      base: "Golden Amber, Labdanum, Incense",
    },
    featured: true,
    bestseller: true,
  },
  {
    id: "velvet-noir",
    slug: "velvet-noir",
    name: "Velvet Noir",
    collectionLabel: "Oud Series",
    category: "oud-series",
    family: "oriental",
    familyLabel: "Oud & Amber",
    audience: "unisex",
    shortNotes: "Saffron, Black Rose, Smoked Oud",
    description:
      "An opulent chiaroscuro of dark Damask rose petals drenched in spiced saffron and smoky oud wood, softened by a velvet ambergris dry-down.",
    batchNumber: "Handcrafted Batch #209",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-09.jpg",
    gallery: ["/images/perfume-09.jpg", "/images/perfume-11.jpg"],
    sizes: [
      { label: "50ml", price: 6500 },
      { label: "100ml", price: 8900 },
    ],
    notes: {
      top: "Saffron, Pink Peppercorn",
      heart: "Black Rose, Incense",
      base: "Smoked Oud, Ambergris",
    },
    bestseller: true,
  },
  {
    id: "jasmine-imperial",
    slug: "jasmine-imperial",
    name: "Jasmine Impérial",
    collectionLabel: "Floral Absolutes",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolute",
    audience: "women",
    shortNotes: "Sambac Jasmine, Tuberose, White Musk",
    description:
      "Harvested before sunrise in Madurai, luminous Sambac jasmine meets creamy tuberose and a whisper of clean white musk.",
    batchNumber: "Handcrafted Batch #114",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-07.jpg",
    gallery: ["/images/perfume-07.jpg", "/images/perfume-12.jpg"],
    sizes: [
      { label: "50ml", price: 5400 },
      { label: "100ml", price: 7500 },
    ],
    notes: {
      top: "Mandarin Blossom, Green Pear",
      heart: "Sambac Jasmine, Tuberose",
      base: "White Musk, Cashmere Wood",
    },
    bestseller: true,
  },
  {
    id: "bergamot-solstice",
    slug: "bergamot-solstice",
    name: "Bergamot Solstice",
    collectionLabel: "Private Blend",
    category: "eau",
    family: "fresh",
    familyLabel: "Citrus Woody",
    audience: "unisex",
    shortNotes: "Calabrian Bergamot, Pink Pepper, Vetiver",
    description:
      "Sun-drenched Calabrian bergamot rind crushed with sparkling pink peppercorn and anchored by earthy Haitian vetiver.",
    batchNumber: "Handcrafted Batch #508",
    concentration: "Eau de Parfum",
    image: "/images/perfume-02.jpg",
    gallery: ["/images/perfume-02.jpg", "/images/perfume-01.jpg"],
    sizes: [
      { label: "50ml", price: 4800 },
      { label: "100ml", price: 6800 },
    ],
    notes: {
      top: "Calabrian Bergamot, Neroli",
      heart: "Pink Pepper, Petitgrain",
      base: "Haitian Vetiver, White Cedar",
    },
    bestseller: true,
    isNew: true,
  },
  {
    id: "rose-imperiale",
    slug: "rose-imperiale",
    name: "Rose Impériale",
    collectionLabel: "Extrait de Parfum",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolutes",
    audience: "women",
    shortNotes: "Centifolia Rose, Violet Leaf, White Musk",
    description:
      "Centifolia roses hand-picked at dawn in Grasse, layered with dewy violet leaf and a crystalline veil of white musk.",
    batchNumber: "Handcrafted Batch #241",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-12.jpg",
    gallery: ["/images/perfume-12.jpg", "/images/perfume-11.jpg"],
    sizes: [
      { label: "50ml", price: 10200 },
      { label: "100ml", price: 14200 },
    ],
    notes: {
      top: "Black Currant, Dewy Violet Leaf",
      heart: "Centifolia Rose, Peony",
      base: "White Musk, Orris Butter",
    },
    bestseller: true,
  },
  {
    id: "cedrat-eclat",
    slug: "cedrat-eclat",
    name: "Cédrat Éclat",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "fresh",
    familyLabel: "Fresh & Citrus",
    audience: "unisex",
    shortNotes: "Calabrian Bergamot, Iced Verbena, Cedarwood",
    description:
      "Sparkling Calabrian bergamot and crushed lemon verbena over crisp Atlas cedarwood for an effortless daytime signature.",
    batchNumber: "Handcrafted Batch #192",
    concentration: "Eau de Parfum",
    image: "/images/perfume-03.jpg",
    gallery: ["/images/perfume-03.jpg", "/images/perfume-01.jpg"],
    sizes: [
      { label: "50ml", price: 7800 },
      { label: "100ml", price: 9800 },
    ],
    notes: {
      top: "Citron, Calabrian Bergamot",
      heart: "Iced Verbena, White Tea",
      base: "Atlas Cedarwood, Ambrette",
    },
    isNew: true,
  },
  {
    id: "cafe-nocturne",
    slug: "cafe-nocturne",
    name: "Café Nocturne",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "oriental",
    familyLabel: "Oriental & Amber",
    audience: "men",
    shortNotes: "Roasted Coffee, Tonka Bean, Bourbon Vanilla",
    description:
      "Dark roast Ethiopian coffee absolute laced with roasted tonka bean, cacao nibs, and warm Madagascar bourbon vanilla.",
    batchNumber: "Handcrafted Batch #305",
    concentration: "Eau de Parfum",
    image: "/images/perfume-06.jpg",
    gallery: ["/images/perfume-06.jpg", "/images/perfume-05.jpg"],
    sizes: [
      { label: "50ml", price: 8200 },
      { label: "100ml", price: 11400 },
    ],
    notes: {
      top: "Dark Roast Coffee, Cardamom",
      heart: "Cocoa Nib, Roasted Tonka",
      base: "Bourbon Vanilla, Benzoin",
    },
  },
  {
    id: "figuier-sauvage",
    slug: "figuier-sauvage",
    name: "Figuier Sauvage",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "woody",
    familyLabel: "Woody & Earthy",
    audience: "unisex",
    shortNotes: "Green Fig Leaf, Milky Fig, Cypress Wood",
    description:
      "Crushed green fig leaves and sun-warmed fig sap balanced with Mediterranean cypress wood and dry cedar.",
    batchNumber: "Handcrafted Batch #177",
    concentration: "Eau de Parfum",
    image: "/images/perfume-04.jpg",
    gallery: ["/images/perfume-04.jpg", "/images/perfume-05.jpg"],
    sizes: [
      { label: "50ml", price: 7400 },
      { label: "100ml", price: 10200 },
    ],
    notes: {
      top: "Green Fig Leaf, Galbanum",
      heart: "Milky Fig Fruit, Coconut Milk",
      base: "Cypress Wood, White Cedar",
    },
  },
  {
    id: "tobacco-monarch",
    slug: "tobacco-monarch",
    name: "Tobacco Monarch",
    collectionLabel: "Private Blend",
    category: "private-blend",
    family: "oriental",
    familyLabel: "Leather & Tobacco",
    audience: "men",
    shortNotes: "Tobacco Leaf, Wild Honey, Aged Cognac",
    description:
      "Warm Cuban tobacco leaves steeped in aged cognac, spiced clove, and dark wildflower honey for commanding evening presence.",
    batchNumber: "Handcrafted Batch #411",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-08.jpg",
    gallery: ["/images/perfume-08.jpg", "/images/perfume-05.jpg"],
    sizes: [
      { label: "50ml", price: 8200 },
      { label: "100ml", price: 11000 },
    ],
    notes: {
      top: "Aged Cognac, Clove Bud",
      heart: "Tobacco Leaf, Wild Honey",
      base: "Saddle Leather, Vanilla Bean",
    },
    bestseller: true,
  },
  {
    id: "sel-marin",
    slug: "sel-marin",
    name: "Sel Marin",
    collectionLabel: "Eau de Parfum",
    category: "eau",
    family: "fresh",
    familyLabel: "Aquatic Woody",
    audience: "men",
    shortNotes: "Sea Salt, Clary Sage, Driftwood",
    description:
      "Crisp Atlantic sea salt spray and mineral ozone tempered by aromatic clary sage and sun-bleached driftwood.",
    batchNumber: "Handcrafted Batch #154",
    concentration: "Eau de Parfum",
    image: "/images/perfume-01.jpg",
    gallery: ["/images/perfume-01.jpg", "/images/perfume-02.jpg"],
    sizes: [
      { label: "50ml", price: 6200 },
      { label: "100ml", price: 8900 },
    ],
    notes: {
      top: "Sea Salt, Sicilian Lemon",
      heart: "Clary Sage, Mineral Accord",
      base: "Driftwood, White Musk",
    },
  },
  {
    id: "iris-noir",
    slug: "iris-noir",
    name: "Iris Noir",
    collectionLabel: "Extrait de Parfum",
    category: "extrait",
    family: "floral",
    familyLabel: "Floral Absolutes",
    audience: "women",
    shortNotes: "Florentine Iris, Orris Root, Ambrette",
    description:
      "Aged Florentine iris pallida root butter layered with velvety skin musk and warm ambrette seed for understated opulence.",
    batchNumber: "Handcrafted Batch #389",
    concentration: "Extrait de Parfum",
    image: "/images/perfume-11.jpg",
    gallery: ["/images/perfume-11.jpg", "/images/perfume-09.jpg"],
    sizes: [
      { label: "50ml", price: 12900 },
      { label: "100ml", price: 16900 },
    ],
    notes: {
      top: "Angelica Seed, Bergamot",
      heart: "Florentine Iris, Violet",
      base: "Ambrette Seed, Velvety Musk",
    },
    isNew: true,
  },
  {
    id: "signature-duo-combo",
    slug: "signature-duo-combo",
    name: "Signature Duo Combo",
    collectionLabel: "Perfume Combos",
    category: "combos",
    family: "woody",
    familyLabel: "Combo Set (2 × 50ml)",
    audience: "unisex",
    shortNotes: "Santal Noir Absolu + Cédrat Éclat (2 × 50ml)",
    description:
      "A sample pairing combining warm sandalwood depth with crisp citrus brightness — designed to demonstrate bundle merchandising for Perfume Palette.",
    batchNumber: "Sample Combo #01",
    concentration: "Duo Gift Set",
    image: "/images/perfume-06.jpg",
    gallery: ["/images/perfume-06.jpg", "/images/perfume-04.jpg"],
    sizes: [
      { label: "50ml", price: 12900, compareAtPrice: 16300 },
      { label: "100ml", price: 18900, compareAtPrice: 22300 },
    ],
    notes: {
      top: "Calabrian Bergamot, Cardamom",
      heart: "Mysore Sandalwood, Verbena",
      base: "Cedarwood, Amber",
    },
    isNew: true,
  },
  {
    id: "atelier-discovery-set",
    slug: "atelier-discovery-set",
    name: "Atelier Discovery Set",
    collectionLabel: "Perfume Combos",
    category: "combos",
    family: "oriental",
    familyLabel: "Discovery Set (4 × 10ml)",
    audience: "unisex",
    shortNotes: "4 Curated Travel Vials (4 × 10ml)",
    description:
      "Four sample travel vials curated across woody, floral, citrus, and amber families so clients can explore multiple fragrance directions before choosing a full bottle.",
    batchNumber: "Sample Discovery #02",
    concentration: "Discovery Box",
    image: "/images/perfume-10.jpg",
    gallery: ["/images/perfume-10.jpg", "/images/perfume-12.jpg"],
    sizes: [
      { label: "50ml", price: 3400, compareAtPrice: 4200 },
      { label: "100ml", price: 5900, compareAtPrice: 7200 },
    ],
    notes: {
      top: "Bergamot, Saffron, Sea Salt",
      heart: "Damask Rose, Mysore Santal",
      base: "Amber, Vetiver, White Musk",
    },
    isNew: true,
  },
];

export const DISCOVERY_SAMPLES = [
  "Santal Noir Absolu (2ml)",
  "Oud Impérial Extrait (2ml)",
  "Rose Impériale (2ml)",
  "Cédrat Éclat (2ml)",
  "Bourbon Vanille (2ml)",
  "Iris Noir (2ml)",
];

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
