export interface ProductItem {
  id: string;
  sku: string;
  title: string;
  collection: string;
  category: string;
  metal: string;
  purity: string;
  weightGrams: number;
  sellingPrice: number;
  compareAtPrice: number;
  costPrice: number;
  stock: number;
  status: "Active" | "Draft" | "Low Stock" | "Archived";
  image: string;
  hallmarked: boolean;
  salesCount: number;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  date: string;
  patronName: string;
  patronEmail: string;
  patronPhone: string;
  city: string;
  tier: "Patron Tier I" | "Royal Guild VIP" | "Silver Connoisseur";
  pieceDetails: string;
  quantity: number;
  value: number;
  paymentMethod: "Razorpay" | "UPI AutoPay" | "NetBanking" | "COD Pre-Verified";
  paymentStatus: "Captured" | "Settled" | "Pending";
  fulfillmentStatus: "Processing" | "Quality Check" | "Dispatched" | "Delivered" | "Vault Hold";
  trackingAwb?: string;
  courier?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  piecesCount: number;
  revenue: number;
  growth: string;
  status: "Active" | "Featured" | "Seasonal";
  image: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  metalPurity: string;
  grossWeightGrams: number;
  silverWeightGrams: number;
  inStock: number;
  reserved: number;
  available: number;
  reorderPoint: number;
  vaultLocation: string;
  status: "Optimal" | "Low Stock" | "Critical";
}

export interface PatronItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  tier: "Royal Guild VIP" | "Platinum Patron" | "Silver Connoisseur" | "Patron Tier I";
  totalSpent: number;
  ordersCount: number;
  lastPurchaseDate: string;
  joinedDate: string;
  status: "Active" | "Dormant";
  avatar: string;
}

export interface PaymentItem {
  id: string;
  transactionId: string;
  orderNumber: string;
  date: string;
  patronName: string;
  method: "Razorpay" | "UPI Direct" | "HDFC NetBanking" | "ICICI Credit Card";
  grossAmount: number;
  gatewayFee: number;
  netSettlement: number;
  settlementStatus: "Settled to Bank" | "Pending T+1" | "Settling";
  status: "Success" | "Processing" | "Refunded";
}

export interface CouponItem {
  id: string;
  code: string;
  title: string;
  discountType: "Percentage" | "Flat";
  discountValue: number;
  minOrderValue: number;
  usageCount: number;
  usageLimit: number;
  expiresAt: string;
  status: "Active" | "Scheduled" | "Expired";
  categoryScope: string;
}

export interface ShippingDispatch {
  id: string;
  awb: string;
  orderNumber: string;
  patronName: string;
  destination: string;
  courier: "Blue Dart Luxury Air" | "Delhivery Express" | "BVC Armoured Logistics";
  insuranceValue: number;
  dispatchDate: string;
  estimatedDelivery: string;
  status: "Manifested" | "In Transit" | "Out for Delivery" | "Delivered";
}

