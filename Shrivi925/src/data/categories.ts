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

// 14 Squircle Category Stories (Inspired by GIVA)
export const CATEGORY_STORIES = [
  {
    id: "bestsellers",
    name: "Bestsellers",
    href: "/collections?sort=bestsellers",
    image: STITCH_IMAGES.catBestsellers,
    badge: "HOT",
  },
  {
    id: "new-launch",
    name: "New Launch",
    href: "/collections?sort=newest",
    image: STITCH_IMAGES.catNewLaunch,
    badge: "NEW",
  },
  {
    id: "rings",
    name: "Rings",
    href: "/collections?category=rings",
    image: STITCH_IMAGES.catRings,
  },
  {
    id: "bracelets",
    name: "Bracelets",
    href: "/collections?category=bracelets",
    image: STITCH_IMAGES.catBracelets,
  },
  {
    id: "pendants",
    name: "Pendants",
    href: "/collections?category=necklaces",
    image: STITCH_IMAGES.catPendants,
  },
  {
    id: "earrings",
    name: "Earrings",
    href: "/collections?category=earrings",
    image: STITCH_IMAGES.catEarrings,
  },
  {
    id: "men",
    name: "Men In Silver",
    href: "/collections?category=men",
    image: STITCH_IMAGES.catMenInSilver,
  },
  {
    id: "anklets",
    name: "Anklets",
    href: "/collections?category=anklets",
    image: STITCH_IMAGES.catAnklets,
  },
  {
    id: "chains",
    name: "Silver Chains",
    href: "/collections?category=necklaces",
    image: STITCH_IMAGES.catSilverChains,
  },
  {
    id: "sets",
    name: "Sets",
    href: "/collections?collection=timeless-classics",
    image: STITCH_IMAGES.catSets,
  },
  {
    id: "mangalsutras",
    name: "Mangalsutras",
    href: "/collections?collection=timeless-classics",
    image: STITCH_IMAGES.catMangalsutras,
  },
  {
    id: "nose-pins",
    name: "Nose Pins",
    href: "/collections?category=earrings",
    image: STITCH_IMAGES.catNosePins,
  },
  {
    id: "toe-rings",
    name: "Toe Rings",
    href: "/collections?category=anklets",
    image: STITCH_IMAGES.catToeRings,
  },
  {
    id: "kids",
    name: "Kids Collection",
    href: "/collections?category=kids",
    image: STITCH_IMAGES.catKidsCollection,
  },
];

// Dual Banners for "Shop by Bond" (Gifts for Him & Gifts for Her)
export const SHOP_BY_BOND_ARCHES = [
  {
    id: "him",
    title: "Gifts For Him",
    subtitle: "Chains, Cuffs & Rings in 925 Silver",
    image: STITCH_IMAGES.bondHimArch,
    href: "/collections/gifts-for-him",
    cta: "Explore For Him",
  },
  {
    id: "her",
    title: "Gifts For Her",
    subtitle: "Solitaires, Drops & Delicate Chains",
    image: STITCH_IMAGES.bondHerArch,
    href: "/collections/gifts-for-her",
    cta: "Explore For Her",
  },
];

// Persona Avatars for "Shop by Bond"
export const SHOP_BY_BOND_AVATARS = [
  {
    name: "For Wife",
    image: STITCH_IMAGES.bondWife,
    href: "/collections?occasion=Wedding",
  },
  {
    name: "For Mother",
    image: STITCH_IMAGES.bondMother,
    href: "/collections?occasion=Gifting",
  },
  {
    name: "For Sister",
    image: STITCH_IMAGES.bondSister,
    href: "/collections?occasion=Gifts+for+Her",
  },
  {
    name: "For Girlfriend",
    image: STITCH_IMAGES.bondGirlfriend,
    href: "/collections?occasion=Gifts+for+Her",
  },
  {
    name: "For Husband",
    image: STITCH_IMAGES.bondHusband,
    href: "/collections?category=men",
  },
  {
    name: "For Brother",
    image: STITCH_IMAGES.bondBrother,
    href: "/collections?category=men",
  },
];

