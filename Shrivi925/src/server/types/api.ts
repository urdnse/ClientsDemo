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
  authProvider?: string;
  customerId?: string;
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
  metal?: string;
  purity?: string;
  plating?: string;
  weight?: string;
  stone?: string;
  hallmark?: string;
  seoTitle?: string;
  seoDescription?: string;
  verificationNotes?: string;
}

export interface DynamicSilverPricePreview {
  sellingPrice: number;
  defaultPrice: number;
  dynamicPriceApplied: boolean;
  matchSilverPrice: boolean;
  currentSilverRate: number | null;
  referenceSilverRate: number | null;
  adjustmentPercent: number;
  explanation: string;
}
export interface SilverRateConfigInfo {
  rate: number;
  purity: string;
  unit: string;
  source: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  collection?: string;
  badge?: string;
  price: number;
  defaultPrice?: number;
  originalPrice: number;
  matchSilverPrice?: boolean;
  referenceSilverRate?: number | null;
  dynamicPriceApplied?: boolean;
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
  codAudit?: {
    transactionId: string;
    confirmedAt: string;
    confirmedByEmail?: string;
    confirmedByRole?: string;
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
  latestOrderAddress?: {
    orderId: string;
    orderCreatedAt: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  } | null;
  status: "active" | "inactive";
  createdAt: string;
}

export interface Coupon {
  id?: string;
  code: string;
  discountType: "flat" | "percentage";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive: boolean;
  validUntil: string;
  usedCount?: number;
  createdAt?: string;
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

export type BulkImportBatchStatus =
  | "UPLOADED"
  | "VALIDATING"
  | "READY"
  | "IMPORTING"
  | "PARTIALLY_COMPLETED"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type BulkImportItemStatus =
  | "PENDING"
  | "READY"
  | "INVALID"
  | "SKIPPED"
  | "UPLOADING_IMAGES"
  | "IMPORTED"
  | "FAILED";

export type BulkImportMode = "CREATE_ONLY" | "CREATE_OR_UPDATE";

export interface BulkImportColumnMapping {
  sku?: string;
  name?: string;
  category?: string;
  description?: string;
  price?: string;
  seoTitle?: string;
  seoDescription?: string;
  mainImageNumber?: string;
  galleryImageNumbers?: string;
  imageFiles?: string;
  verificationNotes?: string;
}

export interface BulkImportAssetDto {
  id: string;
  batchId: string;
  originalFilename: string;
  safeFilename: string;
  imageIndex: number | null;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sha256: string;
  uploadStatus: string;
  cloudinaryUrl: string | null;
  cloudinaryPublicId: string | null;
  uploadAdapter: string | null;
  uploadError: string | null;
  isExcluded: boolean;
  excludedReason: string | null;
  previewUrl: string;
  createdAt: string;
}

export interface BulkImportItemDto {
  id: string;
  batchId: string;
  rowNumber: number;
  sku: string;
  name: string;
  categoryInput: string;
  categorySlug: string | null;
  description: string;
  price: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  verificationNotes: string | null;
  mainImageRef: string | null;
  galleryImageRefs: string[];
  matchedMainAssetId: string | null;
  matchedGalleryIds: string[];
  candidateAssetIds: string[];
  matchConfidence: string | null;
  status: BulkImportItemStatus;
  skip: boolean;
  allowUpdateExisting: boolean;
  validationErrors: string[];
  validationWarnings: string[];
  createdProductId: string | null;
  importAction: string | null;
  importError: string | null;
  existingProductId?: string | null;
  existingProductName?: string | null;
}

export interface BulkImportBatchSummary {
  id: string;
  catalogueFilename: string;
  imageArchiveName: string | null;
  status: BulkImportBatchStatus;
  importMode: BulkImportMode;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  skippedRows: number;
  importedRows: number;
  failedRows: number;
  createdByUserId: string;
  createdByEmail: string;
  columnMapping: BulkImportColumnMapping;
  detectedHeaders: string[];
  createdCountEstimate: number;
  updatedCountEstimate: number;
  uniqueSkuCount: number;
  imagesReadyCount: number;
  cloudinaryConfigured: boolean;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}
