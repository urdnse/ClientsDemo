export interface ProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  material: string;
  purity: string;
  weightGrams: number;
  sellingPrice: number;
  compareAtPrice: number;
  costPrice: number;
  stock: number;
  status: "Active" | "Draft" | "Low Stock" | "Archived";
  image: string;
  gallery?: string[];
  salesCount: number;
  description?: string;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  date: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  shippingAddress: string;
  customerCategory: "Repeat Customer" | "Regular Customer" | "New Customer";
  productTitle: string;
  productImage: string;
  quantity: number;
  totalAmount: number;
  paymentMethod: "UPI" | "Credit Card" | "Debit Card" | "NetBanking" | "Cash on Delivery";
  paymentStatus: "Paid" | "Pending" | "Refunded" | "Failed";
  orderStatus: "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  trackingId?: string;
  courierName?: string;
  // Backward compatibility aliases
  patronName?: string;
  patronEmail?: string;
  patronPhone?: string;
  tier?: string;
  pieceDetails?: string;
  value?: number;
  fulfillmentStatus?: string;
  trackingAwb?: string;
  courier?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  productsCount: number;
  revenue: number;
  growth: string;
  status: "Active" | "Featured";
  image: string;
  // Backward compatibility alias
  piecesCount?: number;
  description?: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  title: string;
  image: string;
  category: string;
  availableStock: number;
  minReorderLevel: number;
  lastUpdated: string;
  status: "In Stock" | "Low Stock" | "Out of Stock";
  // Backward compatibility aliases
  inStock?: number;
  available?: number;
  reorderPoint?: number;
  metalPurity?: string;
  grossWeightGrams?: number;
  silverWeightGrams?: number;
  vaultLocation?: string;
}

export interface CustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  category: "Repeat Customer" | "Regular Customer" | "New Customer";
  totalSpent: number;
  ordersCount: number;
  lastOrderDate: string;
  joinedDate: string;
  status: "Active" | "Inactive";
  avatar: string;
  // Backward compatibility aliases
  tier?: string;
  lastPurchaseDate?: string;
}

// Backward compatibility alias
export type PatronItem = CustomerItem;

export interface PaymentItem {
  id: string;
  transactionId: string;
  orderNumber: string;
  date: string;
  customerName: string;
  method: "UPI" | "Credit Card" | "Debit Card" | "NetBanking" | "Cash on Delivery";
  amount: number;
  fee: number;
  netAmount: number;
  status: "Successful" | "Pending" | "Refunded" | "Failed";
  // Backward compatibility aliases
  patronName?: string;
  grossAmount?: number;
  gatewayFee?: number;
  netSettlement?: number;
  settlementStatus?: string;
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
  status: "Active" | "Expired";
  categoryScope: string;
}

export interface ShippingItem {
  id: string;
  trackingId: string;
  orderNumber: string;
  customerName: string;
  destination: string;
  courierName: string;
  shipmentDate: string;
  estimatedDelivery: string;
  status: "Shipped" | "In Transit" | "Out for Delivery" | "Delivered";
  // Backward compatibility aliases
  awb?: string;
  patronName?: string;
  courier?: string;
  dispatchDate?: string;
  insuranceValue?: number;
}

// Backward compatibility alias
export type ShippingDispatch = ShippingItem;

// -------------------------------------------------------------
// CENTRAL MOCK DATA
// -------------------------------------------------------------