export const MOCK_PRODUCTS: ProductItem[] = [
  {
    id: "prod-1",
    sku: "SHR-SLV-001",
    title: "925 Silver Heart Pendant Necklace",
    collection: "L'Amour Fine Silver",
    category: "Pendants",
    metal: "Pure 925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 4.8,
    sellingPrice: 3450,
    compareAtPrice: 4299,
    costPrice: 1650,
    stock: 24,
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBKvb-P6CgUv-TDvhBmOmcYr-UnLFy7w7nhnbtphbTHxAoxxWCYyR4cgRfvRxfOixkLhmg3yZUGgoQVFQ3RuIsInnfIymZkQBvLe6Vx4m-gVS23PXUFFA6wtAxoZEMcNRK4KriObETkgeK6aC7Q85Kt5W7T3ejx3xLfTXBP85vo8MdWZWwPWuEhwdNUKcVMlRur0O743bN15NnnfjND_5XmyIaLzNRA4xUL61gBf8Q",
    hallmarked: true,
    salesCount: 84,
  },
  {
    id: "prod-2",
    sku: "SHR-RNG-042",
    title: "Celestial Crescent Moon & Star Ring",
    collection: "Astraea Nocturne",
    category: "Rings",
    metal: "18K Rose Gold Plated on 925 Silver",
    purity: "18K Heavy Vermeil / 925 Core",
    weightGrams: 3.6,
    sellingPrice: 1899,
    compareAtPrice: 3799,
    costPrice: 890,
    stock: 18,
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuA5N7InwTfzCycEvrr0vxClcskmrHoYjPbUlNyGDy9701Fhs0FZfEZH_VZaQcARNEbIOYU9mlXmGEq296Ti0brX8imZsJai6U-UsZb4EeCnHZIyFwEqNhOBKHTnXmSaib64LSj-duqvtiMhKnaT7YGuFmRLtDShCHRf5F5IhVzmjtWQPvq_nXDeODuq-GxHQ5XcVffiyqHdcJJtG6JP9Dcptn4tz2dWqBh3GXiE5nU",
    hallmarked: true,
    salesCount: 142,
  },
  {
    id: "prod-3",
    sku: "SHR-EAR-089",
    title: "Silver Floral Stud Earrings with AAA+ Zircons",
    collection: "Fleur Radiance",
    category: "Earrings",
    metal: "925 Sterling Silver Rhodium Finish",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 2.9,
    sellingPrice: 1499,
    compareAtPrice: 2299,
    costPrice: 680,
    stock: 5,
    status: "Low Stock",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAA9IfzRZOXkl8VjMG8FpyGn-oOBs2gIt_GM0WFgEWaPaHBKpfE67cF15qzZL_Kj9kKNuvwMmvRojq28yFS6AvJzXLcwNx271T63cKRW6nDb9ml-95bYSw22qNRejURgxgMz1NI7nqzPFrsUiL7Ibn64n6xEnxiXg9mFz9pB2z-r-ZlmEbyaD-ukx6ny4q4RN8xcueEJ0A05sxb2_JeFFRP1QuizMAOQcyJGNNsufU",
    hallmarked: true,
    salesCount: 198,
  },
  {
    id: "prod-4",
    sku: "SHR-BRC-112",
    title: "Royal Solitaire Tennis Bracelet in Silver",
    collection: "Imperial Solitaire",
    category: "Bracelets",
    metal: "Pure 925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 9.4,
    sellingPrice: 5890,
    compareAtPrice: 7990,
    costPrice: 2800,
    stock: 12,
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAAS_APHwkiyxdJJ7ZA5Kf1CWGcnbbihVVIV0dnPfO1tMt6LHqrh3pxXWLAkz7YJx2d7kJ6UC-TypUirrrB-rSlUXpFsBfbyd6cjWU7bKsyY0wL95JCSe382cy6TVB5loUQktPAQIADhZWRaZsWmpY46cz1LHxEGTv17r1Yj9-kidqt4wzfxPeRN7aLSF864clxe_1xSlgjw95s1g8jwdFJDNi2oPTN7i2gNU881B0",
    hallmarked: true,
    salesCount: 65,
  },
  {
    id: "prod-5",
    sku: "SHR-NCK-204",
    title: "Grand Festive Emerald & Pearl Collar Choker",
    collection: "Rajputana Heritage",
    category: "Necklaces",
    metal: "18K Gold Plated 925 Silver",
    purity: "BIS Certified Heritage",
    weightGrams: 28.5,
    sellingPrice: 14800,
    compareAtPrice: 18500,
    costPrice: 7200,
    stock: 4,
    status: "Low Stock",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAFGFx1bHAt6e1zKF2YFQc1dhpsJAcnYLbKiAuBbh-QPYybgGnrlBZA-4QHz5Pgr0rpvZG0DFJzmIRBu44Z5sTG-QrqnEQ_nub0-qusmywLFRNVRhWDjV-UxPNuAF2aY99blA1GAS7WGJ1XlGnBMKuob-rq7_ZWTSbhgx8K7nQteVVixOcx2UpfLBuzhiS1CDBrpkqR_jL7bbJgMKXJ_NgvxAHp8RnSLPeg8pB2FOQ",
    hallmarked: true,
    salesCount: 22,
  },
  {
    id: "prod-6",
    sku: "SHR-MEN-015",
    title: "Men's Oxidised Silver Byzantine Chain",
    collection: "Men in Silver",
    category: "Men in Silver",
    metal: "Heavy Oxidised 925 Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 22.0,
    sellingPrice: 7200,
    compareAtPrice: 9400,
    costPrice: 3400,
    stock: 15,
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAHJKp4fiI0XcCEY0SOIYNG8qO0tGJalXGiu9urdEzsj_YUG7hXVvxUSwswLFYpzFiR5zvLA99RN3UyL1RHac4QJYiLXLKZNsHXpZuCHu070sbAkmvXskb1HeTpDvZQN8JfsluPRZS300fLLFtblZZ4weh8ZeeLHZmOs8L9RERL7TWE41fmuQQwAt0TN3fXPJVFuNjCSLtryesn9ZnT_7mLfN-gNx9mhVWGC_JsZfw",
    hallmarked: true,
    salesCount: 47,
  },
  {
    id: "prod-7",
    sku: "SHR-DFT-099",
    title: "Art of Red Ruby Solitaire Drop Earrings",
    collection: "Ruby Romance Draft",
    category: "Earrings",
    metal: "18K Rose Gold Plated",
    purity: "Pending Laser Hallmark Stamp",
    weightGrams: 5.1,
    sellingPrice: 3950,
    compareAtPrice: 5200,
    costPrice: 1800,
    stock: 8,
    status: "Draft",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAIRkQvy7XZXlT-jAld7TiFknSL2GP9GYg7KzQRrPd1e88m_cOX2lFpM5SyqQWMok_OW5Qfi4RG4SiiLia_td6ufWkXiarZWdGYqwA4FKS6__xD47GXut6LJK5MjhKBjfvakYLJOGaPvBxlj0oyEVHRT6Aq0DitqVr8DKpJVEKsnc26Sh60K6cz_pLK6RlLV2dadbPlfDiBwOmdpPP8oCBiB4HzytCwzzUnTZWXDtg",
    hallmarked: false,
    salesCount: 0,
  },
];

