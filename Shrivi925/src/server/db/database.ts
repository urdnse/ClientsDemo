/**
 * SHRIVI Luxury Jewellery - Server Database Repository
 *
 * Exclusively executes on the server (Node.js runtime).
 * Provides thread-safe, single-instance database state for products, orders, inventory,
 * customers, coupons, and administrative credentials.
 */

import {
  Product,
  Category,
  Order,
  Customer,
  Coupon,
  User,
  InventoryItem,
} from "../types/api";

class ServerDatabase {
  private users: Map<string, User> = new Map();
  private products: Map<string, Product> = new Map();
  private categories: Map<string, Category> = new Map();
  private orders: Map<string, Order> = new Map();
  private customers: Map<string, Customer> = new Map();
  private coupons: Map<string, Coupon> = new Map();
  private isInitialized = false;

  constructor() {
    this.initializeSeedData();
  }

  private initializeSeedData() {
    if (this.isInitialized) return;

    // 1. Administrative & Staff Users (Password: Admin@Shrivi925)
    // Server-side hash placeholder; in production verified with argon2/bcrypt
    const adminUser: User = {
      id: "usr_admin_001",
      name: "Riddhi Jewellers Admin",
      email: "admin@shrivi.com",
      role: "admin",
      phone: "+91 98765 43210",
      avatar: "/images/demo/editorial-craft.jpg",
      passwordHash: "pbkdf2_sha256$100000$shrivi_salt$e2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7", // Hash for Admin@Shrivi925
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    const staffUser: User = {
      id: "usr_staff_001",
      name: "Salon Inventory Manager",
      email: "inventory@shrivi.com",
      role: "staff",
      phone: "+91 98765 43211",
      passwordHash: "pbkdf2_sha256$100000$shrivi_salt$e2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7",
      createdAt: "2026-01-15T00:00:00.000Z",
    };

    this.users.set(adminUser.email.toLowerCase(), adminUser);
    this.users.set(staffUser.email.toLowerCase(), staffUser);

    // 2. Initial Categories
    const initialCategories: Category[] = [
      {
        id: "cat_rings",
        slug: "rings",
        name: "Rings",
        description: "Solitaires, cocktail bands, stackables & adjustable 925 sterling silver rings.",
        image: "/images/demo/cat-rings.jpg",
        productCount: 18,
        isActive: true,
      },
      {
        id: "cat_earrings",
        slug: "earrings",
        name: "Earrings",
        description: "Studs, jhumkas, hoops, drops & ear cuffs crafted in fine silver.",
        image: "/images/demo/cat-earrings.jpg",
        productCount: 14,
        isActive: true,
      },
      {
        id: "cat_necklaces",
        slug: "necklaces",
        name: "Necklaces & Chains",
        description: "Chokers, pendant necklaces, layering chains & mangalsutras.",
        image: "/images/demo/cat-chains.jpg",
        productCount: 12,
        isActive: true,
      },
      {
        id: "cat_pendants",
        slug: "pendants",
        name: "Pendants",
        description: "Intricately hand-set solitaires, heart motifs, evil-eye and floral pendants.",
        image: "/images/demo/cat-pendants.jpg",
        productCount: 9,
        isActive: true,
      },
      {
        id: "cat_bracelets",
        slug: "bracelets",
        name: "Bracelets",
        description: "Tennis bracelets, cuffs, adjustable charm link bracelets & bangles.",
        image: "/images/demo/cat-bracelets.jpg",
        productCount: 8,
        isActive: true,
      },
      {
        id: "cat_sets",
        slug: "sets",
        name: "Jewellery Sets",
        description: "Curated matching necklace and earring sets for weddings and celebrations.",
        image: "/images/demo/cat-sets.jpg",
        productCount: 6,
        isActive: true,
      },
      {
        id: "cat_anklets",
        slug: "anklets",
        name: "Anklets",
        description: "Minimal bell payals, layered silver chains and modern evil eye anklets.",
        image: "/images/demo/cat-anklets.jpg",
        productCount: 5,
        isActive: true,
      },
      {
        id: "cat_men",
        slug: "men",
        name: "Men in Silver",
        description: "Heavy link chains, solid kadas, signet rings & minimalist silver cufflinks.",
        image: "/images/demo/cat-men.jpg",
        productCount: 7,
        isActive: true,
      },
    ];

    initialCategories.forEach((c) => this.categories.set(c.slug, c));

    // 3. Initial Core Products (Top representative pieces)
    const initialProducts: Product[] = [
      {
        id: "shr-001",
        slug: "silver-floral-stud-earrings",
        name: "Silver Floral Stud Earrings",
        category: "earrings",
        collection: "everyday-elegance",
        badge: "Bestseller",
        price: 1299,
        originalPrice: 2499,
        stock: 32,
        sku: "SHR-EAR-FL-001",
        image: "/images/demo/earrings-floral-stud.jpg",
        secondaryImage: "/images/demo/cat-earrings.jpg",
        gallery: [
          "/images/demo/earrings-floral-stud.jpg",
          "/images/demo/cat-earrings.jpg",
          "/images/demo/prod-hover-earrings1.jpg",
          "/images/demo/gifting-box.jpg",
        ],
        description:
          "Delicate floral motif studs crafted in 925 sterling silver with sparkling Swiss zirconia accents. Treated with anti-tarnish rhodium e-coating for enduring everyday brilliance.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "Rhodium Anti-Tarnish Coating",
          weight: "2.80 grams (approx)",
          stone: "AAA+ Swiss Cubic Zirconia",
          hallmark: "BIS Hallmarked with Physical Certificate",
        },
        finishOptions: ["925 Sterling Silver", "Rhodium Plated", "Rose Tone Accent"],
        sizeOptions: ["Standard"],
        status: "active",
        isNewArrival: false,
        isBestseller: true,
        rating: 4.8,
        reviewCount: 426,
        createdAt: "2026-01-10T10:00:00.000Z",
        updatedAt: "2026-11-20T14:30:00.000Z",
      },
      {
        id: "shr-002",
        slug: "classic-solitaire-silver-ring",
        name: "Classic Solitaire Silver Ring",
        category: "rings",
        collection: "timeless-classics",
        badge: "Hallmark Pure",
        price: 1899,
        originalPrice: 3499,
        stock: 24,
        sku: "SHR-RNG-SOL-002",
        image: "/images/demo/ring-solitaire.jpg",
        secondaryImage: "/images/demo/cat-rings.jpg",
        gallery: [
          "/images/demo/ring-solitaire.jpg",
          "/images/demo/cat-rings.jpg",
          "/images/demo/prod-hover-ring1.jpg",
          "/images/demo/gifting-box.jpg",
        ],
        description:
          "A stunning six-prong solitaire ring set with a brilliant round-cut Swiss zirconia on a polished solid sterling silver shank.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "Platinum / Rhodium Finish",
          weight: "3.20 grams (approx)",
          stone: "2.0 ct Equivalent AAA+ Zirconia",
          hallmark: "BIS Hallmarked with Physical Certificate",
        },
        finishOptions: ["925 Sterling Silver", "18K Gold Plated"],
        sizeOptions: ["Size 12", "Size 14", "Size 16", "Adjustable / Free Size"],
        status: "active",
        isNewArrival: false,
        isBestseller: true,
        rating: 4.9,
        reviewCount: 512,
        createdAt: "2026-01-12T11:00:00.000Z",
        updatedAt: "2026-11-25T16:00:00.000Z",
      },
      {
        id: "shr-003",
        slug: "elegant-heart-pendant",
        name: "Elegant Heart Silver Pendant with Chain",
        category: "pendants",
        collection: "everyday-elegance",
        badge: "Trending",
        price: 1499,
        originalPrice: 2899,
        stock: 18,
        sku: "SHR-PND-HRT-003",
        image: "/images/demo/cat-pendants.jpg",
        secondaryImage: "/images/demo/necklace-pendant.jpg",
        gallery: [
          "/images/demo/cat-pendants.jpg",
          "/images/demo/necklace-pendant.jpg",
          "/images/demo/prod-hover-necklace1.jpg",
          "/images/demo/gifting-box.jpg",
        ],
        description:
          "An open-heart pendant adorned with micropavé Swiss stones, suspended on a delicate 16-inch + 2-inch extender sterling silver cable chain.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "18K Rose Gold Plated",
          weight: "3.45 grams",
          stone: "Micro-Pavé Cubic Zirconia",
          hallmark: "BIS Hallmarked with Physical Certificate",
        },
        finishOptions: ["18K Rose Gold Plated", "925 Sterling Silver"],
        sizeOptions: ["16-18 inch Adjustable"],
        status: "active",
        isNewArrival: true,
        isBestseller: false,
        rating: 4.7,
        reviewCount: 289,
        createdAt: "2026-02-01T09:30:00.000Z",
        updatedAt: "2026-11-28T12:00:00.000Z",
      },
      {
        id: "shr-004",
        slug: "interlocking-circles-silver-bracelet",
        name: "Interlocking Circles Silver Bracelet",
        category: "bracelets",
        collection: "modern-minimal",
        badge: "Trending",
        price: 2199,
        originalPrice: 3999,
        stock: 6, // Low stock threshold item
        sku: "SHR-BRC-INT-004",
        image: "/images/demo/bracelet-silver.jpg",
        secondaryImage: "/images/demo/cat-bracelets.jpg",
        gallery: [
          "/images/demo/bracelet-silver.jpg",
          "/images/demo/cat-bracelets.jpg",
          "/images/demo/prod-hover-bracelet1.jpg",
          "/images/demo/gifting-box.jpg",
        ],
        description:
          "Two interlocking entwined circles symbolizing timeless bond and unity, set on a double-strand link chain in pure 925 sterling silver.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "High Polish Rhodium",
          weight: "5.10 grams",
          stone: "Pavé Zirconia Accent",
          hallmark: "BIS Hallmarked",
        },
        finishOptions: ["925 Sterling Silver", "18K Gold Plated"],
        sizeOptions: ["6.5 - 8.0 inch Adjustable"],
        status: "active",
        isNewArrival: false,
        isBestseller: true,
        rating: 4.8,
        reviewCount: 198,
        createdAt: "2026-02-15T15:00:00.000Z",
        updatedAt: "2026-11-29T10:00:00.000Z",
      },
      {
        id: "shr-022",
        slug: "celestial-crescent-rose-gold-ring",
        name: "Celestial Crescent Moon & Star Ring",
        category: "rings",
        collection: "everyday-elegance",
        badge: "Trending",
        price: 1899,
        originalPrice: 3799,
        stock: 14,
        sku: "SHR-RNG-CEL-022",
        image: "/images/demo/prod-hover-ring2.jpg",
        secondaryImage: "/images/demo/cat-rings.jpg",
        gallery: [
          "/images/demo/prod-hover-ring2.jpg",
          "/images/demo/cat-rings.jpg",
          "/images/demo/ring-solitaire.jpg",
          "/images/demo/gifting-box.jpg",
        ],
        description:
          "An open bypass silhouette pairing a glowing crescent moon with a glittering North Star motif in warm rose gold plating over 925 silver.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "18K Rose Gold Plated",
          weight: "3.10 grams",
          stone: "Micro-Prong Zirconia",
          hallmark: "BIS Hallmarked",
        },
        finishOptions: ["18K Rose Gold Plated", "925 Sterling Silver"],
        sizeOptions: ["Free Size / Adjustable"],
        status: "active",
        isNewArrival: true,
        isBestseller: false,
        rating: 4.7,
        reviewCount: 388,
        createdAt: "2026-03-01T12:00:00.000Z",
        updatedAt: "2026-11-29T16:00:00.000Z",
      },
    ];

    initialProducts.forEach((p) => {
      this.products.set(p.id, p);
    });

    // 4. Initial Coupons
    const initialCoupons: Coupon[] = [
      {
        code: "SHRIVI200",
        discountType: "flat",
        discountValue: 200,
        minOrderValue: 1499,
        isActive: true,
        validUntil: "2026-12-31T23:59:59.000Z",
      },
      {
        code: "FESTIVE10",
        discountType: "percentage",
        discountValue: 10,
        minOrderValue: 2499,
        maxDiscount: 1000,
        isActive: true,
        validUntil: "2026-12-31T23:59:59.000Z",
      },
      {
        code: "WELCOME500",
        discountType: "flat",
        discountValue: 500,
        minOrderValue: 4999,
        isActive: true,
        validUntil: "2026-12-31T23:59:59.000Z",
      },
    ];

    initialCoupons.forEach((cp) => this.coupons.set(cp.code.toUpperCase(), cp));

    // 5. Initial Customers
    const initialCustomers: Customer[] = [
      {
        id: "CUST-1001",
        name: "Pooja Sharma",
        email: "pooja.sharma@example.com",
        phone: "+91 98201 45678",
        totalOrders: 4,
        totalSpent: 12490,
        addresses: [
          {
            id: "addr_01",
            type: "home",
            isDefault: true,
            street: "402, Lotus Grandeur, Linking Road",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400050",
          },
        ],
        status: "active",
        createdAt: "2026-02-10T14:20:00.000Z",
      },
      {
        id: "CUST-1002",
        name: "Vikramaditya Roy",
        email: "v.roy@example.com",
        phone: "+91 99302 78901",
        totalOrders: 2,
        totalSpent: 7398,
        addresses: [
          {
            id: "addr_02",
            type: "work",
            isDefault: true,
            street: "Tower B, DLF Cyber City",
            city: "Gurugram",
            state: "Haryana",
            pincode: "122002",
          },
        ],
        status: "active",
        createdAt: "2026-03-05T11:15:00.000Z",
      },
      {
        id: "CUST-1003",
        name: "Ananya Deshmukh",
        email: "ananya.d@example.com",
        phone: "+91 97654 32109",
        totalOrders: 5,
        totalSpent: 18750,
        addresses: [
          {
            id: "addr_03",
            type: "home",
            isDefault: true,
            street: "12, Koregaon Park South",
            city: "Pune",
            state: "Maharashtra",
            pincode: "411001",
          },
        ],
        status: "active",
        createdAt: "2026-01-20T08:45:00.000Z",
      },
    ];

    initialCustomers.forEach((c) => this.customers.set(c.id, c));

    // 6. Initial Orders
    const initialOrders: Order[] = [
      {
        id: "ORD-2026-1042",
        customer: {
          id: "CUST-1001",
          name: "Pooja Sharma",
          email: "pooja.sharma@example.com",
          phone: "+91 98201 45678",
        },
        items: [
          {
            productId: "shr-001",
            name: "Silver Floral Stud Earrings",
            image: "/images/demo/earrings-floral-stud.jpg",
            quantity: 1,
            unitPrice: 1299,
            totalPrice: 1299,
            finish: "Rhodium Plated",
          },
          {
            productId: "shr-002",
            name: "Classic Solitaire Silver Ring",
            image: "/images/demo/ring-solitaire.jpg",
            quantity: 1,
            unitPrice: 1899,
            totalPrice: 1899,
            finish: "925 Sterling Silver",
            size: "Size 14",
          },
        ],
        shippingAddress: {
          name: "Pooja Sharma",
          phone: "+91 98201 45678",
          street: "402, Lotus Grandeur, Linking Road",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400050",
          country: "India",
        },
        subtotal: 3198,
        discount: 200,
        tax: 90,
        shippingFee: 0,
        totalAmount: 3088,
        couponCode: "SHRIVI200",
        paymentStatus: "paid",
        paymentMethod: "UPI",
        paymentId: "pay_upi_984712039",
        orderStatus: "confirmed",
        courier: {
          name: "BlueDart Express",
          trackingNumber: "BLD-90827364",
          trackingUrl: "https://bluedart.com/track/BLD-90827364",
        },
        createdAt: "2026-11-29T14:32:00.000Z",
        updatedAt: "2026-11-29T15:00:00.000Z",
      },
      {
        id: "ORD-2026-1041",
        customer: {
          id: "CUST-1002",
          name: "Vikramaditya Roy",
          email: "v.roy@example.com",
          phone: "+91 99302 78901",
        },
        items: [
          {
            productId: "shr-004",
            name: "Interlocking Circles Silver Bracelet",
            image: "/images/demo/bracelet-silver.jpg",
            quantity: 1,
            unitPrice: 2199,
            totalPrice: 2199,
            finish: "925 Sterling Silver",
          },
        ],
        shippingAddress: {
          name: "Vikramaditya Roy",
          phone: "+91 99302 78901",
          street: "Tower B, DLF Cyber City",
          city: "Gurugram",
          state: "Haryana",
          pincode: "122002",
          country: "India",
        },
        subtotal: 2199,
        discount: 200,
        tax: 60,
        shippingFee: 0,
        totalAmount: 2059,
        couponCode: "SHRIVI200",
        paymentStatus: "paid",
        paymentMethod: "Credit Card",
        paymentId: "pay_card_48291048",
        orderStatus: "shipped",
        courier: {
          name: "Delhivery Surface",
          trackingNumber: "DLV-87123901",
          trackingUrl: "https://delhivery.com/track/DLV-87123901",
        },
        createdAt: "2026-11-28T09:15:00.000Z",
        updatedAt: "2026-11-29T11:00:00.000Z",
      },
    ];

    initialOrders.forEach((o) => this.orders.set(o.id, o));

    this.isInitialized = true;
  }

  // --- User Repository ---
  public getUserByEmail(email: string): User | undefined {
    return this.users.get(email.toLowerCase());
  }

  public getUserById(id: string): User | undefined {
    for (const user of this.users.values()) {
      if (user.id === id) return user;
    }
    return undefined;
  }

  // --- Product Repository ---
  public getAllProducts(filter?: {
    category?: string;
    status?: string;
    search?: string;
  }): Product[] {
    let result = Array.from(this.products.values());

    if (filter?.category) {
      const cat = filter.category.toLowerCase();
      result = result.filter((p) => p.category.toLowerCase() === cat);
    }

    if (filter?.status) {
      result = result.filter((p) => p.status === filter.status);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    return result.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getProductByIdOrSlug(idOrSlug: string): Product | undefined {
    if (this.products.has(idOrSlug)) {
      return this.products.get(idOrSlug);
    }
    for (const p of this.products.values()) {
      if (p.slug === idOrSlug || p.id === idOrSlug) return p;
    }
    return undefined;
  }

  public saveProduct(product: Product): Product {
    product.updatedAt = new Date().toISOString();
    this.products.set(product.id, product);
    return product;
  }

  public deleteProduct(id: string): boolean {
    return this.products.delete(id);
  }

  // --- Category Repository ---
  public getAllCategories(): Category[] {
    return Array.from(this.categories.values()).filter((c) => c.isActive);
  }

  public getCategoryBySlug(slug: string): Category | undefined {
    return this.categories.get(slug.toLowerCase());
  }

  public saveCategory(category: Category): Category {
    this.categories.set(category.slug.toLowerCase(), category);
    return category;
  }

  // --- Inventory Repository ---
  public getInventory(): InventoryItem[] {
    return Array.from(this.products.values()).map((p) => {
      let status: "in_stock" | "low_stock" | "out_of_stock" = "in_stock";
      if (p.stock <= 0) status = "out_of_stock";
      else if (p.stock <= 10) status = "low_stock";

      return {
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        category: p.category,
        currentStock: p.stock,
        lowStockThreshold: 10,
        status,
        lastAdjustedAt: p.updatedAt,
      };
    });
  }

  public updateProductStock(
    productId: string,
    quantityDeltaOrAbsolute: number,
    isAbsolute = false
  ): Product | null {
    const product = this.getProductByIdOrSlug(productId);
    if (!product) return null;

    if (isAbsolute) {
      product.stock = Math.max(0, quantityDeltaOrAbsolute);
    } else {
      product.stock = Math.max(0, product.stock + quantityDeltaOrAbsolute);
    }
    product.updatedAt = new Date().toISOString();
    this.products.set(product.id, product);
    return product;
  }

  // --- Order Repository ---
  public getAllOrders(): Order[] {
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getOrderById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  public saveOrder(order: Order): Order {
    order.updatedAt = new Date().toISOString();
    this.orders.set(order.id, order);
    return order;
  }

  // --- Customer Repository ---
  public getAllCustomers(): Customer[] {
    return Array.from(this.customers.values());
  }

  public getCustomerById(id: string): Customer | undefined {
    return this.customers.get(id);
  }

  public saveCustomer(customer: Customer): Customer {
    this.customers.set(customer.id, customer);
    return customer;
  }

  // --- Coupon Repository ---
  public getCouponByCode(code: string): Coupon | undefined {
    return this.coupons.get(code.toUpperCase().trim());
  }

  public getAllCoupons(): Coupon[] {
    return Array.from(this.coupons.values());
  }
}

// Global Singleton to preserve in-memory state during hot-reload / dev runs
const globalForDb = globalThis as unknown as { serverDbInstance?: ServerDatabase };

export const serverDb = globalForDb.serverDbInstance || new ServerDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDb.serverDbInstance = serverDb;
}