export const MOCK_PRODUCTS: ProductItem[] = [
  {
    id: "prod-1",
    sku: "SHR-SLV-001",
    title: "925 Silver Heart Pendant Necklace",
    category: "Pendants",
    material: "925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 4.8,
    sellingPrice: 3450,
    compareAtPrice: 4299,
    costPrice: 1650,
    stock: 24,
    status: "Active",
    image: "/images/demo/necklace-pendant.jpg",
    gallery: [
      "/images/demo/necklace-pendant.jpg",
      "/images/demo/necklace-minimal.jpg",
      "/images/demo/editorial-craft.jpg"
    ],
    salesCount: 84,
    description: "Handcrafted 925 sterling silver heart pendant set with sparkling AAA+ cubic zirconia stones on an adjustable link chain."
  },
  {
    id: "prod-2",
    sku: "SHR-RNG-042",
    title: "Celestial Crescent Moon & Star Ring",
    category: "Rings",
    material: "18K Rose Gold Plated on 925 Silver",
    purity: "925 Silver Core",
    weightGrams: 3.6,
    sellingPrice: 1899,
    compareAtPrice: 3799,
    costPrice: 890,
    stock: 18,
    status: "Active",
    image: "/images/demo/ring-solitaire.jpg",
    gallery: [
      "/images/demo/ring-solitaire.jpg",
      "/images/demo/cat-rings.jpg",
      "/images/demo/prod-hover-ring1.jpg"
    ],
    salesCount: 142,
    description: "Adjustable 18K rose gold vermeil ring featuring crescent moon and star motifs paved with brilliant micro-zircons."
  },
  {
    id: "prod-3",
    sku: "SHR-EAR-089",
    title: "Silver Floral Stud Earrings",
    category: "Earrings",
    material: "925 Sterling Silver Rhodium Finish",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 2.9,
    sellingPrice: 1499,
    compareAtPrice: 2299,
    costPrice: 680,
    stock: 5,
    status: "Low Stock",
    image: "/images/demo/earrings-floral-stud.jpg",
    gallery: [
      "/images/demo/earrings-floral-stud.jpg",
      "/images/demo/cat-earrings.jpg",
      "/images/demo/prod-hover-earrings1.jpg"
    ],
    salesCount: 198,
    description: "Classic floral stud earrings crafted in pure 925 silver with rhodium coating to prevent tarnishing."
  },
  {
    id: "prod-4",
    sku: "SHR-BRC-112",
    title: "Royal Solitaire Tennis Bracelet",
    category: "Bracelets",
    material: "925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 9.4,
    sellingPrice: 5890,
    compareAtPrice: 7990,
    costPrice: 2800,
    stock: 12,
    status: "Active",
    image: "/images/demo/bracelet-silver.jpg",
    gallery: [
      "/images/demo/bracelet-silver.jpg",
      "/images/demo/cat-bracelets.jpg",
      "/images/demo/prod-hover-bracelet1.jpg"
    ],
    salesCount: 65,
    description: "Dazzling tennis bracelet featuring a continuous line of prong-set AAA+ stones in hallmarked 925 sterling silver."
  },
  {
    id: "prod-5",
    sku: "SHR-NCK-204",
    title: "Festive Emerald & Pearl Choker Necklace",
    category: "Necklaces",
    material: "18K Gold Plated 925 Silver",
    purity: "92.5% Silver Core",
    weightGrams: 28.5,
    sellingPrice: 14800,
    compareAtPrice: 18500,
    costPrice: 7200,
    stock: 4,
    status: "Low Stock",
    image: "/images/demo/cat-sets.jpg",
    gallery: [
      "/images/demo/cat-sets.jpg",
      "/images/demo/necklace-minimal.jpg"
    ],
    salesCount: 22,
    description: "Traditional choker necklace with imitation emerald accents and freshwater pearl beads on 18K gold plated silver."
  },
  {
    id: "prod-6",
    sku: "SHR-MEN-015",
    title: "Men's Oxidised Silver Byzantine Chain",
    category: "Men in Silver",
    material: "Heavy Oxidised 925 Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 22.0,
    sellingPrice: 7200,
    compareAtPrice: 9400,
    costPrice: 3400,
    stock: 15,
    status: "Active",
    image: "/images/demo/mens-silver.jpg",
    gallery: [
      "/images/demo/mens-silver.jpg",
      "/images/demo/cat-men.jpg"
    ],
    salesCount: 47,
    description: "Solid oxidised sterling silver byzantine weave chain with durable lobster claw clasp."
  },
  {
    id: "prod-7",
    sku: "SHR-ANK-031",
    title: "Sacred Evil Eye Silver Anklet",
    category: "Anklets",
    material: "925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 5.1,
    sellingPrice: 1999,
    compareAtPrice: 2899,
    costPrice: 920,
    stock: 28,
    status: "Active",
    image: "/images/demo/anklet-silver.jpg",
    gallery: [
      "/images/demo/anklet-silver.jpg",
      "/images/demo/cat-anklets.jpg"
    ],
    salesCount: 118,
    description: "Delicate silver anklet with blue enamel evil eye charm and dangling bell beads."
  },
  {
    id: "prod-8",
    sku: "SHR-EAR-104",
    title: "Classic Silver Hoop Earrings",
    category: "Earrings",
    material: "925 Sterling Silver",
    purity: "92.5% BIS Hallmarked",
    weightGrams: 4.2,
    sellingPrice: 1799,
    compareAtPrice: 2499,
    costPrice: 750,
    stock: 0,
    status: "Archived",
    image: "/images/demo/earrings-hoops.jpg",
    gallery: [
      "/images/demo/earrings-hoops.jpg"
    ],
    salesCount: 95,
    description: "Polished high-shine lightweight everyday hoop earrings in 925 sterling silver."
  }
];