export const MOCK_ORDERS: OrderItem[] = [
  {
    id: "ord-1",
    orderNumber: "#SH-9042",
    date: "Today, 11:42 AM",
    patronName: "Aanya Mehta",
    patronEmail: "aanya.mehta@mumbaivip.in",
    patronPhone: "+91 98201 44821",
    city: "Mumbai, Maharashtra",
    tier: "Patron Tier I",
    pieceDetails: "925 Silver Heart Pendant Necklace",
    quantity: 1,
    value: 3450,
    paymentMethod: "Razorpay",
    paymentStatus: "Captured",
    fulfillmentStatus: "Processing",
    trackingAwb: "BD-LUX-849201",
    courier: "Blue Dart Luxury Air",
  },
  {
    id: "ord-2",
    orderNumber: "#SH-9041",
    date: "Today, 10:15 AM",
    patronName: "Vikramaditya Rao",
    patronEmail: "v.rao@bengaluru-capital.com",
    patronPhone: "+91 99002 88310",
    city: "Bengaluru, Karnataka",
    tier: "Royal Guild VIP",
    pieceDetails: "Royal Solitaire Tennis Bracelet in Silver (x2)",
    quantity: 2,
    value: 11780,
    paymentMethod: "Razorpay",
    paymentStatus: "Captured",
    fulfillmentStatus: "Quality Check",
    trackingAwb: "BVC-SEC-992144",
    courier: "BVC Armoured Logistics",
  },
  {
    id: "ord-3",
    orderNumber: "#SH-9040",
    date: "Yesterday, 06:30 PM",
    patronName: "Kavita Singhania",
    patronEmail: "kavita.s@singhania.org",
    patronPhone: "+91 98110 33921",
    city: "New Delhi, Delhi",
    tier: "Royal Guild VIP",
    pieceDetails: "Grand Festive Emerald & Pearl Collar Choker",
    quantity: 1,
    value: 14800,
    paymentMethod: "NetBanking",
    paymentStatus: "Settled",
    fulfillmentStatus: "Dispatched",
    trackingAwb: "BD-LUX-849180",
    courier: "Blue Dart Luxury Air",
  },
  {
    id: "ord-4",
    orderNumber: "#SH-9039",
    date: "Yesterday, 03:12 PM",
    patronName: "Rohan Kapoor",
    patronEmail: "rohan.kapoor@techcorp.in",
    patronPhone: "+91 97664 12093",
    city: "Pune, Maharashtra",
    tier: "Silver Connoisseur",
    pieceDetails: "Celestial Crescent Moon & Star Ring",
    quantity: 1,
    value: 1899,
    paymentMethod: "UPI AutoPay",
    paymentStatus: "Settled",
    fulfillmentStatus: "Delivered",
    trackingAwb: "DLV-EXP-772910",
    courier: "Delhivery Express",
  },
  {
    id: "ord-5",
    orderNumber: "#SH-9038",
    date: "28 Nov 2026",
    patronName: "Dr. Ananya Sen",
    patronEmail: "ananya.sen@aiims.edu.in",
    patronPhone: "+91 94330 81234",
    city: "Kolkata, West Bengal",
    tier: "Patron Tier I",
    pieceDetails: "Silver Floral Stud Earrings (x2)",
    quantity: 2,
    value: 2998,
    paymentMethod: "Razorpay",
    paymentStatus: "Settled",
    fulfillmentStatus: "Delivered",
    trackingAwb: "BD-LUX-849102",
    courier: "Blue Dart Luxury Air",
  },
  {
    id: "ord-6",
    orderNumber: "#SH-9037",
    date: "27 Nov 2026",
    patronName: "Meera Deshmukh",
    patronEmail: "meera.d@studio.in",
    patronPhone: "+91 98220 90112",
    city: "Hyderabad, Telangana",
    tier: "Silver Connoisseur",
    pieceDetails: "Men's Oxidised Silver Byzantine Chain",
    quantity: 1,
    value: 7200,
    paymentMethod: "COD Pre-Verified",
    paymentStatus: "Captured",
    fulfillmentStatus: "Vault Hold",
    trackingAwb: "PENDING-VERIFICATION",
    courier: "Delhivery Express",
  },
];

