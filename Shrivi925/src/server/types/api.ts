/**
 * SHRIVI Luxury Jewellery - Core API Domain Models & Request/Response Types
 * API Version: v1
 * Architecture: API-first, shared server-side backend for Storefront, Admin, and future Mobile Clients.
 */

export type UserRole = "admin" | "customer" | "staff";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSession {
  user: Omit<User, "passwordHash">;
  token: string;
  expiresAt: string;
}

export type ProductStatus = "active" | "draft" | "archived";

export interface ProductSpecifications {
  metal: string;
  purity: string;
  plating: string;
  weight: string;
  stone: string;
  hallmark: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  collection?: string;
  badge?: string;
  price: number;
  originalPrice: number;
  stock: number;
  sku: string;
  image: string;
  secondaryImage?: string;
  gallery: string[];
  description: string;
  specifications: ProductSpecifications;
  finishOptions: string[];
  sizeOptions: string[];
  status: ProductStatus;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
  isActive: boolean;
}

export interface InventoryItem {
  productId: string;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  lowStockThreshold: number;
  status: "in_stock" | "low_stock" | "out_of_stock";
  lastAdjustedAt: string;
}

export interface StockAdjustment {
  productId: string;
  newStock: number;
  reason?: string;
  adjustedBy?: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  finish?: string;
  size?: string;
}

export interface ShippingAddress {
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface Order {
  id: string;
  customer: {
    id?: string;
    name: string;
    email: string;
    phone: string;
  };
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  discount: number;
  tax: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentId?: string;
  orderStatus: OrderStatus;
  courier?: {
    name: string;
    trackingNumber: string;
    trackingUrl?: string;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  addresses: Array<{
    id: string;
    type: "home" | "work";
    isDefault: boolean;
    street: string;
    city: string;
    state: string;
    pincode: string;
  }>;
  status: "active" | "inactive";
  createdAt: string;
}

export interface Coupon {
  code: string;
  discountType: "flat" | "percentage";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive: boolean;
  validUntil: string;
}

export interface PaymentIntent {
  intentId: string;
  orderId: string;
  amount: number;
  currency: string;
  status: "created" | "processing" | "succeeded" | "failed";
  clientSecret: string;
  createdAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    timestamp?: string;
    version?: string;
  };
}