export const MOCK_CATEGORIES: CategoryItem[] = [
  {
    id: "cat-1",
    name: "Rings",
    slug: "rings",
    productsCount: 18,
    piecesCount: 18,
    revenue: 48600,
    growth: "+14.2%",
    status: "Featured",
    image: "/images/demo/cat-rings.jpg",
    description: "Solitaire, band, and adjustable cocktail rings in 925 sterling silver."
  },
  {
    id: "cat-2",
    name: "Earrings",
    slug: "earrings",
    productsCount: 24,
    piecesCount: 24,
    revenue: 62400,
    growth: "+18.5%",
    status: "Featured",
    image: "/images/demo/cat-earrings.jpg",
    description: "Floral studs, drops, chandeliers, and hoops with premium zircons."
  },
  {
    id: "cat-3",
    name: "Necklaces & Chains",
    slug: "necklaces",
    productsCount: 16,
    piecesCount: 16,
    revenue: 54200,
    growth: "+9.8%",
    status: "Active",
    image: "/images/demo/cat-chains.jpg",
    description: "Layered chains, chokers, and minimal pendants for daily and festive wear."
  },
  {
    id: "cat-4",
    name: "Pendants",
    slug: "pendants",
    productsCount: 14,
    piecesCount: 14,
    revenue: 38900,
    growth: "+12.1%",
    status: "Active",
    image: "/images/demo/cat-pendants.jpg",
    description: "Heart, floral, and religious pendants in pure 925 silver."
  },
  {
    id: "cat-5",
    name: "Bracelets",
    slug: "bracelets",
    productsCount: 11,
    piecesCount: 11,
    revenue: 31200,
    growth: "+6.4%",
    status: "Active",
    image: "/images/demo/cat-bracelets.jpg",
    description: "Tennis bracelets, cuff bangles, and delicate charm bracelets."
  },
  {
    id: "cat-6",
    name: "Jewellery Sets",
    slug: "sets",
    productsCount: 8,
    piecesCount: 8,
    revenue: 41800,
    growth: "+22.0%",
    status: "Featured",
    image: "/images/demo/cat-sets.jpg",
    description: "Coordinated necklace and earring bridal & festive matching sets."
  },
  {
    id: "cat-7",
    name: "Anklets",
    slug: "anklets",
    productsCount: 9,
    piecesCount: 9,
    revenue: 18400,
    growth: "+5.1%",
    status: "Active",
    image: "/images/demo/cat-anklets.jpg",
    description: "Traditional payal and modern minimal evil-eye silver anklets."
  },
  {
    id: "cat-8",
    name: "Men in Silver",
    slug: "men",
    productsCount: 12,
    piecesCount: 12,
    revenue: 29500,
    growth: "+15.3%",
    status: "Active",
    image: "/images/demo/cat-men.jpg",
    description: "Heavy chains, kada bracelets, and signet rings designed for men."
  }
];

