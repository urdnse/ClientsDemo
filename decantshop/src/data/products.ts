export type DecantSizeLabel = "3ml" | "5ml" | "10ml" | "20ml";

export const DECANT_SIZES: DecantSizeLabel[] = ["3ml", "5ml", "10ml", "20ml"];

export type FragranceFamily = "woody" | "floral" | "oriental" | "fresh";

export type DecantCategory =
  | "niche-decants"
  | "designer-decants"
  | "oud-resins"
  | "discovery-sets";

export type Audience = "men" | "women" | "unisex";

export interface DecantVariant {
  label: DecantSizeLabel;
  price: number;
  spraysApprox: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  collectionLabel: string;
  category: DecantCategory;
  family: FragranceFamily;
  familyLabel: string;
  audience: Audience;
  shortNotes: string;
  description: string;
  concentration: string;
  vialType: string;
  image: string;
  gallery: string[];
  sizes: DecantVariant[];
  notes: {
    top: string;
    heart: string;
    base: string;
  };
  featured?: boolean;
  bestseller?: boolean;
  isNew?: boolean;
}

export const BRAND_INFO = {
  name: "Decant Shop",
  instagramHandle: "@decantshop.in",
  instagramUrl: "https://instagram.com/decantshop.in",
  location: "Hyderabad, India",
  shipping: "Pan-India Shipping",
  businessModel: "Individual Retail Sales",
};

export const BRAND_ASSETS = {
  heroMain: "/images/decant-hero.jpg",
  heroWoody: "/images/decant-woody.jpg",
  heroFloral: "/images/decant-floral.jpg",
  categoryMen: "/images/perfume-01.jpg",
  categoryWomen: "/images/perfume-09.jpg",
  categoryUnisex: "/images/perfume-04.jpg",
  categoryDiscovery: "/images/decant-hero.jpg",
  bannerEditorial: "/images/decant-woody.jpg",
};