export const MOCK_CATEGORIES: CategoryItem[] = [
  {
    id: "cat-1",
    name: "Rings",
    slug: "rings",
    description: "Handcrafted 925 silver statement rings, solitaires, and stackable bands.",
    piecesCount: 54,
    revenue: 142500,
    growth: "+18.2%",
    status: "Featured",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuA5N7InwTfzCycEvrr0vxClcskmrHoYjPbUlNyGDy9701Fhs0FZfEZH_VZaQcARNEbIOYU9mlXmGEq296Ti0brX8imZsJai6U-UsZb4EeCnHZIyFwEqNhOBKHTnXmSaib64LSj-duqvtiMhKnaT7YGuFmRLtDShCHRf5F5IhVzmjtWQPvq_nXDeODuq-GxHQ5XcVffiyqHdcJJtG6JP9Dcptn4tz2dWqBh3GXiE5nU",
  },
  {
    id: "cat-2",
    name: "Earrings",
    slug: "earrings",
    description: "Floral studs, royal drop earrings, and evening radiance chandeliers.",
    piecesCount: 68,
    revenue: 189200,
    growth: "+24.5%",
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAA9IfzRZOXkl8VjMG8FpyGn-oOBs2gIt_GM0WFgEWaPaHBKpfE67cF15qzZL_Kj9kKNuvwMmvRojq28yFS6AvJzXLcwNx271T63cKRW6nDb9ml-95bYSw22qNRejURgxgMz1NI7nqzPFrsUiL7Ibn64n6xEnxiXg9mFz9pB2z-r-ZlmEbyaD-ukx6ny4q4RN8xcueEJ0A05sxb2_JeFFRP1QuizMAOQcyJGNNsufU",
  },
  {
    id: "cat-3",
    name: "Necklaces & Pendants",
    slug: "necklaces",
    description: "L'Amour hearts, celestial icons, and collar chokers in sterling silver.",
    piecesCount: 42,
    revenue: 215400,
    growth: "+14.8%",
    status: "Featured",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBKvb-P6CgUv-TDvhBmOmcYr-UnLFy7w7nhnbtphbTHxAoxxWCYyR4cgRfvRxfOixkLhmg3yZUGgoQVFQ3RuIsInnfIymZkQBvLe6Vx4m-gVS23PXUFFA6wtAxoZEMcNRK4KriObETkgeK6aC7Q85Kt5W7T3ejx3xLfTXBP85vo8MdWZWwPWuEhwdNUKcVMlRur0O743bN15NnnfjND_5XmyIaLzNRA4xUL61gBf8Q",
  },
  {
    id: "cat-4",
    name: "Bracelets & Bangles",
    slug: "bracelets",
    description: "Tennis bracelets, adjustable cuffs, and charm bracelets in 925 silver.",
    piecesCount: 36,
    revenue: 112000,
    growth: "+9.1%",
    status: "Active",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAAS_APHwkiyxdJJ7ZA5Kf1CWGcnbbihVVIV0dnPfO1tMt6LHqrh3pxXWLAkz7YJx2d7kJ6UC-TypUirrrB-rSlUXpFsBfbyd6cjWU7bKsyY0wL95JCSe382cy6TVB5loUQktPAQIADhZWRaZsWmpY46cz1LHxEGTv17r1Yj9-kidqt4wzfxPeRN7aLSF864clxe_1xSlgjw95s1g8jwdFJDNi2oPTN7i2gNU881B0",
  },
  {
    id: "cat-5",
    name: "Men in Silver",
    slug: "men",
    description: "Bold chains, signet rings, and oxidised silver bracelets for discerning men.",
    piecesCount: 28,
    revenue: 96800,
    growth: "+31.2%",
    status: "Featured",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAHJKp4fiI0XcCEY0SOIYNG8qO0tGJalXGiu9urdEzsj_YUG7hXVvxUSwswLFYpzFiR5zvLA99RN3UyL1RHac4QJYiLXLKZNsHXpZuCHu070sbAkmvXskb1HeTpDvZQN8JfsluPRZS300fLLFtblZZ4weh8ZeeLHZmOs8L9RERL7TWE41fmuQQwAt0TN3fXPJVFuNjCSLtryesn9ZnT_7mLfN-gNx9mhVWGC_JsZfw",
  },
  {
    id: "cat-6",
    name: "Festive & Wedding Edit",
    slug: "festive",
    description: "Grand Festive Edition sets with emeralds, uncut gemstones and heritage vermeil.",
    piecesCount: 20,
    revenue: 184500,
    growth: "+45.0%",
    status: "Seasonal",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAFGFx1bHAt6e1zKF2YFQc1dhpsJAcnYLbKiAuBbh-QPYybgGnrlBZA-4QHz5Pgr0rpvZG0DFJzmIRBu44Z5sTG-QrqnEQ_nub0-qusmywLFRNVRhWDjV-UxPNuAF2aY99blA1GAS7WGJ1XlGnBMKuob-rq7_ZWTSbhgx8K7nQteVVixOcx2UpfLBuzhiS1CDBrpkqR_jL7bbJgMKXJ_NgvxAHp8RnSLPeg8pB2FOQ",
  },
];