export const MOCK_ORDERS: OrderItem[] = [
  {
    id: "ord-1",
    orderNumber: "SH-9042",
    date: "30 Nov 2026, 04:45 PM",
    customerName: "Aanya Mehta",
    customerEmail: "aanya.mehta@gmail.com",
    customerPhone: "+91 98201 44821",
    city: "Mumbai, Maharashtra",
    shippingAddress: "Flat 402, Sea Green Apts, Worli Sea Face, Mumbai 400018",
    customerCategory: "Repeat Customer",
    productTitle: "925 Silver Heart Pendant Necklace",
    productImage: "/images/demo/necklace-pendant.jpg",
    quantity: 1,
    totalAmount: 3450,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Processing",
    trackingId: "BLUEDART-88219042",
    courierName: "Blue Dart",
    // Backward compatibility aliases
    patronName: "Aanya Mehta",
    patronEmail: "aanya.mehta@gmail.com",
    patronPhone: "+91 98201 44821",
    tier: "Repeat Customer",
    pieceDetails: "925 Silver Heart Pendant Necklace (Qty: 1)",
    value: 3450,
    fulfillmentStatus: "Processing",
    trackingAwb: "BLUEDART-88219042",
    courier: "Blue Dart"
  },
  {
    id: "ord-2",
    orderNumber: "SH-9041",
    date: "30 Nov 2026, 03:12 PM",
    customerName: "Rohan Singhal",
    customerEmail: "rohan.s@outlook.com",
    customerPhone: "+91 98112 55099",
    city: "New Delhi, Delhi",
    shippingAddress: "B-12, Greater Kailash Part 1, New Delhi 110048",
    customerCategory: "Regular Customer",
    productTitle: "Celestial Crescent Moon & Star Ring",
    productImage: "/images/demo/ring-solitaire.jpg",
    quantity: 2,
    totalAmount: 3798,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Confirmed",
    trackingId: "DELHIVERY-4491028",
    courierName: "Delhivery",
    patronName: "Rohan Singhal",
    patronEmail: "rohan.s@outlook.com",
    patronPhone: "+91 98112 55099",
    tier: "Regular Customer",
    pieceDetails: "Celestial Crescent Moon & Star Ring (Qty: 2)",
    value: 3798,
    fulfillmentStatus: "Quality Check",
    trackingAwb: "DELHIVERY-4491028",
    courier: "Delhivery"
  },
  {
    id: "ord-3",
    orderNumber: "SH-9040",
    date: "30 Nov 2026, 01:28 PM",
    customerName: "Dr. Vikramaditya Rao",
    customerEmail: "dr.vikram.rao@apollo.org",
    customerPhone: "+91 97400 12890",
    city: "Bengaluru, Karnataka",
    shippingAddress: "Villa 14, Prestige Golfshire, Nandi Hills Road, Bengaluru 562110",
    customerCategory: "Repeat Customer",
    productTitle: "Royal Solitaire Tennis Bracelet",
    productImage: "/images/demo/bracelet-silver.jpg",
    quantity: 1,
    totalAmount: 5890,
    paymentMethod: "NetBanking",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
    trackingId: "BLUEDART-9930412",
    courierName: "Blue Dart",
    patronName: "Dr. Vikramaditya Rao",
    patronEmail: "dr.vikram.rao@apollo.org",
    patronPhone: "+91 97400 12890",
    tier: "Repeat Customer",
    pieceDetails: "Royal Solitaire Tennis Bracelet (Qty: 1)",
    value: 5890,
    fulfillmentStatus: "Dispatched",
    trackingAwb: "BLUEDART-9930412",
    courier: "Blue Dart"
  },
  {
    id: "ord-4",
    orderNumber: "SH-9039",
    date: "29 Nov 2026, 08:14 PM",
    customerName: "Sneha Kapoor",
    customerEmail: "sneha.k@gmail.com",
    customerPhone: "+91 99301 88204",
    city: "Pune, Maharashtra",
    shippingAddress: "Flat 701, Amanora Park Town, Hadapsar, Pune 411028",
    customerCategory: "New Customer",
    productTitle: "Silver Floral Stud Earrings",
    productImage: "/images/demo/earrings-floral-stud.jpg",
    quantity: 1,
    totalAmount: 1499,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    trackingId: "DELHIVERY-3301982",
    courierName: "Delhivery",
    patronName: "Sneha Kapoor",
    patronEmail: "sneha.k@gmail.com",
    patronPhone: "+91 99301 88204",
    tier: "New Customer",
    pieceDetails: "Silver Floral Stud Earrings (Qty: 1)",
    value: 1499,
    fulfillmentStatus: "Delivered",
    trackingAwb: "DELHIVERY-3301982",
    courier: "Delhivery"
  },
  {
    id: "ord-5",
    orderNumber: "SH-9038",
    date: "29 Nov 2026, 06:40 PM",
    customerName: "Meera Nair",
    customerEmail: "meera.nair@icloud.com",
    customerPhone: "+91 98480 33190",
    city: "Hyderabad, Telangana",
    shippingAddress: "Road No. 36, Jubilee Hills, Hyderabad 500033",
    customerCategory: "Repeat Customer",
    productTitle: "Festive Emerald & Pearl Choker Necklace",
    productImage: "/images/demo/cat-sets.jpg",
    quantity: 1,
    totalAmount: 14800,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
    trackingId: "BLUEDART-7721890",
    courierName: "Blue Dart",
    patronName: "Meera Nair",
    patronEmail: "meera.nair@icloud.com",
    patronPhone: "+91 98480 33190",
    tier: "Repeat Customer",
    pieceDetails: "Festive Emerald & Pearl Choker Necklace (Qty: 1)",
    value: 14800,
    fulfillmentStatus: "Dispatched",
    trackingAwb: "BLUEDART-7721890",
    courier: "Blue Dart"
  },
  {
    id: "ord-6",
    orderNumber: "SH-9037",
    date: "29 Nov 2026, 02:15 PM",
    customerName: "Arjun Verma",
    customerEmail: "arjun.verma@tcs.com",
    customerPhone: "+91 98220 99401",
    city: "Chennai, Tamil Nadu",
    shippingAddress: "No. 45, Gandhi Road, Adyar, Chennai 600020",
    customerCategory: "Regular Customer",
    productTitle: "Men's Oxidised Silver Byzantine Chain",
    productImage: "/images/demo/mens-silver.jpg",
    quantity: 1,
    totalAmount: 7200,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    trackingId: "DELHIVERY-9921045",
    courierName: "Delhivery",
    patronName: "Arjun Verma",
    patronEmail: "arjun.verma@tcs.com",
    patronPhone: "+91 98220 99401",
    tier: "Regular Customer",
    pieceDetails: "Men's Oxidised Silver Byzantine Chain (Qty: 1)",
    value: 7200,
    fulfillmentStatus: "Delivered",
    trackingAwb: "DELHIVERY-9921045",
    courier: "Delhivery"
  },
  {
    id: "ord-7",
    orderNumber: "SH-9036",
    date: "28 Nov 2026, 05:22 PM",
    customerName: "Pooja Reddy",
    customerEmail: "pooja.r@rediffmail.com",
    customerPhone: "+91 94401 55670",
    city: "Visakhapatnam, Andhra Pradesh",
    shippingAddress: "Plot 12, Waltair Uplands, Visakhapatnam 530003",
    customerCategory: "New Customer",
    productTitle: "Sacred Evil Eye Silver Anklet",
    productImage: "/images/demo/anklet-silver.jpg",
    quantity: 1,
    totalAmount: 1999,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    patronName: "Pooja Reddy",
    patronEmail: "pooja.r@rediffmail.com",
    patronPhone: "+91 94401 55670",
    tier: "New Customer",
    pieceDetails: "Sacred Evil Eye Silver Anklet (Qty: 1)",
    value: 1999,
    fulfillmentStatus: "Processing"
  }
];