// 3 Gifting Cards (Under ₹1,499 / Under ₹1,999 / Premium Gifts)
// 3 Price Tiers for "Gifting Made Easy"
export const PRICE_TIERS_GIVA = [
  {
    id: "under-1499",
    amount: "₹1,499",
    label: "Under ₹1,499",
    tagline: "Everyday Silver Sparkle",
    subtitle: "Everyday studs, delicate chains, and charms crafted in pure 925 silver.",
    href: "/collections?price=under-1499",
    cta: "Explore Gifts",
    badge: null,
    image: STITCH_IMAGES.giftTierUnder1499,
    cardBg: "from-[#4A1026] via-[#3B0A1C] to-[#2B0815]",
    borderColor: "border-[#C6A66B]/40 hover:border-[#C6A66B]",
    textColor: "text-[#F8F5EF]",
    taglineColor: "text-[#C6A66B]",
    btnClass: "text-[#C6A66B] group-hover:text-[#F8F5EF]",
    btnCircle: "bg-[#C6A66B]/20 text-[#C6A66B] group-hover:bg-[#C6A66B] group-hover:text-[#430F22]",
  },
  {
    id: "under-1999",
    amount: "₹1,999",
    label: "Under ₹1,999",
    tagline: "Signature Solitaires & Drops",
    subtitle: "Brilliant-cut zircon solitaires, drop earrings, and statement rings.",
    href: "/collections?price=under-1999",
    cta: "Explore Gifts",
    badge: "Most Loved",
    image: STITCH_IMAGES.giftTierUnder1999,
    cardBg: "from-[#5C142E] via-[#481023] to-[#350819]",
    borderColor: "border-[#C6A66B]/60 hover:border-[#C6A66B]",
    textColor: "text-[#F8F5EF]",
    taglineColor: "text-[#C6A66B]",
    btnClass: "text-[#C6A66B] group-hover:text-[#F8F5EF]",
    btnCircle: "bg-[#C6A66B]/20 text-[#C6A66B] group-hover:bg-[#C6A66B] group-hover:text-[#430F22]",
  },
  {
    id: "premium-gifts",
    amount: "Premium",
    label: "Premium Gifts",
    tagline: "Luxury Gift Boxes",
    subtitle: "Heirloom sets and curated keepsakes packaged in velvet gift boxes.",
    href: "/gifting",
    cta: "Explore Gifts",
    badge: "Luxury",
    image: STITCH_IMAGES.giftTierPremium,
    cardBg: "from-[#FAF7F2] via-[#F4EDE2] to-[#E8DCCB]",
    borderColor: "border-[#C6A66B] hover:border-[#8C6B32]",
    textColor: "text-[#430F22]",
    taglineColor: "text-[#8C6B32]",
    btnClass: "text-[#430F22] group-hover:text-black",
    btnCircle: "bg-[#430F22]/10 text-[#430F22] group-hover:bg-[#430F22] group-hover:text-[#F8F5EF]",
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
    description: "Enduring solitaires and heirloom-inspired forms in 925 silver.",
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

// The World of SHRIVI (2x5 Curated Moodboard Showcase - 10 Collections)
export const THE_WORLD_OF_SHRIVI = [
  // Row 1 (5 Cards)
  {
    title: "Minimalist Staples",
    subtitle: "Featherlight 925 silver for workdays",
    image: "/images/sections/minimalist-staples.png",
    href: "/collections?collection=everyday-elegance",
  },
  {
    title: "Royal Solitaires",
    subtitle: "AAA+ grade zircon set in hallmarked silver",
    image: "/images/sections/royal-solitaires.png",
    href: "/collections?category=rings",
  },
  {
    title: "Evening Radiance",
    subtitle: "Statement drops and glamorous hoops",
    image: "/images/sections/evening-radiance.png",
    href: "/collections?collection=statement-silver",
  },
  {
    title: "Evil Eye & Spiritual",
    subtitle: "Protected in sacred 925 silver",
    image: "/images/sections/evil-eye-spiritual.png",
    href: "/collections?category=anklets",
  },
  {
    title: "Luxe Bracelets",
    subtitle: "Precision-crafted tennis links and cuffs",
    image: "/images/sections/luxe-bracelets.png",
    href: "/collections?category=bracelets",
  },

  // Row 2 (5 Cards)
  {
    title: "Modern Mangalsutras",
    subtitle: "Graceful sacred motifs for daily grace",
    image: "/images/sections/modern-mangalsutras.png",
    href: "/collections?collection=timeless-classics",
  },
  {
    title: "Men In Silver",
    subtitle: "Brushed cuffs, cuban chains & masculine bands",
    image: "/images/sections/silver-for-him.png",
    href: "/collections?category=men",
  },
  {
    title: "Delicate Anklets",
    subtitle: "Softly jingling links & evil eye charms",
    image: STITCH_IMAGES.catAnklets,
    href: "/collections?category=anklets",
  },
  {
    title: "Art of Gifting",
    subtitle: "Signature deep burgundy velvet gift boxes",
    image: "/images/sections/the-art-of-gifting.png",
    href: "/gifting",
  },
  {
    title: "Celestial Pendants",
    subtitle: "Sculpted sterling medallions & gemstone drops",
    image: "/images/demo/cat-pendants.jpg",
    href: "/collections?category=necklaces",
  },
];

export const CURATED_COLLECTIONS = [
  {
    title: "Everyday Essentials",
    subtitle: "Featherlight 925 silver staples",
    image: STITCH_IMAGES.everydayElegance,
    href: "/collections?collection=everyday-elegance",
  },
  {
    title: "Office Wear",
    subtitle: "Understated polish for workdays",
    image: STITCH_IMAGES.floralStudEarrings,
    href: "/collections?occasion=Office",
  },
  {
    title: "Party Wear",
    subtitle: "Luminous evening silhouettes",
    image: STITCH_IMAGES.statementSilver,
    href: "/collections?occasion=Party",
  },
  {
    title: "Minimal Silver",
    subtitle: "Clean architectural lines",
    image: STITCH_IMAGES.solitaireRing,
    href: "/collections?colour=Silver",
  },
  {
    title: "Statement Jewellery",
    subtitle: "Bold heirloom-inspired sets",
    image: STITCH_IMAGES.heartPendant,
    href: "/collections?collection=statement-silver",
  },
  {
    title: "Gift Collection",
    subtitle: "Signature burgundy keepsake boxes",
    image: STITCH_IMAGES.giftingBox,
    href: "/gifting",
  },
];

export const PRICE_TIERS = [
  {
    id: "affordable-gifting",
    label: "Affordable Gifting",
    sublabel: "Thoughtful 925 silver keepsakes",
    href: "/gifting",
    accent: "bg-surface-container-low border-outline",
  },
  {
    id: "under-1499",
    label: "Under ₹1,499",
    sublabel: "Everyday silver sparkle",
    href: "/collections?price=under-1499",
    accent: "bg-surface-container border-outline",
  },
  {
    id: "under-1999",
    label: "Under ₹1,999",
    sublabel: "Signature solitaires & drops",
    href: "/collections?price=under-1999",
    accent: "bg-surface-container border-outline",
  },
  {
    id: "premium-gifts",
    label: "Premium Gifts",
    sublabel: "Curated statement boxes",
    href: "/collections?price=premium",
    accent: "bg-deep-burgundy text-on-primary border-deep-burgundy",
  },
];

// Metal Purity Swatches (Inspired by GIVA's "Shop by Colour")
export const SHOP_BY_COLOUR = [
  {
    label: "Pure 925 Silver",
    subtitle: "Luminous classic finish",
    image: STITCH_IMAGES.colorPureSilver,
    href: "/collections?colour=Silver",
    colorHex: "#E5E7EB",
  },
  {
    label: "Gold Plated",
    subtitle: "Regal warm golden glow",
    image: STITCH_IMAGES.colorGoldPlated,
    href: "/collections?colour=Gold+Plated",
    colorHex: "#E8C872",
  },
  {
    label: "Rose Gold Plated",
    subtitle: "Warm blush romantic sheen",
    image: STITCH_IMAGES.colorRoseGold,
    href: "/collections?colour=Rose+Gold",
    colorHex: "#F3C5BA",
  },
  {
    label: "Oxidised Silver",
    subtitle: "Artisanal bohemian depth",
    image: STITCH_IMAGES.colorOxidisedSilver,
    href: "/collections?colour=Oxidised",
    colorHex: "#6B7280",
  },
];

export const SHOP_BY_OCCASION = [
  {
    label: "Everyday",
    subtitle: "Effortless daily shine",
    image: STITCH_IMAGES.contemporaryHoops,
    href: "/collections?occasion=Everyday",
  },
  {
    label: "Office",
    subtitle: "Refined workwear accents",
    image: STITCH_IMAGES.minimalistNecklace,
    href: "/collections?occasion=Office",
  },
  {
    label: "Festive",
    subtitle: "Celebratory 925 silver",
    image: STITCH_IMAGES.heroPortrait,
    href: "/collections?occasion=Festive",
  },
  {
    label: "Party",
    subtitle: "Sculpted evening glow",
    image: STITCH_IMAGES.statementSilver,
    href: "/collections?occasion=Party",
  },
  {
    label: "Wedding",
    subtitle: "Heirloom-inspired grace",
    image: STITCH_IMAGES.heartPendant,
    href: "/collections?occasion=Wedding",
  },
  {
    label: "Gifting",
    subtitle: "Moments worth keeping",
    image: STITCH_IMAGES.giftingBox,
    href: "/gifting",
  },
];

// Customer Testimonials & Reviews
export const CUSTOMER_REVIEWS = [
  {
    id: 1,
    name: "Ananya Sharma",
    city: "Mumbai",
    rating: 5,
    title: "Absolutely stunning 925 silver shine!",
    text: "The Classic Solitaire ring exceeded all my expectations. The packaging with the deep burgundy box made unboxing feel like buying a luxury heritage piece. Hallmark verified!",
    verified: true,
    product: "Classic Solitaire Silver Ring",
    date: "12 Nov 2026",
  },
  {
    id: 2,
    name: "Rohan Varma",
    city: "Bangalore",
    rating: 5,
    title: "Perfect anniversary gift for my wife",
    text: "Ordered the Elegant Heart Pendant with 2-day delivery. My wife fell in love with the dainty finish and sparkle. Authentic 925 hallmark certificate enclosed inside.",
    verified: true,
    product: "Elegant Heart Pendant",
    date: "18 Nov 2026",
  },
  {
    id: 3,
    name: "Pooja Mehta",
    city: "New Delhi",
    rating: 5,
    title: "Lightweight, doesn't tarnish, premium finish",
    text: "I wear the floral studs to my clinic daily. Zero irritation on sensitive skin, and the rhodium polish has stayed spotless for over 4 months now. Highly recommended!",
    verified: true,
    product: "Silver Floral Stud Earrings",
    date: "23 Nov 2026",
  },
];

// SHRIVI Wedding Season Campaign Categories (Mobile-Exclusive Edit)
export const WEDDING_CATEGORIES = [
  {
    id: "haldi",
    title: "Haldi",
    subtitle: "Golden Glow",
    href: "/collections/wedding/haldi",
    image: STITCH_IMAGES.weddingHaldi,
    description: "Luminous gold-plated & solitaire accents to celebrate auspicious beginnings.",
  },
  {
    id: "sangeet",
    title: "Sangeet",
    subtitle: "Glitter & Shine",
    href: "/collections/wedding/sangeet",
    image: STITCH_IMAGES.weddingSangeet,
    description: "High-sparkle cocktail rings, hoops, and statement pieces for dancing the night away.",
  },
  {
    id: "mehndi",
    title: "Mehndi",
    subtitle: "Floral Grace",
    href: "/collections/wedding/mehndi",
    image: STITCH_IMAGES.weddingMehndi,
    description: "Delicate floral studs, lotus motifs, and payal anklets complementing henna hands.",
  },
  {
    id: "gifts-for-bride",
    title: "Gifts for Bride",
    subtitle: "Bridal Heirlooms",
    href: "/collections/wedding/gifts-for-bride",
    image: STITCH_IMAGES.weddingBride,
    description: "Pure 925 sterling silver bridal necklaces, sparkling solitaires, and keepsake sets.",
  },
  {
    id: "gifts-for-groom",
    title: "Gifts for Groom",
    subtitle: "Regal Distinction",
    href: "/collections/wedding/gifts-for-groom",
    image: STITCH_IMAGES.weddingGroom,
    description: "Solid silver signet rings, bold Cuban link chains, and modern architectural cuffs.",
  },
  {
    id: "couple-gifts",
    title: "Couple Gifts",
    subtitle: "Forever Bond",
    href: "/collections/wedding/couple-gifts",
    image: STITCH_IMAGES.weddingCouple,
    description: "Matching his-and-hers couple bands and coordinated wedding celebration keepsakes.",
  },
];

// Wedding Gifts Promotional Cards (Phase 6)
export const WEDDING_GIFTS_COLLECTION = [
  {
    id: "gifts-for-her",
    title: "Gifts for Her",
    tagline: "Solitaires, Drops & Chains",
    href: "/collections/gifts-for-her",
    image: STITCH_IMAGES.weddingBride,
    cta: "Shop for Her",
    bgGradient: "from-[#430F22] to-[#601732]",
  },
  {
    id: "gifts-for-him",
    title: "Gifts for Him",
    tagline: "Chains, Cuffs & Signets",
    href: "/collections/gifts-for-him",
    image: STITCH_IMAGES.weddingGroom,
    cta: "Shop for Him",
    bgGradient: "from-[#292522] to-[#430F22]",
  },
  {
    id: "couple-gifts",
    title: "Couple Gifts",
    tagline: "Matching Sets & Keepsakes",
    href: "/collections/wedding/couple-gifts",
    image: STITCH_IMAGES.weddingCouple,
    cta: "Shop Couple",
    bgGradient: "from-[#430F22] via-[#5C142E] to-[#2B0815]",
  },
];