export const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: "inv-1",
    sku: "SHR-SLV-001",
    title: "925 Silver Heart Pendant Necklace",
    category: "Pendants",
    metalPurity: "925 Sterling Silver",
    grossWeightGrams: 4.8,
    silverWeightGrams: 4.44,
    inStock: 24,
    reserved: 3,
    available: 21,
    reorderPoint: 10,
    vaultLocation: "Vault A • Drawer 14",
    status: "Optimal",
  },
  {
    id: "inv-2",
    sku: "SHR-RNG-042",
    title: "Celestial Crescent Moon & Star Ring",
    category: "Rings",
    metalPurity: "18K Rose Gold Plated / 925 Core",
    grossWeightGrams: 3.6,
    silverWeightGrams: 3.33,
    inStock: 18,
    reserved: 2,
    available: 16,
    reorderPoint: 8,
    vaultLocation: "Vault A • Drawer 08",
    status: "Optimal",
  },
  {
    id: "inv-3",
    sku: "SHR-EAR-089",
    title: "Silver Floral Stud Earrings",
    category: "Earrings",
    metalPurity: "925 Sterling Silver Rhodium",
    grossWeightGrams: 2.9,
    silverWeightGrams: 2.68,
    inStock: 5,
    reserved: 2,
    available: 3,
    reorderPoint: 12,
    vaultLocation: "Vault B • Drawer 03",
    status: "Critical",
  },
  {
    id: "inv-4",
    sku: "SHR-BRC-112",
    title: "Royal Solitaire Tennis Bracelet",
    category: "Bracelets",
    metalPurity: "925 Sterling Silver",
    grossWeightGrams: 9.4,
    silverWeightGrams: 8.7,
    inStock: 12,
    reserved: 4,
    available: 8,
    reorderPoint: 6,
    vaultLocation: "Vault C • Safe 01",
    status: "Optimal",
  },
  {
    id: "inv-5",
    sku: "SHR-NCK-204",
    title: "Grand Festive Emerald Collar Choker",
    category: "Necklaces",
    metalPurity: "18K Gold Plated Heritage Silver",
    grossWeightGrams: 28.5,
    silverWeightGrams: 26.36,
    inStock: 4,
    reserved: 1,
    available: 3,
    reorderPoint: 5,
    vaultLocation: "Vault C • Safe 04",
    status: "Low Stock",
  },
  {
    id: "inv-6",
    sku: "SHR-MEN-015",
    title: "Men's Oxidised Silver Byzantine Chain",
    category: "Men in Silver",
    metalPurity: "Heavy 925 Oxidised Silver",
    grossWeightGrams: 22.0,
    silverWeightGrams: 20.35,
    inStock: 15,
    reserved: 1,
    available: 14,
    reorderPoint: 5,
    vaultLocation: "Vault B • Drawer 22",
    status: "Optimal",
  },
];