export const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: "inv-1",
    sku: "SHR-SLV-001",
    title: "925 Silver Heart Pendant Necklace",
    image: "/images/demo/necklace-pendant.jpg",
    category: "Pendants",
    availableStock: 24,
    minReorderLevel: 8,
    lastUpdated: "30 Nov 2026",
    status: "In Stock",
    inStock: 24,
    available: 24,
    reorderPoint: 8,
    metalPurity: "925 Silver",
    grossWeightGrams: 4.8,
    silverWeightGrams: 4.4,
    vaultLocation: "Shelf A-1"
  },
  {
    id: "inv-2",
    sku: "SHR-RNG-042",
    title: "Celestial Crescent Moon & Star Ring",
    image: "/images/demo/ring-solitaire.jpg",
    category: "Rings",
    availableStock: 18,
    minReorderLevel: 10,
    lastUpdated: "30 Nov 2026",
    status: "In Stock",
    inStock: 18,
    available: 18,
    reorderPoint: 10,
    metalPurity: "18K Gold Plated 925 Silver",
    grossWeightGrams: 3.6,
    silverWeightGrams: 3.3,
    vaultLocation: "Shelf R-4"
  },
  {
    id: "inv-3",
    sku: "SHR-EAR-089",
    title: "Silver Floral Stud Earrings",
    image: "/images/demo/earrings-floral-stud.jpg",
    category: "Earrings",
    availableStock: 5,
    minReorderLevel: 10,
    lastUpdated: "30 Nov 2026",
    status: "Low Stock",
    inStock: 5,
    available: 5,
    reorderPoint: 10,
    metalPurity: "925 Silver",
    grossWeightGrams: 2.9,
    silverWeightGrams: 2.7,
    vaultLocation: "Shelf E-2"
  },
  {
    id: "inv-4",
    sku: "SHR-BRC-112",
    title: "Royal Solitaire Tennis Bracelet",
    image: "/images/demo/bracelet-silver.jpg",
    category: "Bracelets",
    availableStock: 12,
    minReorderLevel: 5,
    lastUpdated: "29 Nov 2026",
    status: "In Stock",
    inStock: 12,
    available: 12,
    reorderPoint: 5,
    metalPurity: "925 Silver",
    grossWeightGrams: 9.4,
    silverWeightGrams: 8.7,
    vaultLocation: "Shelf B-3"
  },
  {
    id: "inv-5",
    sku: "SHR-NCK-204",
    title: "Festive Emerald & Pearl Choker Necklace",
    image: "/images/demo/cat-sets.jpg",
    category: "Necklaces",
    availableStock: 4,
    minReorderLevel: 6,
    lastUpdated: "29 Nov 2026",
    status: "Low Stock",
    inStock: 4,
    available: 4,
    reorderPoint: 6,
    metalPurity: "18K Gold Plated 925 Silver",
    grossWeightGrams: 28.5,
    silverWeightGrams: 26.4,
    vaultLocation: "Shelf N-1"
  },
  {
    id: "inv-6",
    sku: "SHR-MEN-015",
    title: "Men's Oxidised Silver Byzantine Chain",
    image: "/images/demo/mens-silver.jpg",
    category: "Men in Silver",
    availableStock: 15,
    minReorderLevel: 5,
    lastUpdated: "28 Nov 2026",
    status: "In Stock",
    inStock: 15,
    available: 15,
    reorderPoint: 5,
    metalPurity: "925 Silver",
    grossWeightGrams: 22.0,
    silverWeightGrams: 20.4,
    vaultLocation: "Shelf M-2"
  },
  {
    id: "inv-7",
    sku: "SHR-ANK-031",
    title: "Sacred Evil Eye Silver Anklet",
    image: "/images/demo/anklet-silver.jpg",
    category: "Anklets",
    availableStock: 28,
    minReorderLevel: 10,
    lastUpdated: "28 Nov 2026",
    status: "In Stock",
    inStock: 28,
    available: 28,
    reorderPoint: 10,
    metalPurity: "925 Silver",
    grossWeightGrams: 5.1,
    silverWeightGrams: 4.7,
    vaultLocation: "Shelf A-3"
  },
  {
    id: "inv-8",
    sku: "SHR-EAR-104",
    title: "Classic Silver Hoop Earrings",
    image: "/images/demo/earrings-hoops.jpg",
    category: "Earrings",
    availableStock: 0,
    minReorderLevel: 10,
    lastUpdated: "27 Nov 2026",
    status: "Out of Stock",
    inStock: 0,
    available: 0,
    reorderPoint: 10,
    metalPurity: "925 Silver",
    grossWeightGrams: 4.2,
    silverWeightGrams: 3.9,
    vaultLocation: "Shelf E-5"
  }
];

