import { CategoryItem, FeaturedCollection } from "@/types";
import { STITCH_IMAGES } from "./images";

export const CATEGORIES: CategoryItem[] = [
  {
    slug: "earrings",
    name: "Earrings",
    image: STITCH_IMAGES.floralStudEarrings,
    alt: "925 Silver Earrings",
    row: 1,
  },
  {
    slug: "rings",
    name: "Rings",
    image: STITCH_IMAGES.solitaireRing,
    alt: "925 Silver Rings",
    row: 1,
  },
  {
    slug: "necklaces",
    name: "Necklaces",
    image: STITCH_IMAGES.heartPendant,
    alt: "925 Silver Necklaces",
    row: 1,
  },
  {
    slug: "bracelets",
    name: "Bracelets",
    image: STITCH_IMAGES.silverBracelet,
    alt: "925 Silver Bracelets",
    row: 1,
  },
  {
    slug: "anklets",
    name: "Anklets",
    image: STITCH_IMAGES.silverAnklets,
    alt: "925 Silver Anklets",
    row: 2,
  },
  {
    slug: "men",
    name: "Men's Jewellery",
    image: STITCH_IMAGES.mensJewellery,
    alt: "Men's 925 Silver Jewellery",
    row: 2,
  },
  {
    slug: "kids",
    name: "Kids Jewellery",
    image: STITCH_IMAGES.kidsJewellery,
    alt: "Kids 925 Silver Jewellery",
    row: 2,
  },
];

export const FEATURED_COLLECTIONS: FeaturedCollection[] = [
  {
    slug: "everyday-elegance",
    title: "Everyday Elegance",
    description: "Light, refined 925 silver silhouettes designed for effortless daily wear.",
    image: STITCH_IMAGES.everydayElegance,
    alt: "Everyday Elegance Collection",
  },
  {
    slug: "timeless-classics",
    title: "Timeless Classics",
    description: "Enduring solitaires and heirloom-inspired forms in hallmarked silver.",
    image: STITCH_IMAGES.solitaireRing,
    alt: "Timeless Classics Collection",
  },
  {
    slug: "statement-silver",
    title: "Statement Silver",
    description: "Sculpted proportions and luminous finishes crafted for evening occasions.",
    image: STITCH_IMAGES.statementSilver,
    alt: "Statement Silver Collection",
  },
  {
    slug: "modern-essentials",
    title: "Modern Essentials",
    description: "Clean architectural lines made for effortless layering and gifting.",
    image: STITCH_IMAGES.minimalistNecklace,
    alt: "Modern Essentials Collection",
  },
];