export const MOCK_PATRONS: PatronItem[] = [
  {
    id: "pat-1",
    name: "Vikramaditya Rao",
    email: "v.rao@bengaluru-capital.com",
    phone: "+91 99002 88310",
    city: "Bengaluru, Karnataka",
    tier: "Royal Guild VIP",
    totalSpent: 48500,
    ordersCount: 6,
    lastPurchaseDate: "Today",
    joinedDate: "Feb 2026",
    status: "Active",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuA5N7InwTfzCycEvrr0vxClcskmrHoYjPbUlNyGDy9701Fhs0FZfEZH_VZaQcARNEbIOYU9mlXmGEq296Ti0brX8imZsJai6U-UsZb4EeCnHZIyFwEqNhOBKHTnXmSaib64LSj-duqvtiMhKnaT7YGuFmRLtDShCHRf5F5IhVzmjtWQPvq_nXDeODuq-GxHQ5XcVffiyqHdcJJtG6JP9Dcptn4tz2dWqBh3GXiE5nU",
  },
  {
    id: "pat-2",
    name: "Aanya Mehta",
    email: "aanya.mehta@mumbaivip.in",
    phone: "+91 98201 44821",
    city: "Mumbai, Maharashtra",
    tier: "Patron Tier I",
    totalSpent: 26800,
    ordersCount: 4,
    lastPurchaseDate: "Today",
    joinedDate: "Apr 2026",
    status: "Active",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAA9IfzRZOXkl8VjMG8FpyGn-oOBs2gIt_GM0WFgEWaPaHBKpfE67cF15qzZL_Kj9kKNuvwMmvRojq28yFS6AvJzXLcwNx271T63cKRW6nDb9ml-95bYSw22qNRejURgxgMz1NI7nqzPFrsUiL7Ibn64n6xEnxiXg9mFz9pB2z-r-ZlmEbyaD-ukx6ny4q4RN8xcueEJ0A05sxb2_JeFFRP1QuizMAOQcyJGNNsufU",
  },
  {
    id: "pat-3",
    name: "Kavita Singhania",
    email: "kavita.s@singhania.org",
    phone: "+91 98110 33921",
    city: "New Delhi, Delhi",
    tier: "Royal Guild VIP",
    totalSpent: 62400,
    ordersCount: 8,
    lastPurchaseDate: "Yesterday",
    joinedDate: "Jan 2026",
    status: "Active",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAAS_APHwkiyxdJJ7ZA5Kf1CWGcnbbihVVIV0dnPfO1tMt6LHqrh3pxXWLAkz7YJx2d7kJ6UC-TypUirrrB-rSlUXpFsBfbyd6cjWU7bKsyY0wL95JCSe382cy6TVB5loUQktPAQIADhZWRaZsWmpY46cz1LHxEGTv17r1Yj9-kidqt4wzfxPeRN7aLSF864clxe_1xSlgjw95s1g8jwdFJDNi2oPTN7i2gNU881B0",
  },
  {
    id: "pat-4",
    name: "Rohan Kapoor",
    email: "rohan.kapoor@techcorp.in",
    phone: "+91 97664 12093",
    city: "Pune, Maharashtra",
    tier: "Silver Connoisseur",
    totalSpent: 12400,
    ordersCount: 3,
    lastPurchaseDate: "27 Nov 2026",
    joinedDate: "Aug 2026",
    status: "Active",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAFGFx1bHAt6e1zKF2YFQc1dhpsJAcnYLbKiAuBbh-QPYybgGnrlBZA-4QHz5Pgr0rpvZG0DFJzmIRBu44Z5sTG-QrqnEQ_nub0-qusmywLFRNVRhWDjV-UxPNuAF2aY99blA1GAS7WGJ1XlGnBMKuob-rq7_ZWTSbhgx8K7nQteVVixOcx2UpfLBuzhiS1CDBrpkqR_jL7bbJgMKXJ_NgvxAHp8RnSLPeg8pB2FOQ",
  },
  {
    id: "pat-5",
    name: "Dr. Ananya Sen",
    email: "ananya.sen@aiims.edu.in",
    phone: "+91 94330 81234",
    city: "Kolkata, West Bengal",
    tier: "Patron Tier I",
    totalSpent: 18900,
    ordersCount: 5,
    lastPurchaseDate: "28 Nov 2026",
    joinedDate: "May 2026",
    status: "Active",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAHJKp4fiI0XcCEY0SOIYNG8qO0tGJalXGiu9urdEzsj_YUG7hXVvxUSwswLFYpzFiR5zvLA99RN3UyL1RHac4QJYiLXLKZNsHXpZuCHu070sbAkmvXskb1HeTpDvZQN8JfsluPRZS300fLLFtblZZ4weh8ZeeLHZmOs8L9RERL7TWE41fmuQQwAt0TN3fXPJVFuNjCSLtryesn9ZnT_7mLfN-gNx9mhVWGC_JsZfw",
  },
];