export const MOCK_CUSTOMERS: CustomerItem[] = [
  {
    id: "cust-1",
    name: "Aanya Mehta",
    email: "aanya.mehta@gmail.com",
    phone: "+91 98201 44821",
    city: "Mumbai, Maharashtra",
    category: "Repeat Customer",
    totalSpent: 42800,
    ordersCount: 8,
    lastOrderDate: "30 Nov 2026",
    joinedDate: "14 Feb 2025",
    status: "Active",
    avatar: "AM",
    tier: "Repeat Customer",
    lastPurchaseDate: "30 Nov 2026"
  },
  {
    id: "cust-2",
    name: "Dr. Vikramaditya Rao",
    email: "dr.vikram.rao@apollo.org",
    phone: "+91 97400 12890",
    city: "Bengaluru, Karnataka",
    category: "Repeat Customer",
    totalSpent: 68500,
    ordersCount: 6,
    lastOrderDate: "30 Nov 2026",
    joinedDate: "03 Aug 2024",
    status: "Active",
    avatar: "VR",
    tier: "Repeat Customer",
    lastPurchaseDate: "30 Nov 2026"
  },
  {
    id: "cust-3",
    name: "Rohan Singhal",
    email: "rohan.s@outlook.com",
    phone: "+91 98112 55099",
    city: "New Delhi, Delhi",
    category: "Regular Customer",
    totalSpent: 12450,
    ordersCount: 3,
    lastOrderDate: "30 Nov 2026",
    joinedDate: "19 Oct 2025",
    status: "Active",
    avatar: "RS",
    tier: "Regular Customer",
    lastPurchaseDate: "30 Nov 2026"
  },
  {
    id: "cust-4",
    name: "Meera Nair",
    email: "meera.nair@icloud.com",
    phone: "+91 98480 33190",
    city: "Hyderabad, Telangana",
    category: "Repeat Customer",
    totalSpent: 34200,
    ordersCount: 5,
    lastOrderDate: "29 Nov 2026",
    joinedDate: "11 May 2025",
    status: "Active",
    avatar: "MN",
    tier: "Repeat Customer",
    lastPurchaseDate: "29 Nov 2026"
  },
  {
    id: "cust-5",
    name: "Sneha Kapoor",
    email: "sneha.k@gmail.com",
    phone: "+91 99301 88204",
    city: "Pune, Maharashtra",
    category: "New Customer",
    totalSpent: 1499,
    ordersCount: 1,
    lastOrderDate: "29 Nov 2026",
    joinedDate: "29 Nov 2026",
    status: "Active",
    avatar: "SK",
    tier: "New Customer",
    lastPurchaseDate: "29 Nov 2026"
  },
  {
    id: "cust-6",
    name: "Arjun Verma",
    email: "arjun.verma@tcs.com",
    phone: "+91 98220 99401",
    city: "Chennai, Tamil Nadu",
    category: "Regular Customer",
    totalSpent: 14400,
    ordersCount: 2,
    lastOrderDate: "29 Nov 2026",
    joinedDate: "05 Jun 2025",
    status: "Active",
    avatar: "AV",
    tier: "Regular Customer",
    lastPurchaseDate: "29 Nov 2026"
  }
];