export const PRODUCTS: Product[] = [
  {
    id: "santal-noir-decant",
    slug: "santal-noir-decant",
    name: "Santal Noir Absolu (Decant)",
    collectionLabel: "Niche Decants",
    category: "niche-decants",
    family: "woody",
    familyLabel: "Woody & Earthy",
    audience: "unisex",
    shortNotes: "Cardamom, Mysore Sandalwood, Smoked Leather",
    description:
      "Sample decant presentation of a smoky sandalwood and cardamom composition, hand-decanted into labelled glass atomizer vials in 3ml, 5ml, 10ml, and 20ml retail sizes.",
    concentration: "Extrait de Parfum Decant",
    vialType: "Refillable Glass Atomizer",
    image: "/images/decant-woody.jpg",
    gallery: [
      "/images/decant-woody.jpg",
      "/images/decant-hero.jpg",
      "/images/perfume-05.jpg",
      "/images/perfume-04.jpg",
    ],
    sizes: [
      { label: "3ml", price: 650, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 1050, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1950, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 3600, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Cardamom, Bergamot",
      heart: "Mysore Sandalwood, Iris, Violet",
      base: "Amber, Cedarwood, Leather",
    },
    featured: true,
    bestseller: true,
  },
  {
    id: "oud-imperial-decant",
    slug: "oud-imperial-decant",
    name: "Oud Impérial Extrait (Decant)",
    collectionLabel: "Oud & Resins",
    category: "oud-resins",
    family: "oriental",
    familyLabel: "Oriental & Amber",
    audience: "men",
    shortNotes: "Assamese Oud, Saffron, Golden Amber",
    description:
      "Rich resinous oud and Kashmiri saffron presented in precision glass travel atomizers for sampling or everyday carry across India.",
    concentration: "Extrait de Parfum Decant",
    vialType: "Smoked Glass Atomizer",
    image: "/images/perfume-08.jpg",
    gallery: ["/images/perfume-08.jpg", "/images/decant-woody.jpg"],
    sizes: [
      { label: "3ml", price: 790, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 1290, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 2390, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 4400, spraysApprox: "~280 sprays" },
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
    id: "rose-imperiale-decant",
    slug: "rose-imperiale-decant",
    name: "Rose Impériale (Decant)",
    collectionLabel: "Niche Decants",
    category: "niche-decants",
    family: "floral",
    familyLabel: "Floral Absolutes",
    audience: "women",
    shortNotes: "Centifolia Rose, Violet Leaf, White Musk",
    description:
      "Luminous rose and soft musk decanted into sleek 3ml, 5ml, 10ml, and 20ml spray vials for effortless purse or travel use.",
    concentration: "Extrait de Parfum Decant",
    vialType: "Clear Glass Atomizer",
    image: "/images/decant-floral.jpg",
    gallery: ["/images/decant-floral.jpg", "/images/perfume-12.jpg"],
    sizes: [
      { label: "3ml", price: 620, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 980, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1850, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 3400, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Black Currant, Violet Leaf",
      heart: "Centifolia Rose, Peony",
      base: "White Musk, Orris Butter",
    },
    bestseller: true,
  },
  {
    id: "ocean-bleu-decant",
    slug: "ocean-bleu-decant",
    name: "Azure Driftwood (Decant)",
    collectionLabel: "Designer Decants",
    category: "designer-decants",
    family: "fresh",
    familyLabel: "Fresh & Aquatic",
    audience: "men",
    shortNotes: "Sea Salt, Calabrian Bergamot, Driftwood",
    description:
      "Crisp aquatic citrus and aromatic sage ideal for warm Indian summers, available in individual retail decant sizes.",
    concentration: "Eau de Parfum Decant",
    vialType: "Clear Glass Atomizer",
    image: "/images/perfume-01.jpg",
    gallery: ["/images/perfume-01.jpg", "/images/perfume-02.jpg"],
    sizes: [
      { label: "3ml", price: 420, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 680, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1250, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 2290, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Sea Salt, Sicilian Lemon",
      heart: "Clary Sage, Mineral Accord",
      base: "Driftwood, White Musk",
    },
    bestseller: true,
  },
  {
    id: "velvet-desert-decant",
    slug: "velvet-desert-decant",
    name: "Fleur Du Soir (Decant)",
    collectionLabel: "Niche Decants",
    category: "niche-decants",
    family: "floral",
    familyLabel: "Floral & Amber",
    audience: "women",
    shortNotes: "Night Jasmine, Saffron, Honeyed Amber",
    description:
      "Warm desert florals and honeyed amber presented in protective glass atomizers for evening sampling.",
    concentration: "Eau de Parfum Decant",
    vialType: "Tinted Glass Atomizer",
    image: "/images/perfume-09.jpg",
    gallery: ["/images/perfume-09.jpg", "/images/decant-floral.jpg"],
    sizes: [
      { label: "3ml", price: 590, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 950, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1750, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 3200, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Saffron, Mandarin",
      heart: "Night-Blooming Jasmine, Rose",
      base: "Honeyed Amber, Sandalwood",
    },
    isNew: true,
  },
  {
    id: "cedrus-botanica-decant",
    slug: "cedrus-botanica-decant",
    name: "Cedrus Botanica (Decant)",
    collectionLabel: "Designer Decants",
    category: "designer-decants",
    family: "woody",
    familyLabel: "Woody & Citrus",
    audience: "unisex",
    shortNotes: "Atlas Cedar, Green Fig, White Tea",
    description:
      "Clean architectural cedarwood and green fig leaf — an effortless unisex daily decant.",
    concentration: "Eau de Parfum Decant",
    vialType: "Clear Glass Atomizer",
    image: "/images/perfume-04.jpg",
    gallery: ["/images/perfume-04.jpg", "/images/decant-hero.jpg"],
    sizes: [
      { label: "3ml", price: 480, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 760, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1390, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 2550, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Green Fig Leaf, Bergamot",
      heart: "White Tea, Cypress",
      base: "Atlas Cedar, Vetiver",
    },
    isNew: true,
  },
  {
    id: "emerald-neroli-decant",
    slug: "emerald-neroli-decant",
    name: "Emerald Neroli (Decant)",
    collectionLabel: "Designer Decants",
    category: "designer-decants",
    family: "fresh",
    familyLabel: "Fresh & Floral",
    audience: "women",
    shortNotes: "Orange Blossom, Petitgrain, White Musk",
    description:
      "Bright neroli petals and crisp citrus rind in convenient 3ml to 20ml retail decant formats.",
    concentration: "Eau de Parfum Decant",
    vialType: "Clear Glass Atomizer",
    image: "/images/perfume-07.jpg",
    gallery: ["/images/perfume-07.jpg", "/images/decant-floral.jpg"],
    sizes: [
      { label: "3ml", price: 450, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 720, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1320, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 2450, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Petitgrain, Bergamot",
      heart: "Orange Blossom, Jasmine",
      base: "White Musk, Cedar",
    },
    isNew: true,
  },
  {
    id: "iris-mist-decant",
    slug: "iris-mist-decant",
    name: "Iris & Orris Velvet (Decant)",
    collectionLabel: "Niche Decants",
    category: "niche-decants",
    family: "floral",
    familyLabel: "Powdery Floral",
    audience: "women",
    shortNotes: "Florentine Iris, Violet, Ambrette",
    description:
      "Delicate powdery iris root layered with clean skin musk for understated daytime wear.",
    concentration: "Eau de Parfum Decant",
    vialType: "Clear Glass Atomizer",
    image: "/images/perfume-11.jpg",
    gallery: ["/images/perfume-11.jpg", "/images/decant-floral.jpg"],
    sizes: [
      { label: "3ml", price: 540, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 860, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 1590, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 2950, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Angelica Seed, Bergamot",
      heart: "Florentine Iris, Violet",
      base: "Ambrette, White Musk",
    },
  },
  {
    id: "amber-saffron-decant",
    slug: "amber-saffron-decant",
    name: "Saffron Elixir (Decant)",
    collectionLabel: "Oud & Resins",
    category: "oud-resins",
    family: "oriental",
    familyLabel: "Spicy Amber",
    audience: "unisex",
    shortNotes: "Red Saffron, Tonka Bean, Warm Benzoin",
    description:
      "Warm spicy saffron and resinous benzoin crafted for festive evenings and cooler nights.",
    concentration: "Extrait de Parfum Decant",
    vialType: "Amber Glass Atomizer",
    image: "/images/perfume-10.jpg",
    gallery: ["/images/perfume-10.jpg", "/images/decant-woody.jpg"],
    sizes: [
      { label: "3ml", price: 690, spraysApprox: "~40 sprays" },
      { label: "5ml", price: 1120, spraysApprox: "~70 sprays" },
      { label: "10ml", price: 2050, spraysApprox: "~140 sprays" },
      { label: "20ml", price: 3800, spraysApprox: "~280 sprays" },
    ],
    notes: {
      top: "Red Saffron, Nutmeg",
      heart: "Tonka Bean, Labdanum",
      base: "Benzoin, Bourbon Vanilla",
    },
  },
  {
    id: "signature-4-vial-set",
    slug: "signature-4-vial-set",
    name: "Decant Discovery Flight (4 Vials)",
    collectionLabel: "Discovery Sets",
    category: "discovery-sets",
    family: "woody",
    familyLabel: "Curated Flight",
    audience: "unisex",
    shortNotes: "4 Individual Decants (Woody, Oud, Floral, Fresh)",
    description:
      "A sample 4-vial discovery flight demonstrating how customers can choose their preferred ml size across four contrasting scent profiles.",
    concentration: "4-Vial Discovery Flight",
    vialType: "Glass Spray Vials",
    image: "/images/decant-hero.jpg",
    gallery: ["/images/decant-hero.jpg", "/images/decant-woody.jpg"],
    sizes: [
      { label: "3ml", price: 1850, spraysApprox: "4 × 3ml vials" },
      { label: "5ml", price: 2950, spraysApprox: "4 × 5ml vials" },
      { label: "10ml", price: 5400, spraysApprox: "4 × 10ml vials" },
      { label: "20ml", price: 9800, spraysApprox: "4 × 20ml vials" },
    ],
    notes: {
      top: "Bergamot, Saffron, Sea Salt",
      heart: "Mysore Sandalwood, Rose, Iris",
      base: "Oud, Amber, Cedarwood",
    },
    isNew: true,
    bestseller: true,
  },
];

export const DISCOVERY_SAMPLES = [
  "Santal Noir Absolu (3ml)",
  "Oud Impérial Extrait (3ml)",
  "Rose Impériale (3ml)",
  "Azure Driftwood (3ml)",
];

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