export const MOCK_PAYMENTS: PaymentItem[] = [
  {
    id: "pay-1",
    transactionId: "pay_Rzr_84920412",
    orderNumber: "#SH-9042",
    date: "Today, 11:42 AM",
    patronName: "Aanya Mehta",
    method: "Razorpay",
    grossAmount: 3450,
    gatewayFee: 69,
    netSettlement: 3381,
    settlementStatus: "Pending T+1",
    status: "Success",
  },
  {
    id: "pay-2",
    transactionId: "pay_Rzr_84919830",
    orderNumber: "#SH-9041",
    date: "Today, 10:15 AM",
    patronName: "Vikramaditya Rao",
    method: "Razorpay",
    grossAmount: 11780,
    gatewayFee: 235.6,
    netSettlement: 11544.4,
    settlementStatus: "Pending T+1",
    status: "Success",
  },
  {
    id: "pay-3",
    transactionId: "pay_HDFC_3921004",
    orderNumber: "#SH-9040",
    date: "Yesterday, 06:30 PM",
    patronName: "Kavita Singhania",
    method: "HDFC NetBanking",
    grossAmount: 14800,
    gatewayFee: 296,
    netSettlement: 14504,
    settlementStatus: "Settled to Bank",
    status: "Success",
  },
  {
    id: "pay-4",
    transactionId: "pay_UPI_99214028",
    orderNumber: "#SH-9039",
    date: "Yesterday, 03:12 PM",
    patronName: "Rohan Kapoor",
    method: "UPI Direct",
    grossAmount: 1899,
    gatewayFee: 0,
    netSettlement: 1899,
    settlementStatus: "Settled to Bank",
    status: "Success",
  },
  {
    id: "pay-5",
    transactionId: "pay_Rzr_84801923",
    orderNumber: "#SH-9038",
    date: "28 Nov 2026",
    patronName: "Dr. Ananya Sen",
    method: "Razorpay",
    grossAmount: 2998,
    gatewayFee: 59.96,
    netSettlement: 2938.04,
    settlementStatus: "Settled to Bank",
    status: "Success",
  },
];