// Backward compatibility alias
export const MOCK_PATRONS = MOCK_CUSTOMERS;

export const MOCK_PAYMENTS: PaymentItem[] = [
  {
    id: "pay-1",
    transactionId: "TXN-990421",
    orderNumber: "SH-9042",
    date: "30 Nov 2026, 04:45 PM",
    customerName: "Aanya Mehta",
    method: "UPI",
    amount: 3450,
    fee: 0,
    netAmount: 3450,
    status: "Successful",
    patronName: "Aanya Mehta",
    grossAmount: 3450,
    gatewayFee: 0,
    netSettlement: 3450,
    settlementStatus: "Settled to Bank"
  },
  {
    id: "pay-2",
    transactionId: "TXN-990412",
    orderNumber: "SH-9041",
    date: "30 Nov 2026, 03:12 PM",
    customerName: "Rohan Singhal",
    method: "Credit Card",
    amount: 3798,
    fee: 75.96,
    netAmount: 3722.04,
    status: "Successful",
    patronName: "Rohan Singhal",
    grossAmount: 3798,
    gatewayFee: 75.96,
    netSettlement: 3722.04,
    settlementStatus: "Pending T+1"
  },
  {
    id: "pay-3",
    transactionId: "TXN-990403",
    orderNumber: "SH-9040",
    date: "30 Nov 2026, 01:28 PM",
    customerName: "Dr. Vikramaditya Rao",
    method: "NetBanking",
    amount: 5890,
    fee: 20.00,
    netAmount: 5870.00,
    status: "Successful",
    patronName: "Dr. Vikramaditya Rao",
    grossAmount: 5890,
    gatewayFee: 20.00,
    netSettlement: 5870.00,
    settlementStatus: "Settled to Bank"
  },
  {
    id: "pay-4",
    transactionId: "TXN-990394",
    orderNumber: "SH-9039",
    date: "29 Nov 2026, 08:14 PM",
    customerName: "Sneha Kapoor",
    method: "UPI",
    amount: 1499,
    fee: 0,
    netAmount: 1499,
    status: "Successful",
    patronName: "Sneha Kapoor",
    grossAmount: 1499,
    gatewayFee: 0,
    netSettlement: 1499,
    settlementStatus: "Settled to Bank"
  },
  {
    id: "pay-5",
    transactionId: "TXN-990385",
    orderNumber: "SH-9038",
    date: "29 Nov 2026, 06:40 PM",
    customerName: "Meera Nair",
    method: "Credit Card",
    amount: 14800,
    fee: 296.00,
    netAmount: 14504.00,
    status: "Successful",
    patronName: "Meera Nair",
    grossAmount: 14800,
    gatewayFee: 296.00,
    netSettlement: 14504.00,
    settlementStatus: "Settled to Bank"
  },
  {
    id: "pay-6",
    transactionId: "TXN-990376",
    orderNumber: "SH-9037",
    date: "29 Nov 2026, 02:15 PM",
    customerName: "Arjun Verma",
    method: "UPI",
    amount: 7200,
    fee: 0,
    netAmount: 7200,
    status: "Successful",
    patronName: "Arjun Verma",
    grossAmount: 7200,
    gatewayFee: 0,
    netSettlement: 7200,
    settlementStatus: "Settled to Bank"
  }
];