export const MOCK_COUPONS: CouponItem[] = [
  {
    id: "coup-1",
    code: "SHRIVI30",
    title: "Grand Festive & Wedding Sale Privileges",
    discountType: "Percentage",
    discountValue: 30,
    minOrderValue: 2499,
    usageCount: 248,
    usageLimit: 1000,
    expiresAt: "31 Dec 2026",
    status: "Active",
    categoryScope: "All 925 Sterling Silver",
  },
  {
    id: "coup-2",
    code: "SHRIVI200",
    title: "Welcome Privileges for First Atelier Order",
    discountType: "Flat",
    discountValue: 200,
    minOrderValue: 1499,
    usageCount: 512,
    usageLimit: 5000,
    expiresAt: "31 Mar 2027",
    status: "Active",
    categoryScope: "Sitewide Order above ₹1,499",
  },
  {
    id: "coup-3",
    code: "ROYALVIP",
    title: "Exclusive Patron Guild Luxury Courtesy",
    discountType: "Percentage",
    discountValue: 20,
    minOrderValue: 4999,
    usageCount: 42,
    usageLimit: 100,
    expiresAt: "15 Jan 2027",
    status: "Active",
    categoryScope: "Fine Necklaces & Sets",
  },
  {
    id: "coup-4",
    code: "DIWALI25",
    title: "Deepavali Royal Splendour Campaign",
    discountType: "Percentage",
    discountValue: 25,
    minOrderValue: 3000,
    usageCount: 680,
    usageLimit: 680,
    expiresAt: "15 Nov 2026",
    status: "Expired",
    categoryScope: "Festive Collection",
  },
];

export const MOCK_SHIPPING: ShippingDispatch[] = [
  {
    id: "ship-1",
    awb: "BD-LUX-849201",
    orderNumber: "#SH-9042",
    patronName: "Aanya Mehta",
    destination: "Bandra West, Mumbai (400050)",
    courier: "Blue Dart Luxury Air",
    insuranceValue: 3450,
    dispatchDate: "Today, 02:00 PM",
    estimatedDelivery: "Tomorrow, by 1:00 PM",
    status: "Manifested",
  },
  {
    id: "ship-2",
    awb: "BVC-SEC-992144",
    orderNumber: "#SH-9041",
    patronName: "Vikramaditya Rao",
    destination: "Indiranagar, Bengaluru (560038)",
    courier: "BVC Armoured Logistics",
    insuranceValue: 11780,
    dispatchDate: "Today, 03:30 PM",
    estimatedDelivery: "Tomorrow, by 5:00 PM",
    status: "Manifested",
  },
  {
    id: "ship-3",
    awb: "BD-LUX-849180",
    orderNumber: "#SH-9040",
    patronName: "Kavita Singhania",
    destination: "Golf Links, New Delhi (110003)",
    courier: "Blue Dart Luxury Air",
    insuranceValue: 14800,
    dispatchDate: "Yesterday",
    estimatedDelivery: "Today, by 6:00 PM",
    status: "Out for Delivery",
  },
  {
    id: "ship-4",
    awb: "DLV-EXP-772910",
    orderNumber: "#SH-9039",
    patronName: "Rohan Kapoor",
    destination: "Koregaon Park, Pune (411001)",
    courier: "Delhivery Express",
    insuranceValue: 1899,
    dispatchDate: "28 Nov 2026",
    estimatedDelivery: "Delivered on 29 Nov",
    status: "Delivered",
  },
];

export const MOCK_STORE_SETTINGS = {
  atelierName: "SHRIVI by Riddhi Jewellers",
  brandLegalEntity: "Riddhi Jewellers Private Limited",
  registrationNumber: "U36911MH2021PTC368291",
  gstin: "27AABCR8921N1ZM",
  bisLicenseNumber: "HM/C-72819024 (925 Sterling Silver Purity Guarantee)",
  showroomAddress: "Atelier 402, High Street Phoenix, Senapati Bapat Marg, Lower Parel, Mumbai, Maharashtra 400013",
  supportEmail: "concierge@shrivi.bringx.bond",
  supportPhone: "+91 22 4892 0099",
  currency: "INR (₹) - Indian Rupee",
  preciousMetalTaxRate: "3% GST on Fine Silver & Jewellery Articles",
  deliveryThresholdFree: 999,
  signatureGiftPackaging: true,
  authenticityCertificateIncluded: true,
  liveGatewayStatus: "Razorpay Live Mode [Connected - Key ending in ...90a2]",
};