export const MOCK_COUPONS: CouponItem[] = [
  {
    id: "cpn-1",
    code: "SHRIVI30",
    title: "Grand Festive Flat 30% Off",
    discountType: "Percentage",
    discountValue: 30,
    minOrderValue: 2499,
    usageCount: 142,
    usageLimit: 500,
    expiresAt: "31 Dec 2026",
    status: "Active",
    categoryScope: "All 925 Silver Jewellery"
  },
  {
    id: "cpn-2",
    code: "SHRIVI200",
    title: "Welcome Flat ₹200 Off",
    discountType: "Flat",
    discountValue: 200,
    minOrderValue: 1499,
    usageCount: 388,
    usageLimit: 1000,
    expiresAt: "31 Jan 2027",
    status: "Active",
    categoryScope: "All Collections"
  },
  {
    id: "cpn-3",
    code: "ROYAL15",
    title: "Solitaire Collection 15% Off",
    discountType: "Percentage",
    discountValue: 15,
    minOrderValue: 3999,
    usageCount: 64,
    usageLimit: 200,
    expiresAt: "15 Jan 2027",
    status: "Active",
    categoryScope: "Rings & Solitaires"
  },
  {
    id: "cpn-4",
    code: "DIWALI500",
    title: "Diwali Special Flat ₹500 Off",
    discountType: "Flat",
    discountValue: 500,
    minOrderValue: 4999,
    usageCount: 200,
    usageLimit: 200,
    expiresAt: "15 Nov 2026",
    status: "Expired",
    categoryScope: "Jewellery Sets"
  }
];

export const MOCK_SHIPPING: ShippingItem[] = [
  {
    id: "shp-1",
    trackingId: "BLUEDART-88219042",
    orderNumber: "SH-9042",
    customerName: "Aanya Mehta",
    destination: "Mumbai, Maharashtra",
    courierName: "Blue Dart",
    shipmentDate: "30 Nov 2026",
    estimatedDelivery: "02 Dec 2026",
    status: "In Transit",
    awb: "BLUEDART-88219042",
    patronName: "Aanya Mehta",
    courier: "Blue Dart",
    dispatchDate: "30 Nov 2026",
    insuranceValue: 3450
  },
  {
    id: "shp-2",
    trackingId: "BLUEDART-9930412",
    orderNumber: "SH-9040",
    customerName: "Dr. Vikramaditya Rao",
    destination: "Bengaluru, Karnataka",
    courierName: "Blue Dart",
    shipmentDate: "30 Nov 2026",
    estimatedDelivery: "02 Dec 2026",
    status: "In Transit",
    awb: "BLUEDART-9930412",
    patronName: "Dr. Vikramaditya Rao",
    courier: "Blue Dart",
    dispatchDate: "30 Nov 2026",
    insuranceValue: 5890
  },
  {
    id: "shp-3",
    trackingId: "DELHIVERY-3301982",
    orderNumber: "SH-9039",
    customerName: "Sneha Kapoor",
    destination: "Pune, Maharashtra",
    courierName: "Delhivery",
    shipmentDate: "29 Nov 2026",
    estimatedDelivery: "30 Nov 2026",
    status: "Delivered",
    awb: "DELHIVERY-3301982",
    patronName: "Sneha Kapoor",
    courier: "Delhivery",
    dispatchDate: "29 Nov 2026",
    insuranceValue: 1499
  },
  {
    id: "shp-4",
    trackingId: "BLUEDART-7721890",
    orderNumber: "SH-9038",
    customerName: "Meera Nair",
    destination: "Hyderabad, Telangana",
    courierName: "Blue Dart",
    shipmentDate: "29 Nov 2026",
    estimatedDelivery: "01 Dec 2026",
    status: "In Transit",
    awb: "BLUEDART-7721890",
    patronName: "Meera Nair",
    courier: "Blue Dart",
    dispatchDate: "29 Nov 2026",
    insuranceValue: 14800
  },
  {
    id: "shp-5",
    trackingId: "DELHIVERY-9921045",
    orderNumber: "SH-9037",
    customerName: "Arjun Verma",
    destination: "Chennai, Tamil Nadu",
    courierName: "Delhivery",
    shipmentDate: "29 Nov 2026",
    estimatedDelivery: "30 Nov 2026",
    status: "Delivered",
    awb: "DELHIVERY-9921045",
    patronName: "Arjun Verma",
    courier: "Delhivery",
    dispatchDate: "29 Nov 2026",
    insuranceValue: 7200
  }
];

// Backward compatibility alias
export const MOCK_DISPATCHES = MOCK_SHIPPING;
